"""Rebuild July 1 state estimates through 2019 from Census releases (requires pdftotext)."""
import csv
import io
import json
import re
import subprocess
import tempfile
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
BASE = "https://www2.census.gov/programs-surveys/popest/"
OLD = "tables/1980-1990/state/asrh/"
names = dict(re.findall(r'name: "([^"]+)", abbr: "([A-Z]{2})"', (ROOT / "src/data/states.ts").read_text()))
records = {abbr: {} for abbr in names.values()}
sources = []


def source(start, end, path):
    url = BASE + path
    sources.append(dict(start=start, end=end, url=url))
    with urlopen(url, timeout=60) as response:
        return response.read()


def add(abbr, years, values):
    for year, value in zip(years, values, strict=True):
        if year in records[abbr] or value <= 0:
            raise ValueError(f"Invalid or duplicate record: {abbr} {year} {value}")
        records[abbr][year] = value


def legacy_decade(start, filename, blocks, unit):
    raw = source(1971 if start == 1970 else start, start + 9, OLD + filename)
    seen = Counter()
    for line in raw.decode("ascii").splitlines():
        m = re.fullmatch(r"\s*(?:\d+\s+)?([A-Z]{2})\s+([\d,\s]+)", line)
        if m and m[1] in records:
            abbr = m[1]
            years = blocks[seen[abbr]]
            values = (int(v.replace(",", "")) * unit for v in m[2].split())
            # None denotes an April census column. Only July estimates are comparable.
            for year, value in zip(years, values, strict=True):
                if year is not None:
                    add(abbr, [year], [value])
            seen[abbr] += 1


for year, file in zip(range(1900, 1950, 10),
                      ["st0009ts", "st1019ts_v2", "st2029ts", "st3039ts", "st4049ts"], strict=True):
    legacy_decade(year, file + ".txt", [range(year, year + 6), range(year + 6, year + 10)], 1000)
for year, file in [(1950, "st5060ts"), (1960, "st6070ts")]:
    legacy_decade(year, file + ".txt", [[None, *range(year, year + 5)], [*range(year + 5, year + 10), None]], 1000)

# The state series starts in July 1971. For July 1970 sum the Census county
# age/sex/race file's disjoint cells using the state FIPS from the 2000s statewide file.
legacy_decade(1970, "st7080ts.txt", [[None, *range(1971, 1976)], [*range(1976, 1980), None]], 1)
raw = source(1970, 1970, "tables/1900-1980/counties/asrh/co-asr-7079.csv")
fips = {}
totals = Counter()
groups = defaultdict(set)
for year, county, group, *ages in csv.reader(io.StringIO(raw.decode("ascii"))):
    if year != "1970":
        continue
    if len(ages) != 18 or county.endswith("000") or group in groups[county]:
        raise ValueError(f"Invalid 1970 county record for {county} group {group}")
    groups[county].add(group)
    totals[county[:2]] += sum(map(int, ages))
if len(groups) != 3141 or any(g != set("123456") for g in groups.values()):
    raise ValueError("Incomplete 1970 county coverage")

# A single header precedes each state's all-ages, both-sexes total.
lines = source(1980, 1989, OLD + "s5yr8090.txt").decode("ascii").splitlines()
for i, line in enumerate(lines):
    name = line.strip()
    if name in names:
        label, april, *july, last_april = lines[i + 1].split()
        if label != "Total":
            raise ValueError(name)
        add(names[name], range(1980, 1990), map(int, july))

pdf = source(1990, 1999, "tables/1990-2000/intercensal/st-co/co-est2001-12-00.pdf")
with tempfile.TemporaryDirectory() as directory:
    path = Path(directory) / "states.pdf"
    path.write_bytes(pdf)
    table = subprocess.check_output(["pdftotext", "-layout", str(path), "-"], text=True)
for line in table.splitlines():
    m = re.fullmatch(r"\s*([A-Za-z ]+?)\s+([\d, ]+)\s*", line)
    if m and m[1] in names:
        april, *july, last_april = m[2].replace(",", "").split()
        add(names[m[1]], range(1990, 2000), map(int, july))

raw = source(2000, 2009, "datasets/2000-2010/intercensal/state/st-est00int-alldata.csv")
for row in csv.DictReader(io.StringIO(raw.decode("latin-1"))):
    if row["NAME"] in names and all(row[k] == "0" for k in ("SEX", "ORIGIN", "RACE", "AGEGRP")):
        abbr = names[row["NAME"]]
        fips[row["STATE"].zfill(2)] = abbr
        add(abbr, range(2000, 2010), [int(row[f"POPESTIMATE{y}"]) for y in range(2000, 2010)])
if totals.keys() != fips.keys():
    raise ValueError("1970 state FIPS mismatch")
for code, value in totals.items():
    add(fips[code], [1970], [value])

raw = source(2010, 2019, "tables/2010-2020/intercensal/national/nst-est2020int-pop.xlsx")
ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
with zipfile.ZipFile(io.BytesIO(raw)) as workbook:
    labels = ["".join(e.itertext()) for e in ElementTree.fromstring(workbook.read("xl/sharedStrings.xml"))]
    sheet = ElementTree.fromstring(workbook.read("xl/worksheets/sheet1.xml"))
    for row in sheet.iter(ns + "row"):
        cells = {}
        for cell in row.iter(ns + "c"):
            value = cell.findtext(ns + "v")
            if value is not None:
                column = cell.attrib["r"].rstrip("0123456789")
                cells[column] = labels[int(value)] if cell.get("t") == "s" else value
        if row.get("r") == "4" and [int(cells[c]) for c in "CDEFGHIJKL"] != list(range(2010, 2020)):
            raise ValueError("Unexpected July column headers")
        name = cells.get("A", "").lstrip(".")
        if name in names:
            add(names[name], range(2010, 2020), [int(cells[c]) for c in "CDEFGHIJKL"])

if len(records) != 51:
    raise ValueError("Expected 50 states and DC")
series = {}
for name, abbr in names.items():
    start = 1950 if abbr in {"AK", "HI"} else 1900
    if set(records[abbr]) != set(range(start, 2020)):
        raise ValueError(f"Incomplete history for {name}: {sorted(set(range(start, 2020)) ^ set(records[abbr]))}")
    series[name] = [records[abbr][y] for y in range(start, 2020)]
output = dict(end=2019, sources=sorted(sources, key=lambda s: s["start"]), series=series)
(ROOT / "src/data/state-population-history.json").write_text(json.dumps(output, separators=(",", ":")) + "\n")
print(f"Verified {sum(map(len, series.values())):,} estimates for {len(series)} editions.")

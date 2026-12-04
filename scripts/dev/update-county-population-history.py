"""Rebuild state-sized county July population files from Census PEP archives.

Run with Python 3.10+. Optionally pass --cache DIR to reuse downloaded originals.
"""
import argparse
import csv
import json
import re
from collections import defaultdict
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src/data"
BASE = "https://www2.census.gov/programs-surveys/popest/"
SOURCES = [
    (1970, 1979, "tables/1900-1980/counties/asrh/co-asr-7079.csv"),
    (1980, 1989, "tables/1980-1990/counties/asrh/pe-02-{year}.csv"),
    (1990, 1999, "tables/1990-2000/intercensal/st-co/stch-icen{year}.txt"),
    (2000, 2009, "datasets/2000-2010/intercensal/county/co-est00int-tot.csv"),
    (2010, 2019, "datasets/2010-2020/intercensal/county/asrh/cc-est2020int-agesex-{state}.csv"),
]
recent = json.loads((DATA / "fetch-region-statistics.json").read_text())
states = sorted(f[:2] for f in recent["areas"] if f.endswith("000"))
records = defaultdict(dict)


def read(path, cache):
    file = cache / path.rsplit("/", 1)[1]
    if not file.exists():
        with urlopen(BASE + path, timeout=90) as response:
            data = response.read()
        file.write_bytes(data)
    return file


def add(code, year, value):
    if (not re.fullmatch(r"\d{5}", code) or code[:2] not in states or code.endswith("000")
            or year in records[code] or value < 0):
        raise ValueError(f"Invalid county observation {code} {year} {value}")
    records[code][year] = value


def age_totals(cache, path, decade, year=None):
    groups = defaultdict(dict)
    with read(path, cache).open(encoding="latin1") as file:
        for row in csv.reader(file):
            if not row or not row[0].isdigit():
                continue
            period, code, group, *ages = row
            if not decade <= int(period) < decade + 10 or (year and int(period) != year):
                raise ValueError("Wrong source year")
            if len(ages) != 18 or group in groups[period, code]:
                raise ValueError(f"Incomplete or duplicate age groups for {period} {code}")
            groups[period, code][group] = sum(map(int, ages))
    expected = set("123456") if decade == 1970 else {
        r + " " + sex for r in ("White", "Black", "Other races") for sex in ("male", "female")}
    for (period, code), values in groups.items():
        if values.keys() != expected:
            raise ValueError(f"Incomplete county groups {period} {code}")
        add(code, int(period), sum(values.values()))


def nineties(cache, path, year):
    masks = defaultdict(int)
    totals = defaultdict(int)
    with read(path, cache).open() as file:
        for line in file:
            period, code, age, race_sex, origin, pop = line.split()
            age, race_sex, origin = int(age), int(race_sex), int(origin)
            if int(period) != year % 100 or not (0 <= age <= 18 and 1 <= race_sex <= 8 and 1 <= origin <= 2):
                raise ValueError("Invalid Census characteristic cell")
            bit = 1 << (age * 16 + (race_sex - 1) * 2 + origin - 1)
            if masks[code] & bit:
                raise ValueError(f"Duplicate Census cell {code} {year}")
            masks[code] |= bit
            totals[code] += int(pop)
    for code, value in totals.items():
        if masks[code].bit_count() != 304:
            raise ValueError(f"Incomplete Census cells {code} {year}")
        add(code, year, value)


def build(cache):
    age_totals(cache, SOURCES[0][2], 1970)
    for year in range(1980, 1990):
        age_totals(cache, SOURCES[1][2].format(year=year), 1980, year)
    for year in range(1990, 2000):
        nineties(cache, SOURCES[2][2].format(year=year), year)
    state_names = {}
    with read(SOURCES[3][2], cache).open(encoding="latin1") as file:
        for row in csv.DictReader(file):
            if int(row["SUMLEV"]) == 40:
                state_names[row["STATE"].zfill(2)] = row["STNAME"]
            if int(row["SUMLEV"]) == 50:
                code = row["STATE"].zfill(2) + row["COUNTY"].zfill(3)
                for year in range(2000, 2010):
                    add(code, year, int(row[f"POPESTIMATE{year}"]))
    for state in states:
        with read(SOURCES[4][2].format(state=state), cache).open(encoding="latin1") as file:
            for row in csv.DictReader(file):
                if row["STATE"] != state or row["SUMLEV"] != "050":
                    raise ValueError(f"Unexpected geography in {state}")
                # Codes 2–11 are July 2010–2019. Codes 1 and 12 are April counts/bases.
                if 2 <= int(row["YEAR"]) <= 11:
                    add(state + row["COUNTY"], 2008 + int(row["YEAR"]), int(row["POPESTIMATE"]))
    for code, row in recent["areas"].items():
        if not code.endswith("000"):
            for year, value in zip(recent["years"], row["p"], strict=True):
                add(code, year, value)

    years = range(1970, recent["years"][-1] + 1)
    if len(states) != 51:
        raise ValueError("Expected 50 states and DC")
    for year in years:
        included = [code for code, values in records.items() if year in values]
        if len(included) < 3100 or {c[:2] for c in included} != set(states):
            raise ValueError(f"Incomplete county coverage in {year}")
    state_archive = json.loads((DATA / "state-population-history.json").read_text())
    for state in states:
        previous = state_archive["series"][state_names[state]]
        county_rows = [v for c, v in records.items() if c.startswith(state)]
        for year in range(1990, years.stop):
            expected = (previous[year - state_archive["end"] + len(previous) - 1] if year < recent["years"][0]
                        else recent["areas"][state + "000"]["p"][recent["years"].index(year)])
            if sum(row.get(year, 0) for row in county_rows) != expected:
                raise ValueError(f"County estimates disagree with the state total for {state} in {year}")
    # Validate each decade before replacing any of the deployable assets.
    dest = DATA / "county-population-history"
    dest.mkdir(exist_ok=True)
    for state in states:
        series = {c: [records[c].get(y) for y in years] for c in sorted(records) if c[:2] == state}
        (dest / (state + ".json")).write_text(json.dumps(series, separators=(",", ":")) + "\n")
    sources = [{"start": a, "end": b, "url": BASE + p} for a, b, p in SOURCES]
    sources.append({"start": recent["years"][0], "end": recent["years"][-1], "url": recent["census"]})
    (DATA / "county-population-sources.json").write_text(json.dumps(sources, indent=2) + "\n")
    print(f"Verified {sum(map(len, records.values())):,} county-year estimates for {len(records):,} historical and current county identifiers.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path)
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        cache = args.cache or Path(temp)
        cache.mkdir(exist_ok=True, parents=True)
        build(cache)

"""Build county GDP histories from BEA's CAGDP1 bulk release."""
import csv
import io
import json
import re
import zipfile
from pathlib import Path
from urllib.request import urlopen

DATA = Path(__file__).resolve().parents[2] / "src/data"
recent = json.loads((DATA / "fetch-region-statistics.json").read_text())
with urlopen(recent["bea"], timeout=90) as response, zipfile.ZipFile(io.BytesIO(response.read())) as archive:
    name, = [n for n in archive.namelist() if "_ALL_AREAS_" in n]
    body = archive.read(name).decode("latin1")
release = re.search(r'^"Last updated: ([A-Za-z]+ \d{1,2}, \d{4})', body, re.M)[1]
table = csv.DictReader(io.StringIO(body))
years = [int(k) for k in table.fieldnames if k.isdigit()]
if years != list(range(2001, recent["years"][-1] + 1)) or release != recent["beaRelease"]:
    raise ValueError("Refresh the regional snapshot to the same BEA release first")
# Keep only exact county identifiers used by Census in one or more releases.
county_ids = {f for path in (DATA / "county-population-history").glob("*.json") for f in json.loads(path.read_text())}
rows = {}
for r in table:
    code = r["GeoFIPS"].strip(' "')
    if code not in county_ids or r["LineCode"] not in {"1", "3"}:
        continue
    real = r["LineCode"] == "1"
    unit = "Thousands of chained 2017 dollars" if real else "Thousands of dollars"
    if r["Unit"] != unit:
        raise ValueError(f"Unexpected GDP units: {r['Unit']}")
    metric = "real" if real else "nominal"
    pair = rows.setdefault(code, {})
    if metric in pair:
        raise ValueError(f"Duplicate {metric} record for {code}")
    pair[metric] = [None if r[str(y)] == "(NA)" else int(r[str(y)]) for y in years]

if len(rows) < 3000 or any(set(v) != {"real", "nominal"} for v in rows.values()):
    raise ValueError("Incomplete BEA county coverage")
for code, row in recent["areas"].items():
    if code.endswith("000"):
        continue
    values = rows.get(code, {}).get("nominal", [None] * len(years))
    if [values[years.index(y)] for y in recent["years"]] != (row["g"] or [None] * len(recent["years"])):
        raise ValueError(f"Nominal GDP disagrees with the current release for {code}")
dest = DATA / "county-gdp-history"
dest.mkdir(exist_ok=True)
for state in sorted({f[:2] for f in county_ids}):
    out = {f: v for f, v in sorted(rows.items()) if f.startswith(state)}
    (dest / (state + ".json")).write_text(json.dumps(out, separators=(",", ":")) + "\n")
(DATA / "county-gdp-release.json").write_text(json.dumps(dict(start=years[0], end=years[-1], date=release, url=recent["bea"]), indent=2) + "\n")
print(f"Verified {len(rows):,} BEA county identifiers for {years[0]}–{years[-1]}.")

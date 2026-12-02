"""Refresh Fetch's 2020–2025 regional statistics from Census PEP and BEA CAGDP1."""
import csv
import io
import json
import re
import zipfile
from pathlib import Path
from urllib.request import urlopen

CENSUS = "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv"
BEA = "https://apps.bea.gov/regional/zip/CAGDP1.zip"
YEARS = list(range(2020, 2026))

with urlopen(CENSUS, timeout=60) as response:
    population = {
        row["STATE"].zfill(2) + row["COUNTY"].zfill(3): [int(row[f"POPESTIMATE{y}"]) for y in YEARS]
        for row in csv.DictReader(io.TextIOWrapper(response, encoding="latin1"))
        if row["SUMLEV"] in ("040", "050")
    }

with urlopen(BEA, timeout=60) as response, zipfile.ZipFile(io.BytesIO(response.read())) as archive:
    name, = [name for name in archive.namelist() if "_ALL_AREAS_" in name]
    table = archive.read(name).decode("latin1")
    release = re.search(r'^"Last updated: ([A-Za-z]+ \d{1,2}, \d{4})', table, re.MULTILINE)
    if not release:
        raise ValueError("Missing BEA release date")
    gdp = {
        row["GeoFIPS"].strip(' "'): [int(row[str(y)]) if row[str(y)].isdigit() else None for y in YEARS]
        for row in csv.DictReader(io.StringIO(table))
        if row["LineCode"] == "3" and row["Unit"] == "Thousands of dollars"
    }

# Match records by geography. Some areas (e.g. independent cities) have no
# separately published county GDP. Keep those missing to avoid a partial sum.
if len(population) < 3100 or len(population.keys() & gdp.keys()) < 3000:
    raise ValueError("Incomplete source coverage")
snapshot = {"years": YEARS, "census": CENSUS, "bea": BEA, "beaRelease": release[1], "areas": {
    fips: {"p": values, "g": gdp.get(fips)} for fips, values in sorted(population.items())
}}
dest = Path(__file__).resolve().parents[2] / "src/data/fetch-region-statistics.json"
dest.write_text(json.dumps(snapshot, separators=(",", ":")) + "\n")

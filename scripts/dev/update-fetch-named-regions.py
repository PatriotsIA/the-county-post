"""Refresh the published Texas Comptroller and Appalachian Regional Commission county lists."""
import html
import json
import re
import subprocess
import unicodedata
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[2]
directory = json.loads(subprocess.check_output([
    "node", "-e", "const {countiesdata,getCountyByFips}=require('@nickgraffis/us-counties');"
    "console.log(JSON.stringify(countiesdata.map(([id])=>getCountyByFips(id))))",
], cwd=root))


def normalize(name):
    return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower())


def county_id(state, name, city=False):
    matches = [c["FIPS"] for c in directory if state in (c["stateAbbr"], c["stateName"])
               and normalize(c["name"]) == normalize(name)
               and (state != "Virginia" or (int(c["FIPS"][2:]) >= 500) == city)]
    if len(matches) != 1:
        raise ValueError((state, name, matches))
    return matches[0]


def read(url):
    with urllib.request.urlopen(url, timeout=60) as response:
        return html.unescape(response.read().decode())


tx = read("https://comptroller.texas.gov/economy/economic-data/regions/2024/south.php")
regions = {}
for slug, name, label in re.findall(r'<option value="/economy/economic-data/regions/2024/([\w-]+)\.php">([^<]+?) - ([^<]+?)</option>', tx):
    region = regions.setdefault(slug, {"label": label.strip(), "members": []})
    region["members"].append(county_id("TX", name.strip()))
texas_ids = [fips for region in regions.values() for fips in region["members"]]
if len(regions) != 12 or len(texas_ids) != len(set(texas_ids)) or len(texas_ids) != 254:
    raise ValueError("Review Texas region boundaries")

arc = re.sub("<[^>]+>", "", read("https://www.arc.gov/Appalachian-counties-served-by-arc/"))
members = []
for state, count, names in re.findall(r"^([A-Za-z ]+) \((\d+)\s+counties\):\s*([^\n]+)", arc, re.M):
    places = [v.strip().removeprefix("and ").replace("*", "") for v in names.split(",")]
    if len(places) != int(count):
        raise ValueError((state, places))
    members.extend(county_id(state, v) for v in places)
if len(members) != 423 or len(set(members)) != 423:
    raise ValueError("Review ARC county footprint")
cities = re.search(r"grant management: ([^\n]+)", arc)
city_names = re.findall(r"(?:^|, )(?:and )?([A-Za-z ]+) \([A-Za-z ]+ County\)", cities[1])
if len(city_names) != 8:
    raise ValueError("Review ARC independent cities")
members.extend(county_id("Virginia", name, city=True) for name in city_names)
target = root / "src/data/fetch-named-region-counties.json"
target.write_text(json.dumps({"texas": regions, "appalachia": sorted(members)}, separators=(",", ":")) + "\n")

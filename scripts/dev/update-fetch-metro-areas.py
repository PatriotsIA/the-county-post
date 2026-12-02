"""Refresh the July 2023 OMB metro/micro county definitions from the Census workbook."""
import io
import json
import re
import urllib.request
import zipfile
from pathlib import Path
from xml.etree import ElementTree

URL = "https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2023/delineation-files/list1_2023.xlsx"
target = Path(__file__).resolve().parents[2] / "src/data/fetch-metro-areas.json"
areas = {}
with urllib.request.urlopen(URL, timeout=60) as response, zipfile.ZipFile(io.BytesIO(response.read())) as book:
    strings = ["".join(s.itertext()) for s in ElementTree.fromstring(book.read("xl/sharedStrings.xml"))]
    rows = ElementTree.fromstring(book.read("xl/worksheets/sheet1.xml")).findall(".//{*}row")
    for row in rows:
        values = {}
        for cell in row:
            value = cell.findtext("{*}v")
            if value is not None:
                column = re.match(r"[A-Z]+", cell.attrib["r"])[0]
                values[column] = strings[int(value)] if cell.get("t") == "s" else value
        if not re.fullmatch(r"[0-9]{5}", values.get("A", "")) or values["J"] == "72":
            continue
        code = values["A"]
        area = areas.setdefault(code, {"title": values["D"], "micro": values["E"].startswith("Micro"), "members": []})
        area["members"].append(values["J"] + values["K"])
        # The edition directory uses Connecticut's historical counties.
        if values["J"] == "09":
            area.setdefault("planningRegions", []).append(values["H"])
if len(areas) < 900 or any(len(a["members"]) != len(set(a["members"])) for a in areas.values()):
    raise ValueError("Unexpected Census area directory")
target.write_text("{\n" + ",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k,v in sorted(areas.items())) + "\n}\n")

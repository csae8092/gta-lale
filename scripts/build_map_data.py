#!/usr/bin/env python3
"""Generate map-data.js from OpenStreetMap data.

Downloads roads, buildings, land-use areas, railways and waterways for the
Langenlebarn game area and writes them as the `MAP_DATA` constant that
game.js reads.

Usage:
    uv run scripts/build_map_data.py                  # download via Overpass API
    uv run scripts/build_map_data.py --source osmapi  # download via the OSM editing API
    uv run scripts/build_map_data.py --input osm.json # use a previously saved download
    uv run scripts/build_map_data.py --save osm.json  # also keep the raw download

Only the Python standard library is needed; run it with `uv run`.

Coordinates use a simple equirectangular projection with roughly one unit per
metre: x grows eastwards from WEST, y grows southwards from NORTH. game.js
hardcodes positions in these units (start point, world size), so changing the
constants below moves everything relative to the game logic.
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

# Game area. WORLD_WIDTH/HEIGHT must match `world` in game.js.
WEST, SOUTH, EAST, NORTH = 16.105, 48.322, 16.140, 48.338
UNITS_PER_DEG_LON = 74000
UNITS_PER_DEG_LAT = 111000
WORLD_WIDTH = round((EAST - WEST) * UNITS_PER_DEG_LON)  # 2590
WORLD_HEIGHT = round((NORTH - SOUTH) * UNITS_PER_DEG_LAT)  # 1776

# OSM values kept for each layer. Area and road types need a style in game.js.
ROAD_TYPES = {
    "primary", "secondary", "tertiary", "unclassified",
    "residential", "living_street", "service", "track",
}
AREA_TAGS = {
    "natural": {"water", "wood"},
    "landuse": {"cemetery", "farmland", "grass", "forest", "meadow"},
    "leisure": {"pitch", "park"},
}
RAIL_TYPES = {"rail"}
WATERWAY_TYPES = {"river", "stream"}

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
OSM_API_URL = "https://api.openstreetmap.org/api/0.6/map.json"
USER_AGENT = "klein-lale-map-builder/1.0 (+https://github.com/csae8092/gta-lale)"

HEADER = "// Map data © OpenStreetMap contributors, ODbL 1.0.\n"


def regex(values):
    return "^(" + "|".join(sorted(values)) + ")$"


def overpass_query():
    bbox = f"{SOUTH},{WEST},{NORTH},{EAST}"
    area_filters = "\n".join(
        f'  way["{key}"~"{regex(values)}"]({bbox});' for key, values in AREA_TAGS.items()
    )
    return f"""[out:json][timeout:120];
(
  way["highway"~"{regex(ROAD_TYPES)}"]({bbox});
  way["building"]({bbox});
{area_filters}
  way["railway"~"{regex(RAIL_TYPES)}"]({bbox});
  way["waterway"~"{regex(WATERWAY_TYPES)}"]({bbox});
);
(._;>;);
out body;
"""


def fetch(request, attempts=5):
    delay = 10
    for attempt in range(1, attempts + 1):
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                return json.load(response)
        except (urllib.error.URLError, json.JSONDecodeError) as error:
            if attempt == attempts:
                raise
            print(f"Download failed ({error}); retrying in {delay}s …", file=sys.stderr)
            time.sleep(delay)
            delay *= 2


def download(source, overpass_url):
    headers = {"User-Agent": USER_AGENT}
    if source == "overpass":
        body = urllib.parse.urlencode({"data": overpass_query()}).encode()
        request = urllib.request.Request(overpass_url, data=body, headers=headers)
    else:
        url = f"{OSM_API_URL}?bbox={WEST},{SOUTH},{EAST},{NORTH}"
        request = urllib.request.Request(url, headers=headers)
    print(f"Downloading OSM data from {request.full_url} …", file=sys.stderr)
    return fetch(request)


def project(node):
    x = (node["lon"] - WEST) * UNITS_PER_DEG_LON
    y = (NORTH - node["lat"]) * UNITS_PER_DEG_LAT
    return [round(x, 1), round(y, 1)]


def inside_world(point):
    x, y = point
    return 0 <= x <= WORLD_WIDTH and 0 <= y <= WORLD_HEIGHT


def area_type(tags):
    for key, values in AREA_TAGS.items():
        if tags.get(key) in values:
            return tags[key]
    return None


def build(osm):
    nodes = {e["id"]: e for e in osm["elements"] if e["type"] == "node"}
    ways = sorted((e for e in osm["elements"] if e["type"] == "way"), key=lambda e: e["id"])
    data = {"roads": [], "buildings": [], "areas": [], "rails": [], "waterways": []}

    for way in ways:
        tags = way.get("tags", {})
        if not all(node_id in nodes for node_id in way["nodes"]):
            continue
        points = [project(nodes[node_id]) for node_id in way["nodes"]]
        # Keep whole ways that touch the game area, even if they extend beyond it.
        if not any(inside_world(point) for point in points):
            continue

        if tags.get("highway") in ROAD_TYPES:
            data["roads"].append({"p": points, "type": tags["highway"], "name": tags.get("name", "")})
        elif "building" in tags:
            data["buildings"].append(points)
        elif area_type(tags):
            data["areas"].append({"p": points, "type": area_type(tags)})
        elif tags.get("railway") in RAIL_TYPES:
            data["rails"].append(points)
        elif tags.get("waterway") in WATERWAY_TYPES:
            data["waterways"].append(points)

    return data


def main():
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--source", choices=["overpass", "osmapi"], default="overpass",
                        help="where to download OSM data from (default: overpass)")
    parser.add_argument("--overpass-url", default=OVERPASS_URL, help="Overpass API endpoint")
    parser.add_argument("--input", type=Path, help="read OSM JSON from this file instead of downloading")
    parser.add_argument("--save", type=Path, help="also save the downloaded OSM JSON to this file")
    parser.add_argument("--output", type=Path, default=root / "map-data.js",
                        help="output file (default: map-data.js in the repository root)")
    args = parser.parse_args()

    if args.input:
        osm = json.loads(args.input.read_text(encoding="utf-8"))
    else:
        osm = download(args.source, args.overpass_url)
        if args.save:
            args.save.write_text(json.dumps(osm), encoding="utf-8")

    data = build(osm)
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    args.output.write_text(f"{HEADER}const MAP_DATA = {payload};\n", encoding="utf-8")
    counts = ", ".join(f"{len(items)} {name}" for name, items in data.items())
    print(f"Wrote {args.output}: {counts}", file=sys.stderr)


if __name__ == "__main__":
    main()

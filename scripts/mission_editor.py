"""Local server for the mission editor.

Serves the game folder and a small JSON API that reads and writes the
mission files in ``missions/`` and the people and places in ``data/``.
Binds to localhost only.

    uv run scripts/mission_editor.py            # http://localhost:8001/editor.html
    uv run scripts/mission_editor.py --port 9000 --no-browser
"""

import argparse
import json
import re
import threading
import webbrowser
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MISSIONS = ROOT / "missions"
INDEX = MISSIONS / "index.json"
DATA = ROOT / "data"
FILE_PATTERN = re.compile(r"m_\d{3}\.json")
WORLD = (2590, 1776)
REQUIRED_TEXT = ("title", "description")
OPTIONAL_TEXT = ("caller", "picture", "greeting", "pickup_message", "success_message")
POINTS = ("mission_location", "mission_end")
ID_PATTERN = re.compile(r"[a-z0-9_]{1,40}")
PERSON_KEYS = ("id", "first_name", "last_name", "nickname", "age", "emoji", "home")
PLACE_KEYS = ("id", "name", "emoji", "location", "home_of")
lock = threading.Lock()


def read_ids(file: str) -> set[str]:
    """Ids of the people or places in data/<file>; empty if the file is missing."""
    try:
        items = json.loads((DATA / file).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return set()
    return {item["id"] for item in items if isinstance(item, dict) and isinstance(item.get("id"), str)}


def read_index() -> list[str]:
    return json.loads(INDEX.read_text(encoding="utf-8")) if INDEX.exists() else []


def write_json(path: Path, data) -> None:
    text = json.dumps(data, ensure_ascii=False, indent=4)
    # Points on one line, like the hand-written files: [982.3, 1062.6]
    text = re.sub(r"\[\s*(-?[\d.]+),\s*(-?[\d.]+)\s*\]", r"[\1, \2]", text)
    path.write_text(text + "\n", encoding="utf-8")


def is_point(value) -> bool:
    return (
        isinstance(value, list)
        and len(value) == 2
        and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in value)
        and 0 <= value[0] <= WORLD[0]
        and 0 <= value[1] <= WORLD[1]
    )


def is_text(value) -> bool:
    return isinstance(value, str) and bool(value.strip())


def write_entities(path: Path, items: list[dict], keys: tuple[str, ...]) -> None:
    """One entry per line, like the hand-written files; points as [982.0, 1062.6], not [982, 1062.6]."""
    def value(key, item):
        return [float(v) for v in item[key]] if key in ("home", "location") and item[key] is not None else item[key]
    lines = [json.dumps({key: value(key, item) for key in keys if key in item}, ensure_ascii=False) for item in items]
    path.write_text("[\n" + ",\n".join(f"    {line}" for line in lines) + "\n]\n", encoding="utf-8")


def validate_entities(data) -> str | None:
    """Return an error message, or None if people and places fit together and to the missions."""
    if not isinstance(data, dict) or not isinstance(data.get("persons"), list) or not isinstance(data.get("places"), list):
        return "„persons“ und „places“ müssen Listen sein"
    persons, places = data["persons"], data["places"]
    person_ids: set[str] = set()
    for person in persons:
        if not isinstance(person, dict) or not isinstance(person.get("id"), str) or not ID_PATTERN.fullmatch(person["id"]):
            return "Ungültige Personen-ID"
        pid = person["id"]
        if pid in person_ids:
            return f"Personen-ID „{pid}“ gibt es zweimal"
        person_ids.add(pid)
        if not is_text(person.get("first_name")):
            return f"„{pid}“: Vorname fehlt"
        if not is_text(person.get("emoji")):
            return f"„{pid}“: Bild fehlt"
        for key in ("last_name", "nickname"):
            if key in person and not isinstance(person[key], str):
                return f"„{pid}“: „{key}“ muss Text sein"
        age = person.get("age")
        if age is not None and not (isinstance(age, int) and not isinstance(age, bool) and 0 <= age <= 150):
            return f"„{pid}“: Alter muss eine Zahl von 0 bis 150 sein"
        if person.get("home") is not None and not is_point(person["home"]):
            return f"„{pid}“: Wohnadresse muss ein Punkt auf der Karte sein"
    place_ids: set[str] = set()
    residence: dict[str, dict] = {}
    for place in places:
        if not isinstance(place, dict) or not isinstance(place.get("id"), str) or not ID_PATTERN.fullmatch(place["id"]):
            return "Ungültige Orts-ID"
        lid = place["id"]
        if lid in place_ids:
            return f"Orts-ID „{lid}“ gibt es zweimal"
        place_ids.add(lid)
        if not is_text(place.get("name")):
            return f"„{lid}“: Name fehlt"
        if not is_text(place.get("emoji")):
            return f"„{lid}“: Bild fehlt"
        if not is_point(place.get("location")):
            return f"„{lid}“: Ort muss ein Punkt auf der Karte sein"
        home_of = place.get("home_of", [])
        if not isinstance(home_of, list):
            return f"„{lid}“: „home_of“ muss eine Liste sein"
        for pid in home_of:
            if pid not in person_ids:
                return f"„{lid}“: unbekannte Person „{pid}“"
            if pid in residence:
                return f"„{pid}“ wohnt an zwei Orten"
            residence[pid] = place
    for person in persons:
        place = residence.get(person["id"])
        if place and person.get("home") != place["location"]:
            return f"Wohnadresse von „{person['id']}“ passt nicht zu „{place['id']}“"
    # Missions must keep working.
    known_persons = read_ids("persons.json")
    for file in read_index():
        try:
            mission = json.loads((MISSIONS / file).read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        needed = [mission.get("person")]
        if mission.get("caller") in known_persons:
            needed.append(mission["caller"])
        for pid in needed:
            if isinstance(pid, str) and pid not in person_ids:
                return f"Mission {file} braucht die Person „{pid}“"
        for key in POINTS:
            if isinstance(mission.get(key), str) and mission[key] not in place_ids:
                return f"Mission {file} braucht den Ort „{mission[key]}“"
    return None


def validate(data) -> str | None:
    """Return an error message, or None if the mission is valid (same rules as the game)."""
    if not isinstance(data, dict):
        return "Mission muss ein Objekt sein"
    for key in REQUIRED_TEXT:
        if not isinstance(data.get(key), str) or not data[key].strip():
            return f"„{key}“ fehlt"
    for key in OPTIONAL_TEXT:
        if key in data and not isinstance(data[key], str):
            return f"„{key}“ muss Text sein"
    if "person" in data and (not isinstance(data["person"], str) or data["person"] not in read_ids("persons.json")):
        return "„person“ muss eine bekannte Person sein"
    places = read_ids("places.json")
    for key in POINTS:
        point = data.get(key)
        if isinstance(point, str):
            if point not in places:
                return f"„{key}“: unbekannter Ort „{point}“"
            continue
        if not is_point(point):
            return f"„{key}“ muss ein Punkt auf der Karte sein"
    return None


def clean(data: dict) -> dict:
    """Keep known keys in a stable order, like the hand-written files."""
    order = ("title", "caller", "person", "picture", "description", *POINTS, "greeting", "pickup_message", "success_message")
    return {key: data[key] for key in order if key in data and data[key] != ""}


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Always serve fresh files so new missions show up immediately.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, status: int, data) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_body(self):
        length = int(self.headers.get("Content-Length") or 0)
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None

    def route(self) -> tuple[bool, str | None]:
        """(is API request, mission file name or None)."""
        path = self.path.split("?", 1)[0]
        if path == "/api/missions":
            return True, None
        if path.startswith("/api/missions/"):
            return True, path.removeprefix("/api/missions/")
        return False, None

    def mission_file(self, name: str | None) -> Path | None:
        if not name or not FILE_PATTERN.fullmatch(name):
            self.send_json(HTTPStatus.BAD_REQUEST, {"error": "Ungültiger Dateiname"})
            return None
        return MISSIONS / name

    def do_GET(self):
        api, name = self.route()
        if not api:
            return super().do_GET()
        if name is not None:
            return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Unbekannt"})
        with lock:
            missions = []
            for file in read_index():
                try:
                    missions.append({"file": file, "mission": json.loads((MISSIONS / file).read_text(encoding="utf-8"))})
                except (OSError, json.JSONDecodeError) as error:
                    print(f"Mission {file} konnte nicht gelesen werden: {error}", flush=True)
        self.send_json(HTTPStatus.OK, missions)

    def do_POST(self):
        api, name = self.route()
        if not api or name is not None:
            return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Unbekannt"})
        data = self.read_body()
        if error := validate(data):
            return self.send_json(HTTPStatus.BAD_REQUEST, {"error": error})
        with lock:
            index = read_index()
            used = {int(f[2:5]) for f in index if FILE_PATTERN.fullmatch(f)}
            used |= {int(p.name[2:5]) for p in MISSIONS.glob("m_*.json") if FILE_PATTERN.fullmatch(p.name)}
            number = max(used, default=0) + 1
            if number > 999:
                return self.send_json(HTTPStatus.CONFLICT, {"error": "Zu viele Missionen"})
            file = f"m_{number:03d}.json"
            write_json(MISSIONS / file, clean(data))
            write_json(INDEX, index + [file])
        print(f"Neue Mission gespeichert: missions/{file}", flush=True)
        self.send_json(HTTPStatus.CREATED, {"file": file})

    def put_entities(self):
        data = self.read_body()
        with lock:
            if error := validate_entities(data):
                return self.send_json(HTTPStatus.BAD_REQUEST, {"error": error})
            write_entities(DATA / "persons.json", data["persons"], PERSON_KEYS)
            write_entities(DATA / "places.json", data["places"], PLACE_KEYS)
        print("Personen und Orte gespeichert: data/persons.json, data/places.json", flush=True)
        self.send_json(HTTPStatus.OK, {"persons": len(data["persons"]), "places": len(data["places"])})

    def do_PUT(self):
        if self.path.split("?", 1)[0] == "/api/entities":
            return self.put_entities()
        api, name = self.route()
        if not api:
            return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Unbekannt"})
        path = self.mission_file(name)
        if path is None:
            return
        data = self.read_body()
        if error := validate(data):
            return self.send_json(HTTPStatus.BAD_REQUEST, {"error": error})
        with lock:
            if name not in read_index():
                return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Mission nicht gefunden"})
            write_json(path, clean(data))
        print(f"Mission geändert: missions/{name}", flush=True)
        self.send_json(HTTPStatus.OK, {"file": name})

    def do_DELETE(self):
        api, name = self.route()
        if not api:
            return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Unbekannt"})
        path = self.mission_file(name)
        if path is None:
            return
        with lock:
            index = read_index()
            if name not in index:
                return self.send_json(HTTPStatus.NOT_FOUND, {"error": "Mission nicht gefunden"})
            write_json(INDEX, [f for f in index if f != name])
            path.unlink(missing_ok=True)
        print(f"Mission gelöscht: missions/{name}", flush=True)
        self.send_json(HTTPStatus.OK, {"file": name})


def main() -> None:
    parser = argparse.ArgumentParser(description="Missions-Editor für Klein Lale (nur lokal)")
    parser.add_argument("--port", type=int, default=8001)
    parser.add_argument("--no-browser", action="store_true", help="Browser nicht automatisch öffnen")
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), partial(Handler, directory=str(ROOT)))
    url = f"http://localhost:{args.port}/editor.html"
    print(f"Missions-Editor läuft: {url}  (Beenden mit Strg+C)", flush=True)
    if not args.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nTschüss!", flush=True)


if __name__ == "__main__":
    main()

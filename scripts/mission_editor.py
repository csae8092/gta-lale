"""Local server for the mission editor.

Serves the game folder and a small JSON API that reads and writes the
mission files in ``missions/``. Binds to localhost only.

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
        if not (
            isinstance(point, list)
            and len(point) == 2
            and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in point)
            and 0 <= point[0] <= WORLD[0]
            and 0 <= point[1] <= WORLD[1]
        ):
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

    def do_PUT(self):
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

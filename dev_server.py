"""Website im lokalen Netzwerk mit Live-Reload: python3 dev_server.py"""

import argparse
import hashlib
import io
import json
import socket
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import ip_address
from pathlib import Path
from urllib.parse import unquote, urlsplit

from core.main import handle_chat
from core.worker_registry import heartbeat, is_online

ROOT = Path(__file__).resolve().parent
WEBSITE = ROOT / "website"
DATA = ROOT / "data"


def network_addresses():
    """IPv4-Adressen für andere Geräte im lokalen Netzwerk ermitteln."""
    addresses = set()
    try:
        addresses.update(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:
        pass
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            # Nur die lokale Route abfragen; es werden keine Daten gesendet.
            probe.connect(("192.0.2.1", 1))
            addresses.add(probe.getsockname()[0])
    except OSError:
        pass
    return sorted(
        address for address in addresses
        if not ip_address(address).is_loopback and not ip_address(address).is_unspecified
    )


def revision():
    """Auch neue, gelöschte und atomar gespeicherte Dateien erkennen."""
    digest = hashlib.sha256()
    for directory in (WEBSITE, DATA):
        for path in sorted(directory.rglob("*")):
            try:
                if path.is_file():
                    stat = path.stat()
                    digest.update(
                        f"{path.relative_to(ROOT)}:{stat.st_mtime_ns}:{stat.st_size}".encode()
                    )
            except FileNotFoundError:
                # Ein Editor kann Dateien während des Speicherns ersetzen.
                continue
    return digest.hexdigest()


def reload_script(version):
    return f"""<script>
(() => {{
  const version = {json.dumps(version)};
  async function checkForChanges() {{
    try {{
      const response = await fetch('/__dev__/version', {{cache: 'no-store'}});
      if (response.ok && (await response.json()).version !== version) {{
        window.location.reload();
        return;
      }}
    }} catch (_) {{
      // Nach einem Serverneustart automatisch weiterprüfen.
    }}
    window.setTimeout(checkForChanges, 500);
  }}
  window.setTimeout(checkForChanges, 500);
}})();
</script>""".encode()


class DevHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        url_path = unquote(urlsplit(path).path).lstrip("/")
        if url_path == "data" or url_path.startswith("data/"):
            base, relative = DATA, url_path[4:].lstrip("/")
        else:
            base = WEBSITE
            relative = url_path[8:] if url_path.startswith("website/") else url_path
        candidate = (base / relative).resolve()
        if not candidate.is_relative_to(base.resolve()):
            return str(WEBSITE / "__invalid_path__")
        return str(candidate)

    def list_directory(self, path):
        self.send_error(404, "Keine Website-Datei gefunden")
        return None

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def send_content(self, content, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        return io.BytesIO(content)

    def send_head(self):

        if self.path == "/api/worker/status":
            return self.send_content(
                json.dumps({"online": is_online()}).encode(),
                "application/json"
            )

        if urlsplit(self.path).path == "/__dev__/version":
            return self.send_content(
                json.dumps({"version": revision()}).encode(), "application/json"
            )

        path = Path(self.translate_path(self.path))
        if path.is_dir():
            if not urlsplit(self.path).path.endswith("/"):
                return super().send_head()
            path = path / "index.html"
        if path.suffix.lower() in (".html", ".htm") and path.is_file():
            # Vor dem Lesen messen: Speichern während der Antwort löst Reload aus.
            script = reload_script(revision())
            content = path.read_bytes()
            closing_body = content.lower().rfind(b"</body>")
            if closing_body >= 0:
                content = content[:closing_body] + script + content[closing_body:]
            else:
                content += script
            return self.send_content(content, "text/html; charset=utf-8")

        # Auch bereits zuvor gecachte Dateien müssen frisch ausgeliefert werden.
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        return super().send_head()

    def log_request(self, code="-", size="-"):
        if urlsplit(self.path).path != "/__dev__/version":
            super().log_request(code, size)

    def do_POST(self):
        if self.path == "/api/worker/heartbeat":
            heartbeat()
            self.send_response(204)
            self.end_headers()
            return

        if self.path != "/api/chat":
            self.send_error(404)
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(length))
            message = data["message"]
            if not isinstance(message, str) or not message.strip():
                raise ValueError()
        except (ValueError, KeyError, TypeError):
            self.send_error(400, "Ungueltige Chatnachricht")
            return

        result = handle_chat(message)
        response = json.dumps(result).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--bind", default="0.0.0.0",
        help="Lauschadresse (Standard: 0.0.0.0 für das lokale Netzwerk)",
    )
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with ThreadingHTTPServer(
        (args.bind, args.port), partial(DevHandler, directory=str(WEBSITE))
    ) as server:
        port = server.server_port
        print("ATLAS – Live-Reload aktiv", flush=True)
        if args.bind == "0.0.0.0":
            print(f"Auf diesem Computer: http://127.0.0.1:{port}/", flush=True)
            addresses = network_addresses()
            for address in addresses:
                print(f"Auf dem anderen PC:  http://{address}:{port}/", flush=True)
            if not addresses:
                print(
                    f"Auf dem anderen PC: http://<IP dieses Computers>:{port}/ "
                    "(IP-Adresse in den Netzwerkeinstellungen nachsehen)",
                    flush=True,
                )
        else:
            print(f"Adresse: http://{args.bind}:{port}/", flush=True)
        print("Änderungen speichern → Browser lädt automatisch neu. Ende: Ctrl+C.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

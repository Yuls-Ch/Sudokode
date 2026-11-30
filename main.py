"""Servidor local para la web estática de Sudokode.

La aplicación final vive en `web/` y no necesita Python para ejecutarse:
este script solo levanta un servidor HTTP para probarla en local antes de
desplegarla en Firebase Hosting.

Uso:
    python main.py
"""

import functools
import http.server
import socketserver
import threading
import webbrowser
from pathlib import Path

WEB_DIR = Path(__file__).resolve().parent / "web"
PUERTO = 8000


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, formato, *argumentos):
        print(f"  {self.address_string()} · {formato % argumentos}")


def main():
    if not (WEB_DIR / "index.html").exists():
        raise SystemExit("No se encontró web/index.html")

    manejador = functools.partial(Handler, directory=str(WEB_DIR))
    socketserver.TCPServer.allow_reuse_address = True

    with socketserver.ThreadingTCPServer(("127.0.0.1", PUERTO), manejador) as httpd:
        url = f"http://127.0.0.1:{PUERTO}/"
        print(f"Sudokode · web local en {url}")
        print("Ctrl+C para detener el servidor.")
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServidor detenido.")


if __name__ == "__main__":
    main()

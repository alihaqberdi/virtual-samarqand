#!/usr/bin/env python3
"""O'yinni shu kompyuterda ochadigan server.

    python asboblar/server.py [port]

Keyin brauzerda http://localhost:8000/oyin/ ni oching. To'xtatish: Ctrl+C. Faqat shu kompyuterdan ko'rinadi.
"""
import functools
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ILDIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Ishlovchi(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg"}

    def end_headers(self):      # o'zgartirilgan fayl sahifa yangilanganda darrov ko'rinsin
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_request(self, kod="-", hajm="-"):      # faqat xatolar yoziladi
        if str(getattr(kod, "value", kod)) >= "400":
            super().log_request(kod, hajm)


class Server(ThreadingHTTPServer):
    request_queue_size = 128      # o'yin birdan ko'p fayl so'raydi, odatdagi 5 yetmaydi
    daemon_threads = True


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    try:
        server = Server(("127.0.0.1", port), functools.partial(Ishlovchi, directory=ILDIZ))
    except OSError:
        sys.exit("%d-port band. Boshqasini bering: python asboblar/server.py %d" % (port, port + 1))
    print("O'yin: http://localhost:%d/oyin/   (to'xtatish: Ctrl+C)" % port, flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass

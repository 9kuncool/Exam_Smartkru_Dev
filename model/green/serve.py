"""Let the app use the scanner. Only this computer can reach it; the app goes through src/app/api/scan+api.ts.

python serve.py
"""
import argparse
import base64
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import cv2
import numpy as np

from scan import Scanner

MAX_BYTES = 30_000_000


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        """Body: {"image": base64 photo, "questions": 60, "choices": ["ก", "ข", "ค", "ง"]}"""
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= MAX_BYTES:
                return self.reply(413, {"error": "photo is missing or too big"})
            body = json.loads(self.rfile.read(size))
            count, choices = int(body["questions"]), [str(c) for c in body["choices"]]
            data = base64.b64decode(body["image"].split(",")[-1])  # browsers send "data:image/jpeg;base64,..."
            photo = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_GRAYSCALE)
            if photo is None or not 1 <= count <= 200:
                raise ValueError("bad photo or question count")
        except (KeyError, TypeError, ValueError, AttributeError, cv2.error) as error:
            return self.reply(400, {"error": str(error)})
        result = scanner.scan(photo, count, choices=choices)
        self.reply(200, {"found": result is not None, **(result or {})})

    def reply(self, status, value):
        data = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    scanner = Scanner()
    print(f"scanner ready on http://127.0.0.1:{args.port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()

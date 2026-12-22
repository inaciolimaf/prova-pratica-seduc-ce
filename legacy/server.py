"""Servidor local do Ensaio da Prova Prática.

Serve a página e faz a ponte com a IA (OpenRouter), usando a chave do .env do ResumeAI.
Uso: python3 server.py [porta]   (padrão 8770)
"""

import json
import os
import pathlib
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = pathlib.Path(__file__).resolve().parent
ENV_FILE = HERE.parent / "ResumeAI" / "ResumeAI-Revenge" / ".env"
URL = "https://openrouter.ai/api/v1/chat/completions"


def load_env(path: pathlib.Path) -> dict[str, str]:
    env = {}
    for line in path.read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip().lower()] = v.strip().strip('"').strip("'")
    return env


ENV = load_env(ENV_FILE)
KEY = os.environ.get("OPENROUTER_API_KEY") or ENV.get("openai_api_key", "")
MODEL = os.environ.get("ENSAIO_MODEL") or ENV.get("openai_model") or "deepseek/deepseek-v4-flash"
PROVIDER = ENV.get("openai_provider", "")


def page() -> bytes:
    html = (HERE / "ensaio-prova-pratica.html").read_text()
    i = html.index("<meta")
    return (html[:i] + '<script src="/shim.js"></script>\n' + html[i:]).encode()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        sys.stderr.write("%s\n" % (fmt % args))

    def send(self, code: int, body: bytes, ctype: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/", "/index.html"):
            self.send(200, page(), "text/html; charset=utf-8")
        elif path == "/shim.js":
            self.send(200, (HERE / "shim.js").read_bytes(), "text/javascript; charset=utf-8")
        elif path == "/health":
            self.send(200, json.dumps({"ok": True, "model": MODEL, "key": bool(KEY)}).encode(), "application/json")
        else:
            self.send(404, b"not found", "text/plain")

    def do_POST(self):
        if self.path != "/api/sample":
            self.send(404, b"not found", "text/plain")
            return
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        prompt = str(body.get("prompt", ""))[:200_000]
        if not KEY:
            self.send(500, "Chave de API não encontrada no .env do ResumeAI.".encode(), "text/plain; charset=utf-8")
            return
        self.stream(prompt)

    def stream(self, prompt: str) -> None:
        payload = {"model": MODEL, "stream": True, "messages": [{"role": "user", "content": prompt}]}
        if PROVIDER:
            payload["provider"] = {"order": [PROVIDER], "allow_fallbacks": True}
        req = urllib.request.Request(
            URL,
            data=json.dumps(payload).encode(),
            headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json", "X-Title": "Ensaio Prova Pratica"},
        )
        try:
            resp = urllib.request.urlopen(req, timeout=180)
        except urllib.error.HTTPError as e:
            code = 429 if e.code == 429 else 502
            self.send(code, f"IA respondeu {e.code}: {e.read()[:300].decode(errors='ignore')}".encode(), "text/plain; charset=utf-8")
            return
        except OSError as e:
            self.send(502, f"Falha ao falar com a IA: {e}".encode(), "text/plain; charset=utf-8")
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        with resp:
            for raw in resp:
                line = raw.decode(errors="ignore").strip()
                if not line.startswith("data:"):
                    continue
                data = line[5:].strip()
                if data == "[DONE]":
                    break
                try:
                    chunk = json.loads(data)
                except ValueError:
                    continue
                if "error" in chunk:
                    self.wfile.write(f"[[ERRO]]{chunk['error'].get('message', 'erro')}".encode())
                    break
                delta = (chunk.get("choices") or [{}])[0].get("delta", {}).get("content")
                if delta:
                    self.wfile.write(delta.encode())
                    self.wfile.flush()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
    print(f"Ensaio da Prova Prática em http://localhost:{port}  (modelo {MODEL}, chave {'ok' if KEY else 'AUSENTE'})")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()

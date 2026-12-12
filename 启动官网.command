#!/bin/zsh
cd "${0:A:h}/AnkleFlow-website" || exit 1
exec python3 - <<'PY'
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen
import errno
import webbrowser

address = ("127.0.0.1", 8765)
url = "http://127.0.0.1:8765/"
try:
    server = ThreadingHTTPServer(address, SimpleHTTPRequestHandler)
except OSError as error:
    if error.errno != errno.EADDRINUSE:
        raise
    try:
        with urlopen(url, timeout=2) as response:
            running = response.read(4096) == Path("index.html").read_bytes()[:4096]
    except OSError:
        running = False
    if not running:
        raise SystemExit("端口 8765 已被其他程序占用，请先释放端口。")
    print("回步 AnkleFlow 已在运行", url)
    webbrowser.open(url)
else:
    with server:
        print("回步 AnkleFlow", url, "\n请保留此窗口，按 Control+C 停止服务。", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\n本地服务已停止。")
PY

"""Loopback-only local launcher; no installation or external traffic."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial
import threading
import webbrowser

if __name__ == '__main__':
    root = Path(__file__).resolve().parent
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', 8765), handler)
    except OSError as error:
        print(f'Cannot start local server: {error}')
        print('Try opening index.html directly, or close the other server on port 8765.')
        raise SystemExit(1)
    print('Handwriting studio: http://127.0.0.1:8765/index.html')
    print('Keep this window open. Ctrl+C stops the server.')
    threading.Timer(.5, lambda: webbrowser.open('http://127.0.0.1:8765/index.html')).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

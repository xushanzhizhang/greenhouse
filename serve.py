# Minimal zero-dependency static server for the digital-twin dashboard.
# Usage: py -3 serve.py [port]
import os, sys, mimetypes
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8090

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        path = self.path.split('?')[0].lower()
        ext = os.path.splitext(path)[1]
        if ext == '.glb':
            self.send_header('Cache-Control', 'public, max-age=86400')
        else:
            self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
            self.send_header('Pragma', 'no-cache')
        super().end_headers()

    def translate_path(self, path):
        p = super().translate_path(path)
        if os.path.isdir(p) and os.path.exists(os.path.join(p, 'index.html')):
            return os.path.join(p, 'index.html')
        return p

    def log_message(self, fmt, *args):
        pass

if __name__ == '__main__':
    os.chdir(ROOT)
    srv = ThreadingHTTPServer(('0.0.0.0', PORT), Handler)
    print('serving %s on http://localhost:%d/web/index.html' % (ROOT, PORT))
    srv.serve_forever()
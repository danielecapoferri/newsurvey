"""Server locale del prototipo, senza cache: il telefono vede sempre l'ultima versione.
Uso (dalla cartella prototipo-web):  python3 serve.py        (porta 8080)
                                     python3 serve.py 9000   (altra porta)
"""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()


print(f'Prototipo su http://localhost:{PORT}  (Ctrl + C per fermare)')
ThreadingHTTPServer(('', PORT), NoCacheHandler).serve_forever()

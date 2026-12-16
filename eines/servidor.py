#!/usr/bin/env python3
"""
Servidor local per provar la web a l'ordinador.

Ús (des de la carpeta principal de la web):
    python3 eines/servidor.py
i obre http://localhost:8000 al navegador. Per aturar-lo: Ctrl + C.

No guarda res en memòria cau: si canvies un fitxer, només cal recarregar la pàgina.
"""
import http.server
import os
import re
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class SenseCau(http.server.SimpleHTTPRequestHandler):
    """Sense memòria cau i amb peticions parcials (Range), perquè els vídeos es puguin avançar."""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def send_head(self):
        rang = self.headers.get("Range", "")
        ruta = self.translate_path(self.path)
        m = re.match(r"bytes=(\d*)-(\d*)$", rang.strip())
        if not m or not os.path.isfile(ruta):
            return super().send_head()
        mida = os.path.getsize(ruta)
        inici = int(m.group(1)) if m.group(1) else max(0, mida - int(m.group(2) or 0))
        final = int(m.group(2)) if m.group(1) and m.group(2) else mida - 1
        final = min(final, mida - 1)
        if inici > final:
            self.send_error(416, "Rang no vàlid")
            return None
        f = open(ruta, "rb")
        f.seek(inici)
        self._queden = final - inici + 1
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(ruta))
        self.send_header("Content-Range", f"bytes {inici}-{final}/{mida}")
        self.send_header("Content-Length", str(self._queden))
        self.end_headers()
        return f

    def copyfile(self, origen, desti):
        queden = getattr(self, "_queden", None)
        if queden is None:
            return super().copyfile(origen, desti)
        self._queden = None
        while queden > 0:
            tros = origen.read(min(64 * 1024, queden))
            if not tros:
                break
            try:
                desti.write(tros)
            except (BrokenPipeError, ConnectionResetError):
                break
            queden -= len(tros)


http.server.SimpleHTTPRequestHandler.extensions_map.update({".topojson": "application/json", ".js": "text/javascript"})
print(f"Web a http://localhost:{PORT}  (Ctrl + C per aturar)")
http.server.ThreadingHTTPServer(("", PORT), SenseCau).serve_forever()

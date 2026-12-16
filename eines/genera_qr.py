#!/usr/bin/env python3
"""
Genera el codi QR (PNG) que porta a la web publicada.

Primer cal instal·lar la biblioteca (només un cop):
    python3 -m pip install "qrcode[pil]"

Ús (des de la carpeta principal de la web):
    python3 eines/genera_qr.py https://el-teu-usuari.github.io/nom-del-repositori/

Opcions:
    --sortida FITXER   nom del PNG (per defecte: qr-web.png)
    --text "TEXT"      text que surt sota el codi (per defecte, l'adreça sense https://)
    --sense-text       només el codi, sense text a sota
    --mida N           mida de cada quadradet en píxels (per defecte 24, uns 1.000 px d'amplada)

Consells per imprimir-lo al treball:
  - Mida mínima recomanada: 3 x 3 cm. Deixa marge blanc al voltant (el PNG ja en porta).
  - Prova'l amb dos mòbils diferents abans d'imprimir.
  - Si canvies l'adreça de la web, torna a generar el QR.
"""

import argparse
import sys

try:
    import qrcode
    from qrcode.constants import ERROR_CORRECT_Q
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit('Falta la biblioteca. Instal·la-la amb:\n    python3 -m pip install "qrcode[pil]"')

TINTA = (30, 42, 54)       # #1e2a36, el color del text de la web
FONS = (255, 255, 255)


def lletra(mida):
    """Busca una lletra del sistema; si no en troba cap, fa servir la de Pillow."""
    for ruta in ("/System/Library/Fonts/Supplemental/Arial.ttf",            # macOS
                 "/System/Library/Fonts/Helvetica.ttc",                     # macOS
                 "C:/Windows/Fonts/arial.ttf",                              # Windows
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):        # Linux
        try:
            return ImageFont.truetype(ruta, mida)
        except OSError:
            continue
    try:
        return ImageFont.load_default(size=mida)
    except TypeError:
        return ImageFont.load_default()


def main():
    p = argparse.ArgumentParser(description="Genera el QR de la web en PNG.")
    p.add_argument("url", help="adreça de la web publicada (https://...)")
    p.add_argument("--sortida", default="qr-web.png")
    p.add_argument("--text", default=None)
    p.add_argument("--sense-text", action="store_true")
    p.add_argument("--mida", type=int, default=24)
    a = p.parse_args()

    if not a.url.startswith(("https://", "http://")):
        sys.exit("L'adreça ha de començar per https://")

    # Correcció d'errors Q (25 %): el QR es llegeix encara que estigui una mica brut o arrugat.
    qr = qrcode.QRCode(error_correction=ERROR_CORRECT_Q, box_size=a.mida, border=4)
    qr.add_data(a.url)
    qr.make(fit=True)
    codi = qr.make_image(fill_color=TINTA, back_color=FONS).convert("RGB")

    if not a.sense_text:
        text = a.text if a.text is not None else a.url.split("://", 1)[1].rstrip("/")
        font = lletra(max(18, codi.width // 26))
        mesura = ImageDraw.Draw(codi).textbbox((0, 0), text, font=font)
        amplada_text = mesura[2] - mesura[0]
        alt_text = mesura[3] - mesura[1]
        marge = a.mida * 4
        amplada = max(codi.width, amplada_text + 2 * marge)
        img = Image.new("RGB", (amplada, codi.height + alt_text + marge), FONS)
        img.paste(codi, ((amplada - codi.width) // 2, 0))
        ImageDraw.Draw(img).text(((amplada - amplada_text) // 2, codi.height - a.mida), text, fill=TINTA, font=font)
        codi = img

    codi.save(a.sortida, dpi=(300, 300))
    print(f"QR desat a {a.sortida} ({codi.width} x {codi.height} px) -> {a.url}")


if __name__ == "__main__":
    main()

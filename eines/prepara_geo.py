#!/usr/bin/env python3
"""
Converteix els límits administratius de l'ICGC (GeoJSON) en TopoJSON lleugers
per al mapa de la web. Només cal tornar-lo a executar si l'ICGC canvia els límits.

Font: Institut Cartogràfic i Geològic de Catalunya (ICGC), Divisions
administratives v2r2 (20/01/2026), escala 1:1.000.000. Llicència CC BY 4.0.
https://datacloud.icgc.cat/datacloud/divisions-administratives/json_unzip/

Requisits (una sola vegada):
    python3 -m pip install topojson shapely

Ús (des de la carpeta principal):
    python3 eines/prepara_geo.py comarques.json municipis.json
"""

import json
import os
import sys

import topojson as tp

ARREL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def converteix(entrada, sortida, nom, camps, tolerancia):
    with open(entrada, encoding="utf-8") as f:
        gj = json.load(f)
    for feat in gj["features"]:
        feat["properties"] = {k: feat["properties"][k] for k in camps}
    topo = tp.Topology(gj, object_name=nom, prequantize=1e5, toposimplify=tolerancia)
    with open(sortida, "w", encoding="utf-8") as f:
        f.write(topo.to_json())
    print(f"{sortida}: {os.path.getsize(sortida) // 1024} kB")


if __name__ == "__main__":
    com, mun = sys.argv[1], sys.argv[2]
    converteix(com, os.path.join(ARREL, "geo", "comarques.topojson"), "comarques",
               ["CODICOMAR", "NOMCOMAR"], 0.0015)
    converteix(mun, os.path.join(ARREL, "geo", "municipis.topojson"), "municipis",
               ["CODIMUNI", "NOMMUNI", "CODICOMAR"], 0.0012)

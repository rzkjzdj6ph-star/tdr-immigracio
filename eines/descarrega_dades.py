#!/usr/bin/env python3
"""
Descarrega les dades de població estrangera de l'API oberta de l'Idescat
i genera els fitxers JSON de la carpeta /data.

Ús (des de la carpeta principal de la web):
    python3 eines/descarrega_dades.py

No cal instal·lar res: només fa servir la biblioteca estàndard de Python 3.

Fonts (API Taules v2 de l'Idescat, https://www.idescat.cat/dades/taules/):
  - Padró continu (pmh/680): població per nacionalitat, 2000-2022.
  - Cens de població anual (censph/478): població per nacionalitat, 2021-2025.
  - Cens de població anual (censph/6000): població estrangera per país, 2021-2025.
  - Cens de població anual (censph/5990): població per lloc de naixement, 2021-2025.
  - Estadística de naixements (naix/6393): nascuts vius per nacionalitat de la mare.
  - INE, Estadística continua de població (sèries ECP4961 i ECP4901): Espanya.

Criteri de la sèrie: 2000-2020 padró continu; 2021 en endavant cens anual,
que és la xifra oficial que publica ara l'Idescat (i la que fa servir el TdR
per al 2023-2025). Cada any porta la seva font al JSON.
"""

import json
import os
import sys
import time
import urllib.parse
import urllib.request

API = "https://api.idescat.cat/taules/v2/"
ARREL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ARREL, "data")

ANYS_PADRO = list(range(2000, 2021))      # 2000-2020
FONT_PADRO = "Idescat, a partir del Padró continu de l'INE"
FONT_CENS = "Idescat, a partir del Cens de població anual de l'INE"
DATA_DESCARREGA = time.strftime("%Y-%m-%d")


def baixa(cami, **params):
    params["lang"] = "ca"
    url = API + cami + "/data?" + urllib.parse.urlencode(params, safe=",")
    for intent in range(4):
        try:
            with urllib.request.urlopen(url, timeout=90) as r:
                d = json.load(r)
            if d.get("class") == "error":
                raise RuntimeError(d.get("label"))
            return d
        except Exception as e:  # noqa: BLE001
            print(f"  · error ({e}), reintentant...", file=sys.stderr)
            time.sleep(3 * (intent + 1))
    raise SystemExit(f"No s'ha pogut descarregar {url}")


def registres(d):
    """Converteix un JSON-stat de l'Idescat en una llista de diccionaris."""
    ids = d["id"]
    mides = d["size"]
    cats = [list(d["dimension"][i]["category"]["index"]) for i in ids]
    etiquetes = {i: d["dimension"][i]["category"].get("label", {}) for i in ids}
    valors = d["value"]
    if isinstance(valors, dict):
        valors = {int(k): v for k, v in valors.items()}
    total = 1
    for m in mides:
        total *= m
    for pos in range(total):
        v = valors.get(pos) if isinstance(valors, dict) else valors[pos]
        if v is None:
            continue
        resta, reg = pos, {}
        for k in range(len(ids) - 1, -1, -1):
            idx = resta % mides[k]
            resta //= mides[k]
            codi = cats[k][idx]
            reg[ids[k]] = codi
            reg[ids[k] + "_nom"] = etiquetes[ids[k]].get(codi, codi)
        reg["valor"] = v
        yield reg


def acumula(destinacio, d, geo, font):
    """Guarda {codi: {any: {total, espanyola}}} i els noms."""
    for r in registres(d):
        if r["NATION"] not in ("TOTAL", "ESPA"):
            continue
        codi = r[geo]
        ent = destinacio.setdefault(codi, {"nom": r[geo + "_nom"], "anys": {}})
        any_ = int(r["YEAR"])
        fila = ent["anys"].setdefault(any_, {"font": font})
        fila["total" if r["NATION"] == "TOTAL" else "espanyola"] = int(r["valor"])


def serie(ent):
    out = {}
    for any_, f in sorted(ent["anys"].items()):
        if "total" not in f or "espanyola" not in f or not f["total"]:
            continue
        estr = f["total"] - f["espanyola"]
        out[str(any_)] = {
            "total": f["total"],
            "estrangers": estr,
            "pct": round(100 * estr / f["total"], 2),
            "font": f["font"],
        }
    return out


def nivell(geo):
    """Sèrie 2000-darrer any per a 'cat', 'com' o 'mun'."""
    dades = {}
    clau = {"cat": "CAT", "com": "COM", "mun": "MUN"}[geo]
    print(f"Padró continu ({geo})...")
    if geo == "mun":
        for a in ANYS_PADRO:
            acumula(dades, baixa(f"pmh/680/690/{geo}", SEX="TOTAL", NATION="TOTAL,ESPA", YEAR=a), clau, FONT_PADRO)
    else:
        acumula(dades, baixa(f"pmh/680/690/{geo}", SEX="TOTAL", NATION="TOTAL,ESPA"), clau, FONT_PADRO)
        for ent in dades.values():   # el padró té 2021 i 2022, però fem servir el cens
            for a in list(ent["anys"]):
                if a > ANYS_PADRO[-1]:
                    del ent["anys"][a]
    print(f"Cens anual ({geo})...")
    # Anys disponibles al cens (l'API no dona error amb un any inexistent,
    # així que els llegim de les metadades de la taula)
    anys_cens = [a for a in anys_disponibles(f"censph/478/502/{geo}") if a > ANYS_PADRO[-1]]
    for a in anys_cens:
        acumula(dades, baixa(f"censph/478/502/{geo}", NATION="TOTAL,ESPA", YEAR=a), clau, FONT_CENS)
    return dades, anys_cens


def anys_disponibles(cami):
    url = API + cami + "?lang=ca"
    with urllib.request.urlopen(url, timeout=90) as r:
        d = json.load(r)
    return sorted(int(a) for a in d["dimension"]["YEAR"]["category"]["index"])


def neteja_pais(nom):
    """'Marroc, el' -> 'Marroc'"""
    if ", " in nom and nom.rsplit(", ", 1)[1] in ("el", "la", "els", "les", "l'"):
        return nom.rsplit(", ", 1)[0]
    return nom


def nacionalitats(geo, any_, quantes):
    print(f"Nacionalitats ({geo}, {any_})...")
    d = baixa(f"censph/6000/28801/{geo}", SEX="TOTAL", YEAR=any_)
    per_geo = {}
    clau = {"cat": "CAT", "com": "COM"}[geo]
    for r in registres(d):
        pais = neteja_pais(r["COUNTRY_G_nom"])
        if r["COUNTRY_G"] == "TOTAL" or pais.lower().startswith(("resta", "total", "altres")):
            continue
        per_geo.setdefault(r[clau], []).append({"pais": pais, "persones": int(r["valor"])})
    return {k: sorted(v, key=lambda x: -x["persones"])[:quantes] for k, v in per_geo.items()}


def nacionalitats_serie():
    """Població estrangera de Catalunya per país de nacionalitat, tots els anys del cens."""
    print("Nacionalitats per any (cat)...")
    d = baixa("censph/6000/28801/cat", SEX="TOTAL")
    anys, paisos = set(), {}
    for r in registres(d):
        pais = neteja_pais(r["COUNTRY_G_nom"])
        if r["COUNTRY_G"] == "TOTAL" or pais.lower().startswith(("resta", "total", "altres")):
            continue
        anys.add(r["YEAR"])
        paisos.setdefault(pais, {})[r["YEAR"]] = int(r["valor"])
    anys = sorted(anys)
    llista = [{"pais": p, "serie": [v.get(a) for a in anys]} for p, v in paisos.items()]
    llista.sort(key=lambda x: -(x["serie"][-1] or 0))
    return anys, llista


def nascuts_estranger():
    print("Nascuts a l'estranger (cens)...")
    d = baixa("censph/5990/25049/cat")
    tot, es = {}, {}
    for r in registres(d):
        if r["NATION"] != "TOTAL":
            continue
        a = r["YEAR"]
        if r["PBIRTH"] == "TOTAL":
            tot[a] = int(r["valor"])
        elif r["PBIRTH"] == "ES":
            es[a] = int(r["valor"])
    return {a: {"total": tot[a], "nascuts_estranger": tot[a] - es[a],
                "pct": round(100 * (tot[a] - es[a]) / tot[a], 2)} for a in sorted(tot) if a in es}


# Xifres de naixements que fa servir el TdR (nota de premsa de l'Idescat, dades
# provisionals). Tenen prioritat sobre les de l'API perquè la web quadri amb el treball.
# Si un any el TdR passa a fer servir les dades de l'API, esborra'l d'aquí.
NAIXEMENTS_TDR = {
    "2025": {"mare_estrangera": 18843, "total": 54249,
             "font": "Idescat, Estadística de naixements 2025, dades provisionals (nota de premsa del 16 de juliol de 2026)",
             "url": "https://idescat.cat/novetats/?id=5640"},
}


def naixements():
    print("Naixements per nacionalitat de la mare...")
    d = baixa("naix/6393/6383/cat", SEX="TOTAL")
    out = {}
    for r in registres(d):
        fila = out.setdefault(r["YEAR"], {})
        fila[{"ESPA": "mare_espanyola", "ESTR": "mare_estrangera", "TOTAL": "total"}[r["NATION"]]] = int(r["valor"])
    for f in out.values():
        if f.get("total"):
            f["pct_mare_estrangera"] = round(100 * f["mare_estrangera"] / f["total"], 2)
    for any_, tdr in NAIXEMENTS_TDR.items():
        f = {**tdr, "mare_espanyola": tdr["total"] - tdr["mare_estrangera"],
             "pct_mare_estrangera": round(100 * tdr["mare_estrangera"] / tdr["total"], 2)}
        out[any_] = {k: f[k] for k in ("mare_espanyola", "mare_estrangera", "total", "pct_mare_estrangera", "font", "url")}
    return dict(sorted(out.items()))


def espanya(fins_a):
    """INE, Estadística continua de població: població a 1 de gener, total i espanyola."""
    print("Espanya (INE, ECP)...")
    import datetime
    valors = {}
    for codi in ("ECP4961", "ECP4901"):   # total / nacionalitat espanyola
        url = f"https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/{codi}?nult=400"
        with urllib.request.urlopen(url, timeout=120) as r:
            d = json.load(r)
        for x in d["Data"]:
            dt = datetime.datetime(1970, 1, 1) + datetime.timedelta(milliseconds=x["Fecha"]) + datetime.timedelta(hours=3)
            if dt.month == 1 and dt.day == 1 and dt.year <= fins_a:
                valors.setdefault(dt.year, {})[codi] = int(x["Valor"])
    out = {}
    for a, v in sorted(valors.items()):
        if "ECP4961" in v and "ECP4901" in v:
            estr = v["ECP4961"] - v["ECP4901"]
            out[str(a)] = {"total": v["ECP4961"], "estrangers": estr, "pct": round(100 * estr / v["ECP4961"], 2)}
    return out


def desa(nom, obj, compacte=False):
    with open(os.path.join(DATA, nom), "w", encoding="utf-8") as f:
        if compacte:   # una línia per element de la llista final, perquè el fitxer pesi menys
            clau = list(obj)[-1]
            llista = obj.pop(clau)
            cap = json.dumps(obj, ensure_ascii=False, indent=1)[:-2]
            files = ",\n".join("  " + json.dumps(m, ensure_ascii=False, separators=(",", ":")) for m in llista)
            f.write(cap + f',\n "{clau}": [\n' + files + "\n ]\n}\n")
        else:
            json.dump(obj, f, ensure_ascii=False, indent=1)
    print(f"  → data/{nom}")


def main():
    os.makedirs(DATA, exist_ok=True)

    cat, anys_cens = nivell("cat")
    com, _ = nivell("com")
    mun, _ = nivell("mun")
    darrer = anys_cens[-1]

    metadades = {
        "descripcio": "Població total i població de nacionalitat estrangera a 1 de gener.",
        "definicio": "Població estrangera = població total menys població de nacionalitat espanyola.",
        "fonts": {
            f"{ANYS_PADRO[0]}-{ANYS_PADRO[-1]}": FONT_PADRO,
            f"{anys_cens[0]}-{darrer}": FONT_CENS,
        },
        "avis_serie": (f"El {anys_cens[0]} canvia la font (del padró continu al cens anual). "
                       "Les xifres d'aquell any no són exactament comparables amb les de l'any anterior."),
        "url": "https://www.idescat.cat/dades/taules/",
        "descarregat": DATA_DESCARREGA,
        "darrer_any": darrer,
    }

    # ---------- Catalunya ----------
    nac_cat = nacionalitats("cat", darrer, 10)
    c = next(iter(cat.values()))
    desa("catalunya-serie.json", {
        **metadades,
        "serie": serie(c),
        "nacionalitats": {"any": darrer, "font": "Idescat, a partir del Cens de població anual de l'INE",
                          "llista": next(iter(nac_cat.values()), [])},
        "nascuts_estranger": {"font": "Idescat, a partir del Cens de població anual de l'INE",
                              "serie": nascuts_estranger()},
        "naixements": {"font": "Idescat, Estadística de naixements",
                       "nota": "Nascuts vius de mares residents a Catalunya, segons la nacionalitat de la mare.",
                       "serie": naixements()},
        "espanya": {"font": "INE, Estadística continua de població (població a 1 de gener)",
                    "url": "https://www.ine.es/dynt3/inebase/es/index.htm?padre=10358",
                    "nota": ("Font diferent de la de Catalunya (Idescat). Serveix per comparar tendències; "
                             "les xifres poden no coincidir exactament amb les de l'Idescat."),
                    "serie": espanya(darrer)},
    })

    # ---------- Comarques ----------
    nac_com = nacionalitats("com", darrer, 5)
    comarques = []
    for codi, ent in sorted(com.items(), key=lambda kv: kv[1]["nom"]):
        if codi in ("TOTAL", "CAT"):
            continue
        comarques.append({
            "codi": codi,
            "nom": ent["nom"],
            "serie": serie(ent),
            "nacionalitats": nac_com.get(codi, []),
        })
    anys_nac, llista_nac = nacionalitats_serie()
    desa("nacionalitats.json", {
        "descripcio": "Població de Catalunya per país de nacionalitat (països amb dades pròpies a la taula).",
        "font": "Idescat, a partir del Cens de població anual de l'INE",
        "url": "https://www.idescat.cat/dades/taules/",
        "nota": ("Només hi surten els països que l'Idescat publica per separat; la resta s'agrupa en "
                 "'altres' i aquí no s'inclou. Les dades per nacionalitat comencen el 2021."),
        "descarregat": DATA_DESCARREGA,
        "anys": [int(a) for a in anys_nac],
        "paisos": llista_nac,
    }, compacte=True)

    desa("comarques.json", {
        **metadades,
        "nota_territori": ("El Moianès existeix des del 2015 i el Lluçanès des del 2023 (dades des del 2024). "
                           "Abans no hi ha dades pròpies, i les comarques de les quals es van separar "
                           "(Bages, Osona, Vallès Oriental, Berguedà) van canviar de límits aquells anys."),
        "nacionalitats_any": darrer,
        "comarques": comarques,
    })

    # ---------- Municipis ----------
    municipis = []
    for codi, ent in sorted(mun.items(), key=lambda kv: kv[1]["nom"]):
        s = serie(ent)
        if not s or codi in ("TOTAL", "CAT"):
            continue
        anys = sorted(s)
        municipis.append({
            "codi": codi,
            "nom": ent["nom"],
            # forma compacta: [any, població total, població estrangera]
            "serie": [[int(a), s[a]["total"], s[a]["estrangers"]] for a in anys],
        })
    desa("municipis.json", {
        **metadades,
        "format_serie": "[any, població total, població estrangera]",
        "municipis": municipis,
    }, compacte=True)


if __name__ == "__main__":
    main()

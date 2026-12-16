# L'impacte de la immigració a Catalunya — web del treball de recerca

Web estàtica (HTML, CSS i JavaScript, sense servidor ni base de dades) que acompanya el treball de recerca *L'impacte de la immigració a Catalunya: dades, percepció i discurs polític*. Està pensada per obrir-se des del mòbil amb un codi QR i es publica gratis amb GitHub Pages.

- **Com publicar-la pas a pas:** [PUBLICAR.md](PUBLICAR.md)
- **Què falta per completar:** [PENDENTS.md](PENDENTS.md)

---

## 1. Què hi ha a cada carpeta

```
/                      una pàgina HTML per secció (index.html és la portada)
├── css/estil.css      tot el disseny (colors, lletres, mides)
├── js/                el codi de cada pàgina (comu.js = menú i peu, compartit)
├── data/              TOTES les dades i textos editables, en fitxers JSON
├── img/reportatge/    fotos del reportatge
├── img/entrevistes/   fotos de les persones entrevistades (de moment, buida)
├── geo/               límits de comarques i municipis per al mapa (ICGC)
├── vendor/            biblioteques externes (D3 i TopoJSON), copiades aquí
├── tipografies/       lletres Inter i Source Serif 4
└── eines/             scripts de Python (dades, mapa, servidor local i QR)
```

| Secció | Pàgina | Dades que fa servir |
|---|---|---|
| Inici | `index.html` | `data/inici.json`, `data/catalunya-serie.json` |
| Mapa | `mapa.html` | `data/comarques.json`, `data/municipis.json`, `geo/` |
| Línia del temps | `linia-temps.html` | `data/catalunya-serie.json`, `data/esdeveniments.json` |
| Catalunya en xifres | `xifres.html` | `data/catalunya-serie.json`, `data/nacionalitats.json`, `data/comarques.json` |
| Comparador | `comparador.html` | `data/catalunya-serie.json`, `data/comarques.json`, `data/nacionalitats.json` |
| Mites i dades | `mites.html` | `data/mites.json` |
| Reportatge fotogràfic | `reportatge.html` | `data/reportatge.json`, `img/reportatge/` |
| Entrevistes | `entrevistes.html` | `data/entrevistes.json` |
| Documental | `documental.html` | `data/documental.json` |
| Fonts | `fonts.html` | `data/fonts.json` |

---

## 2. Provar la web a l'ordinador

Si obres `index.html` amb doble clic, **les dades no es carreguen**: el navegador no deixa llegir fitxers JSON des del disc. Cal un petit servidor local, que ja ve fet:

1. Obre el Terminal (Mac) o el Símbol del sistema (Windows) dins la carpeta de la web.
2. Escriu:
   ```bash
   python3 eines/servidor.py
   ```
3. Obre <http://localhost:8000> al navegador. Per aturar-lo, prem `Ctrl + C`.

El servidor no guarda res en memòria cau: si canvies un fitxer, només cal recarregar la pàgina.

**Per veure-la com al mòbil:** al Chrome, clic dret → *Inspecciona* → icona del mòbil (dalt a l'esquerra) i tria una amplada de 375 px.

---

## 3. Com editar els fitxers JSON

Tot el contingut que pot canviar és a `data/`. Els fitxers es poden obrir amb qualsevol editor de text (recomanat: [Visual Studio Code](https://code.visualstudio.com/), que avisa dels errors). Molts porten al principi un camp `_instruccions` que explica cada camp.

Regles bàsiques perquè no es trenqui res:

- Els textos van entre cometes dobles: `"text"`. Si dins del text necessites cometes, fes servir « » o escapa-les així: `\"`.
- Entre elements d'una llista o camps d'un objecte hi va una **coma**, però **no** després de l'últim.
- Els números van sense cometes i amb punt decimal: `18.7`, no `"18,7"`.
- `true` i `false` van sense cometes.
- Si una dada no la tens, escriu `"PENDENT"`: la web la marca en groc.

Si després d'un canvi una pàgina mostra un avís vermell de «No s'han pogut carregar les dades», el JSON té un error de format. Pots enganxar-lo a <https://jsonlint.com> per veure a quina línia és.

---

## 4. Canviar o actualitzar les dades

### 4.1. Dades de població (Idescat i INE)

Les xifres de població (`catalunya-serie.json`, `comarques.json`, `municipis.json`, `nacionalitats.json`) **no s'han d'escriure a mà**: es descarreguen de les API oficials de l'Idescat i de l'INE amb un script.

```bash
python3 eines/descarrega_dades.py
```

No cal instal·lar res. L'script:

- descarrega el padró continu (2000–2020) i el cens de població anual (2021 en endavant);
- calcula els percentatges;
- reescriu els fitxers de `data/` amb la font i l'any de cada xifra.

Quan l'Idescat publiqui les dades d'un any nou (normalment cap a febrer), torna'l a executar. El mapa, els gràfics i el comparador agafen sols l'últim any disponible, però **els textos escrits a mà no canvien sols**: revisa els títols i les frases de `xifres.html`, `index.html` i `data/mites.json` que esmenten xifres concretes.

> **Atenció:** si tornes a descarregar les dades, comprova que les xifres continuïn quadrant amb les del treball. L'Idescat pot revisar xifres d'anys anteriors.

### 4.2. Textos i esdeveniments

- **Portada:** `data/inici.json` (títol, subtítol, frase, autor, tutor, centre).
- **Línia del temps:** `data/esdeveniments.json`. Per afegir un fet, copia un bloc `{ ... }` sencer i canvia'n els camps. La `categoria` ha de ser `llei`, `economia`, `societat`, `politica` o `dades`.
- **Mites i dades:** `data/mites.json`. Cada dada ha de portar `xifra`, `text`, `font`, `any` i `url`. El `veredicte` ha de ser `no-coincideix`, `parcial`, `context` o `no-comprovat`.
- **Fonts:** `data/fonts.json`. Text en format APA 7; el que vagi entre `*asteriscs*` surt en cursiva.

Cada vegada que afegeixis una dada, afegeix-ne també la font a `data/fonts.json`.

---

## 5. Canviar les fotos del reportatge

1. **Prepara la foto:** JPG, màxim 1.600 px pel costat llarg i uns 300 kB. Al Mac ho pots fer amb *Previsualització → Eines → Ajusta la mida*; a Windows, amb <https://squoosh.app>.
2. **Posa-li un nom sense espais, accents ni majúscules**, per exemple `mercat-santa-caterina.jpg`. GitHub Pages distingeix entre majúscules i minúscules.
3. **Copia-la** a `img/reportatge/`.
4. **Afegeix-la a `data/reportatge.json`:** copia un bloc de foto sencer i canvia'n els camps (`fitxer`, `alt`, `titol`, `peu`, `lloc`, `data`, `credit`, `font`…). L'ordre de la llista és l'ordre a la web.
5. **Per treure una foto**, esborra'n el bloc del JSON i el fitxer de la carpeta.

Sobre els drets i el permís:

- **Fotos de premsa** (`"origen": "premsa"`): sempre amb el `credit` (fotògraf i mitjà) i la `font` (article i enllaç). Tenen drets d'autor; si un mitjà o una persona et demana que en treguis una, treu-la.
- **Fotos teves** (`"origen": "propia"`): si s'hi reconeix algú, posa `"persones_identificables": true`. Fins que no tinguis el seu permís (o el dels pares, si és menor) i posis `"consentiment": true`, la web la mostra difuminada.
- **Imatges dures** (ferits, violència): posa `"sensible": true` i la web la tapa fins que es prem «Mostra la imatge».

---

## 6. Afegir les entrevistes

Tot es fa a `data/entrevistes.json`. Hi ha una fitxa per a cada persona entrevistada.

1. Omple els camps: `rol`, `lloc`, `durada`, `presentacio`, `punts_clau`, `cites`, `preguntes`…
2. **Cites:** copia-les exactament de la transcripció. Si resumeixes una resposta, no la posis entre cometes.
3. **Foto** (opcional): a `img/entrevistes/`, i el nom del fitxer al camp `foto`.
4. **Vídeo o àudio** (opcional): enllaç de YouTube al camp `video`, o un MP3 al camp `audio`.
5. **Transcripció completa** (opcional): desa-la en PDF en una carpeta `docs/` i escriu-ne la ruta al camp `transcripcio` (per exemple, `docs/transcripcio-orriols.pdf`).
6. Quan la persona t'hagi donat **permís per publicar-ho**, posa `"permis_publicacio": true`, i quan la fitxa estigui completa, `"publicar": true`. Fins que no hi hagi tots dos, la web només mostra «Pròximament».

---

## 7. Afegir el documental

**On penjar el vídeo: a YouTube, com a «No llistat».**

GitHub no accepta fitxers de més de 100 MB i ja avisa a partir de 50 MB. Un documental de 10 minuts en HD sol fer 200–500 MB, per tant no hi cap. YouTube és gratuït, s'adapta a la connexió del mòbil i, amb l'opció «No llistat», el vídeo no surt a les cerques: només el veu qui té l'enllaç.

1. A YouTube Studio: *Crea → Penja vídeos*. A *Visibilitat*, tria **No llistat**.
2. Si hi ha música, fes servir música lliure (per exemple, la *Biblioteca d'àudio* de YouTube Studio). Les cançons amb drets poden fer que YouTube silenciï o bloquegi el vídeo.
3. Copia l'enllaç (`https://www.youtube.com/watch?v=...` o `https://youtu.be/...`).
4. A `data/documental.json`:
   - enganxa l'enllaç al camp `video`;
   - omple `titol`, `durada`, `any`, `descripcio`, `capitols` i `credits`;
   - quan tinguis el permís de totes les persones que s'hi reconeixen, posa `"permis_de_totes": true`;
   - posa `"publicar": true`.
5. Comprova a la web publicada que el vídeo es veu i que els capítols hi salten bé.

Només si el vídeo és molt curt i fa **menys de 50 MB**, el pots posar en una carpeta `video/` i escriure `video/documental.mp4` al camp `video`.

---

## 8. Publicar la web

Segueix la guia pas a pas: **[PUBLICAR.md](PUBLICAR.md)**. Resum:

1. Crea un compte a GitHub i un repositori públic.
2. Puja-hi tots els fitxers d'aquesta carpeta.
3. *Settings → Pages*: branca `main`, carpeta `/ (root)`.
4. En un parell de minuts la web és a `https://el-teu-usuari.github.io/nom-del-repositori/`.

Per canviar alguna cosa després, puja el fitxer modificat i la web s'actualitza en 1–2 minuts.

---

## 9. Generar el codi QR

L'script `eines/genera_qr.py` crea un PNG d'alta resolució amb el QR i l'adreça escrita a sota.

1. Instal·la la biblioteca (només el primer cop):
   ```bash
   python3 -m pip install "qrcode[pil]"
   ```
2. Genera el QR amb l'adreça real de la teva web:
   ```bash
   python3 eines/genera_qr.py https://el-teu-usuari.github.io/nom-del-repositori/
   ```
3. Es crea `qr-web.png` (uns 1.000 px, a 300 ppp). Opcions:
   - `--sortida portada-qr.png` per canviar-ne el nom;
   - `--sense-text` per treure l'adreça de sota;
   - `--text "Escaneja'm"` per posar-hi un altre text.

Consells:

- **No el generis fins que la web estigui publicada.**
- **Escaneja'l amb dos mòbils diferents** abans d'imprimir-lo.
- **Al treball imprès**, posa'l com a mínim a 3 × 3 cm.
- **Si canvies el nom del repositori**, l'adreça canvia i cal tornar a generar el QR.

---

## 10. Altres eines

| Script | Per a què serveix |
|---|---|
| `eines/servidor.py` | Servidor local per provar la web (apartat 2). |
| `eines/descarrega_dades.py` | Descarrega les dades de l'Idescat i l'INE (apartat 4.1). |
| `eines/prepara_geo.py` | Torna a generar els límits del mapa a partir de l'ICGC. Només cal si l'ICGC canvia els límits; necessita `pip install topojson shapely`. |
| `eines/genera_qr.py` | Genera el codi QR (apartat 9). |

## Crèdits tècnics

- Gràfics i mapa: [D3.js](https://d3js.org) i [TopoJSON](https://github.com/topojson/topojson-client), de Mike Bostock (llicència ISC).
- Límits administratius: Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0).
- Tipografies: Inter i Source Serif 4 (SIL Open Font License).

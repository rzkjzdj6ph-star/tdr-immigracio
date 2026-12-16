# Com publicar la web a GitHub Pages, pas a pas

GitHub Pages és un servei gratuït de GitHub que publica webs estàtiques com aquesta. No cal saber programar ni fer servir la línia d'ordres: tot es pot fer des del navegador.

> **Abans de començar:** una web de GitHub Pages és **pública**. Qualsevol persona amb l'enllaç (o que la trobi en un cercador) la pot veure, i el codi del repositori també és públic. Revisa-ho abans de publicar:
>
> - que no hi hagi dades personals que no vulguis compartir (noms, telèfons, adreces);
> - que tinguis permís de les persones que surten a les fotos i als vídeos;
> - que totes les fotos de premsa portin el crèdit i l'enllaç a l'original.

Temps aproximat: 15–20 minuts.

---

## Pas 1. Crea un compte a GitHub

1. Ves a <https://github.com/signup>.
2. Escriu un correu, una contrasenya i un **nom d'usuari**. El nom d'usuari formarà part de l'adreça de la web (`https://NOM-USUARI.github.io/...`), per tant tria'n un de curt i en minúscules.
3. Confirma el correu amb el codi que t'envien.

Si ja tens compte, salta aquest pas.

## Pas 2. Crea el repositori

Un repositori és la carpeta on viurà la web a GitHub.

1. A dalt a la dreta, clica **+ → New repository**.
2. **Repository name:** un nom curt, sense espais ni accents. Per exemple: `tdr-immigracio`. Aquest nom també surt a l'adreça.
3. Marca **Public**. Amb un compte gratuït, GitHub Pages només funciona amb repositoris públics.
4. **No** marquis «Add a README file» (ja en tens un).
5. Clica **Create repository**.

## Pas 3. Puja els fitxers

1. A la pàgina del repositori buit, clica l'enllaç **uploading an existing file** (és a la frase «Get started by creating a new file or uploading an existing file», sota el requadre de «Quick setup»). Si no et surt, per exemple perquè el repositori ja té un README, clica el botó **Add file → Upload files**, a dalt a la dreta de la llista de fitxers.
2. Obre la carpeta de la web a l'ordinador i **arrossega a la finestra del navegador tot el que hi ha a dins**: les carpetes (`css`, `data`, `img`, `js`, `geo`, `vendor`, `tipografies`, `eines`, `video`, `audio`) i els fitxers (`index.html`, la resta de `.html`, `README.md`, `PUBLICAR.md`, `PENDENTS.md`, `.nojekyll`).
   - Arrossega el **contingut** de la carpeta, no la carpeta sencera: `index.html` ha de quedar a l'arrel del repositori, no dins d'una subcarpeta.
   - El fitxer `.nojekyll` comença amb un punt i potser no el veus. Al Mac, prem `Cmd + Maj + .` al Finder per mostrar els fitxers ocults. Si no el puges, la web funciona igualment.
   - No cal pujar la carpeta `.claude` si hi és.
3. Espera que acabin de carregar tots els fitxers (surt la llista a sota).
4. A baix, a **Commit changes**, escriu un missatge com «Primera versió de la web» i clica **Commit changes**.

> Si el navegador no et deixa arrossegar carpetes, fes servir **GitHub Desktop** (<https://desktop.github.com>):
>
> 1. *File → Clone repository* i tria el repositori.
> 2. Copia els fitxers de la web dins la carpeta que s'ha creat a l'ordinador.
> 3. A GitHub Desktop, escriu un missatge a baix a l'esquerra, clica **Commit to main** i després **Push origin**.

## Pas 4. Activa GitHub Pages

1. Al repositori, clica **Settings** (la pestanya de dalt amb una roda dentada).
2. Al menú de l'esquerra, clica **Pages**.
3. A **Build and deployment → Source**, tria **Deploy from a branch**.
4. A **Branch**, tria **main** i la carpeta **/ (root)**. Clica **Save**.
5. Espera 1–3 minuts i recarrega la pàgina. A dalt sortirà: «Your site is live at `https://NOM-USUARI.github.io/tdr-immigracio/`».

## Pas 5. Comprova que tot funciona

Obre l'adreça al mòbil i a l'ordinador i revisa:

- [ ] La portada es veu amb el títol i les xifres.
- [ ] El mapa es carrega i es pot tocar cada comarca.
- [ ] La línia del temps, les xifres i el comparador mostren els gràfics.
- [ ] Les fotos del reportatge es veuen totes. Si en falta alguna, revisa que el nom del fitxer coincideixi **exactament** amb el del JSON, majúscules incloses.
- [ ] El menú s'obre i porta a totes les seccions.

Si una pàgina diu que no ha pogut llegir un fitxer de dades, mira que el fitxer existeixi al repositori amb el mateix nom i dins la carpeta `data/`.

## Pas 6. Genera el QR

Ara que ja tens l'adreça definitiva, genera el QR (apartat 9 del [README](README.md)):

```bash
python3 eines/genera_qr.py https://NOM-USUARI.github.io/tdr-immigracio/
```

Escaneja'l amb el mòbil per comprovar que porta a la web abans de posar-lo al treball.

---

## Fer canvis més endavant

- **Canviar un fitxer:** al repositori, obre el fitxer, clica la icona del llapis ✏️, fes el canvi i clica **Commit changes**. Va bé per a petits canvis en els JSON.
- **Pujar fitxers nous o modificats** (per exemple, una foto): **Add file → Upload files** dins la carpeta corresponent. Si el fitxer ja existeix amb el mateix nom, el substitueix.
- **Esborrar un fitxer:** obre'l i, al menú **⋯**, tria **Delete file**.

Cada canvi tarda 1–2 minuts a sortir a la web. Si no el veus, recarrega forçant: `Cmd + Maj + R` (Mac) o `Ctrl + F5` (Windows). Al mòbil, tanca la pestanya i torna-la a obrir.

Pots seguir l'estat de cada publicació a la pestanya **Actions** del repositori: un cercle groc vol dir que s'està publicant, i una marca verda, que ja està.

## Límits que cal tenir en compte

- Cap fitxer pot passar de **100 MB**, i GitHub avisa a partir de 50 MB. Els tres fitxers grans hi caben: el vídeo de l'entrevista (46 MB), el documental (31 MB) i l'àudio (23 MB).
- El repositori sencer no hauria de passar d'**1 GB**, i la web publicada tampoc. Ara mateix fa uns 100 MB, gairebé tot dels vídeos i de l'àudio.
- Si canvies el **nom del repositori** o el **nom d'usuari**, l'adreça de la web canvia i el QR antic deixa de funcionar.

## Treure la web

Si un dia la vols despublicar: **Settings → Pages → Unpublish site**, o esborra el repositori a **Settings → General → Delete this repository** (a baix de tot).

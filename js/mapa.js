/* ==========================================================
   mapa.js — mapa de comarques i municipis amb D3.
   Dades: data/comarques.json, data/municipis.json, data/catalunya-serie.json
   Geometria: geo/comarques.topojson, geo/municipis.topojson (ICGC)
   ========================================================== */

(function () {
  const AMPLE = 600, ALT = 580;
  const LLINDARS = [5, 10, 15, 20, 25];               // trams de la llegenda (%)
  const ETIQUETES = ["< 5%", "5–10", "10–15", "15–20", "20–25", "≥ 25%"];
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const estil = getComputedStyle(document.documentElement);
  const COLORS = [1, 2, 3, 4, 5, 6].map(i => estil.getPropertyValue(`--escala-${i}`).trim());
  const esEscriptori = () => matchMedia("(min-width: 960px)").matches;

  const estat = { nivell: "comarques", any: null, seleccio: null };
  const d = { cat: null, com: null, mun: null, geoCom: null, geoMun: null, meshCom: null };

  const svg = d3.select("#mapa");
  const capes = svg.select(".mapa-capes");
  const gCom = capes.append("g").attr("class", "comarques");
  const gMun = capes.append("g").attr("class", "municipis").attr("display", "none");
  const limits = capes.append("path").attr("class", "limits-comarcals").attr("display", "none");
  const vora = capes.append("path").attr("class", "vora-seleccio");
  const tooltip = document.querySelector(".mapa-tooltip");
  const panell = document.getElementById("panell");
  const contingutPanell = panell.querySelector(".panell__contingut");
  const inputAny = document.getElementById("any");
  const sortidaAny = document.getElementById("any-valor");

  let projeccio, camí;
  let kActual = 1;

  /* ---------- Utilitats ---------- */

  const normalitza = t => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[·.]/g, "").toLowerCase();

  function colorPer(pct) {
    if (pct === null || pct === undefined) return "url(#sense-dades)";
    let i = 0;
    while (i < LLINDARS.length && pct >= LLINDARS[i]) i++;
    return COLORS[i];
  }

  /** Dada d'un territori per a un any: {total, estrangers, pct, font} o null */
  function dadaDe(tipus, codi, any) {
    const ent = (tipus === "comarca" ? d.com : d.mun)?.get(codi);
    return ent ? ent.serie[any] || null : null;
  }

  /** D3 vol els anells exteriors en sentit horari. Si un polígon surt "al revés"
      (ocupa més de mitja esfera), en girem els anells. */
  function corregeixGir(fc) {
    const arregla = anells => {
      if (d3.geoArea({ type: "Polygon", coordinates: anells }) > 2 * Math.PI) anells.forEach(r => r.reverse());
    };
    fc.features.forEach(f => {
      const g = f.geometry;
      if (g.type === "Polygon") arregla(g.coordinates);
      if (g.type === "MultiPolygon") g.coordinates.forEach(arregla);
    });
    return fc;
  }

  /* ---------- Càrrega ---------- */

  async function inicia() {
    const [cat, com, topoCom] = await Promise.all([
      carregaJSON("data/catalunya-serie.json"),
      carregaJSON("data/comarques.json"),
      carregaJSON("geo/comarques.topojson")
    ]);
    if (!cat || !com || !topoCom) return;

    d.cat = cat;
    d.metadades = com;
    d.com = new Map(com.comarques.map(c => [c.codi, c]));
    d.geoCom = corregeixGir(topojson.feature(topoCom, topoCom.objects.comarques));
    d.meshCom = topojson.mesh(topoCom, topoCom.objects.comarques, (a, b) => a !== b);

    const anys = Object.keys(cat.serie).map(Number).sort((a, b) => a - b);
    inputAny.min = anys[0];
    inputAny.max = anys[anys.length - 1];
    estat.any = anys[anys.length - 1];
    inputAny.value = estat.any;
    sortidaAny.textContent = estat.any;

    projeccio = d3.geoConicConformal().parallels([40.6, 42.6]).rotate([-1.7, 0])
      .fitExtent([[10, 10], [AMPLE - 10, ALT - 10]], d.geoCom);
    camí = d3.geoPath(projeccio);

    gCom.selectAll("path")
      .data(d.geoCom.features)
      .join("path")
      .attr("class", "territori")
      .attr("d", camí)
      .attr("tabindex", 0)
      .attr("role", "button")
      .attr("aria-label", f => f.properties.NOMCOMAR)
      .on("click", (e, f) => selecciona("comarca", f.properties.CODICOMAR))
      .on("keydown", (e, f) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selecciona("comarca", f.properties.CODICOMAR); } })
      .on("pointermove", mostraTooltip)
      .on("pointerleave", amagaTooltip);

    limits.attr("d", camí(d.meshCom));

    muntaZoom();
    muntaControls();
    muntaNotes();
    pinta();
    pintaPanell();
  }

  async function carregaMunicipis() {
    if (d.mun) return true;
    const [mun, topoMun] = await Promise.all([
      carregaJSON("data/municipis.json"),
      carregaJSON("geo/municipis.topojson")
    ]);
    if (!mun || !topoMun) return false;

    d.mun = new Map(mun.municipis.map(m => {
      const serie = {};
      m.serie.forEach(([any, total, estr]) => {
        serie[any] = { total, estrangers: estr, pct: total ? (100 * estr) / total : null };
      });
      return [m.codi, { ...m, serie }];
    }));
    d.fontPerAny = d.cat.serie;
    d.geoMun = corregeixGir(topojson.feature(topoMun, topoMun.objects.municipis));

    gMun.selectAll("path")
      .data(d.geoMun.features)
      .join("path")
      .attr("class", "territori")
      .attr("d", camí)
      .attr("aria-label", f => f.properties.NOMMUNI)
      .on("click", (e, f) => selecciona("municipi", f.properties.CODIMUNI))
      .on("pointermove", mostraTooltip)
      .on("pointerleave", amagaTooltip);
    return true;
  }

  /* ---------- Pintar el mapa ---------- */

  function pinta() {
    gCom.selectAll("path").attr("fill", f => colorPer(dadaDe("comarca", f.properties.CODICOMAR, estat.any)?.pct));
    if (d.mun) {
      gMun.selectAll("path").attr("fill", f => colorPer(dadaDe("municipi", f.properties.CODIMUNI, estat.any)?.pct));
    }
    pintaLlegenda();
    pintaVora();
  }

  function pintaVora() {
    const s = estat.seleccio;
    if (!s) { vora.attr("d", null); return; }
    const feat = trobaFeature(s.tipus, s.codi);
    vora.attr("d", feat ? camí(feat) : null);
  }

  function trobaFeature(tipus, codi) {
    if (tipus === "comarca") return d.geoCom.features.find(f => f.properties.CODICOMAR === codi);
    return d.geoMun?.features.find(f => f.properties.CODIMUNI === codi);
  }

  function pintaLlegenda() {
    const cat = d.cat.serie[estat.any];
    const posicio = cat ? Math.min(99, (Math.min(cat.pct, 30) / 30) * 100) : null;
    document.getElementById("llegenda").innerHTML = `
      <p class="llegenda__titol">% de població amb nacionalitat estrangera, ${estat.any}</p>
      <div class="llegenda__escala">${COLORS.map(c => `<span style="background:${c}"></span>`).join("")}</div>
      <div class="llegenda__etiquetes">${ETIQUETES.map(t => `<span>${t}</span>`).join("")}</div>
      <p class="llegenda__sense"><i></i>Sense dades aquell any (comarca o municipi encara no creat)</p>
      ${cat ? `<p class="llegenda__sense" style="margin-top:0.2rem">Mitjana de Catalunya: <strong style="color:var(--tinta)">${fmtPct(cat.pct)}</strong></p>` : ""}`;
    document.getElementById("mapa-font").innerHTML =
      `<strong>Font:</strong> ${esc(fontsText())}. Límits administratius: ICGC (2026).`;
  }

  function fontsText() {
    return Object.entries(d.metadades.fonts).map(([anys, font]) => `${font} (${anys.replace("-", "–")})`).join("; ");
  }

  /* ---------- Tooltip (només ratolí) ---------- */

  function mostraTooltip(e, f) {
    if (e.pointerType !== "mouse") return;
    const esCom = "NOMCOMAR" in f.properties && !("NOMMUNI" in f.properties);
    const nom = esCom ? f.properties.NOMCOMAR : f.properties.NOMMUNI;
    const dada = dadaDe(esCom ? "comarca" : "municipi", esCom ? f.properties.CODICOMAR : f.properties.CODIMUNI, estat.any);
    const marc = svg.node().parentNode.getBoundingClientRect();
    tooltip.innerHTML = `<strong>${esc(nom)}</strong>${dada ? fmtPct(dada.pct) + " estrangers" : "Sense dades"}`;
    tooltip.style.left = `${e.clientX - marc.left}px`;
    tooltip.style.top = `${e.clientY - marc.top}px`;
    tooltip.hidden = false;
  }
  function amagaTooltip() { tooltip.hidden = true; }

  /* ---------- Zoom ---------- */

  let zoom;
  function muntaZoom() {
    zoom = d3.zoom()
      .scaleExtent([1, 14])
      .translateExtent([[0, 0], [AMPLE, ALT]])
      .filter(e => {
        if (e.type === "wheel") return e.ctrlKey || e.metaKey;           // pessic del trackpad o Ctrl + roda
        if (e.type === "touchstart") return e.touches.length > 1 || kActual > 1.01;
        return !e.button;
      })
      .on("zoom", e => {
        kActual = e.transform.k;
        capes.attr("transform", e.transform);
        svg.style("touch-action", kActual > 1.01 ? "none" : "pan-y");
      });
    svg.call(zoom).on("dblclick.zoom", null);
    svg.style("touch-action", "pan-y");

    document.querySelector(".mapa-zoom").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      const t = svg.transition().duration(reduit ? 0 : 350);
      if (b.dataset.zoom === "in") zoom.scaleBy(t, 1.8);
      if (b.dataset.zoom === "out") zoom.scaleBy(t, 1 / 1.8);
      if (b.dataset.zoom === "reset") zoom.transform(t, d3.zoomIdentity);
    });
  }

  function apropaA(feature) {
    if (!feature) return;
    const [[x0, y0], [x1, y1]] = camí.bounds(feature);
    const k = Math.min(10, 0.8 / Math.max((x1 - x0) / AMPLE, (y1 - y0) / ALT));
    const transformacio = d3.zoomIdentity
      .translate(AMPLE / 2, ALT / 2)
      .scale(Math.max(1, k))
      .translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    svg.transition().duration(reduit ? 0 : 700).call(zoom.transform, transformacio);
  }

  /* ---------- Controls ---------- */

  function muntaControls() {
    inputAny.addEventListener("input", () => canviaAny(+inputAny.value));
    document.querySelectorAll(".selector-any__pas").forEach(b =>
      b.addEventListener("click", () => {
        const nou = Math.min(+inputAny.max, Math.max(+inputAny.min, estat.any + +b.dataset.pas));
        inputAny.value = nou;
        canviaAny(nou);
      }));

    document.querySelectorAll(".commutador button").forEach(b =>
      b.addEventListener("click", () => canviaNivell(b.dataset.nivell)));

    panell.querySelector(".panell__tanca").addEventListener("click", () => {
      estat.seleccio = null;
      pintaVora();
      pintaPanell();
    });

    muntaCercador();
  }

  function canviaAny(any) {
    estat.any = any;
    sortidaAny.textContent = any;
    pinta();
    pintaPanell();
  }

  async function canviaNivell(nivell) {
    if (nivell === estat.nivell) return;
    if (nivell === "municipis") {
      document.querySelector('[data-nivell="municipis"]').textContent = "Carregant…";
      const ok = await carregaMunicipis();
      document.querySelector('[data-nivell="municipis"]').textContent = "Municipis";
      if (!ok) return;
    }
    estat.nivell = nivell;
    document.querySelectorAll(".commutador button").forEach(b =>
      b.setAttribute("aria-checked", String(b.dataset.nivell === nivell)));
    gCom.attr("display", nivell === "comarques" ? null : "none");
    gMun.attr("display", nivell === "municipis" ? null : "none");
    limits.attr("display", nivell === "municipis" ? null : "none");
    if (estat.seleccio && (estat.seleccio.tipus === "comarca") !== (nivell === "comarques")) {
      estat.seleccio = null;
      pintaPanell();
    }
    pinta();
  }

  /* ---------- Selecció i panell ---------- */

  function selecciona(tipus, codi, apropa = false) {
    estat.seleccio = { tipus, codi };
    pintaVora();
    pintaPanell();
    if (apropa) apropaA(trobaFeature(tipus, codi));
  }

  function pintaPanell() {
    const s = estat.seleccio;
    if (!s) {
      panell.classList.remove("obert");
      contingutPanell.innerHTML = panellCatalunya();
      dibuixaMinigrafic(contingutPanell.querySelector(".minigrafic"), d.cat.serie, d.cat.serie);
      return;
    }
    const ent = s.tipus === "comarca" ? d.com.get(s.codi) : d.mun.get(s.codi);
    const feat = trobaFeature(s.tipus, s.codi);
    const nom = ent?.nom || (s.tipus === "comarca" ? feat?.properties.NOMCOMAR : feat?.properties.NOMMUNI) || "";
    const dada = ent?.serie[estat.any] || null;
    const font = dada?.font || d.cat.serie[estat.any]?.font;
    const comarca = s.tipus === "municipi" ? d.geoCom.features.find(f => f.properties.CODICOMAR === feat?.properties.CODICOMAR)?.properties.NOMCOMAR : null;

    let html = `
      <p class="panell__tipus">${s.tipus === "comarca" ? "Comarca" : "Municipi" + (comarca ? " · " + esc(comarca) : "")}</p>
      <h2 class="panell__nom">${esc(nom)}</h2>`;

    if (dada) {
      html += `
        <div class="panell__xifra">${fmtPct(dada.pct)}</div>
        <p class="panell__sub">de la població té nacionalitat estrangera (1 de gener de ${estat.any})</p>
        <dl class="panell__dades">
          <div><dt>Població total</dt><dd>${fmtNum(dada.total)}</dd></div>
          <div><dt>Població estrangera</dt><dd>${fmtNum(dada.estrangers)}</dd></div>
        </dl>`;
    } else {
      html += `<p class="panell__buit">No hi ha dades d'aquest territori per a l'any ${estat.any}.</p>`;
    }

    const anysSerie = ent ? Object.keys(ent.serie).map(Number) : [];
    if (anysSerie.length > 1) {
      html += `<h3>Evolució ${Math.min(...anysSerie)}–${Math.max(...anysSerie)}</h3><svg class="minigrafic" viewBox="0 0 300 130" role="img" aria-label="Evolució del percentatge de població estrangera"></svg>
        <p class="nota-grafic">La línia vertical marca el canvi de font del 2021 (del padró al cens).</p>`;
    }

    if (s.tipus === "comarca") {
      const nac = ent?.nacionalitats || [];
      if (nac.length) {
        const max = nac[0].persones;
        html += `<h3>Principals nacionalitats estrangeres (${d.metadades.nacionalitats_any})</h3>
          <ul class="barres-nac">${nac.map(n => `
            <li><span>${esc(n.pais)}</span><span class="barra" style="width:${Math.max(4, (100 * n.persones) / max)}%"></span><span class="n">${fmtNum(n.persones)}</span></li>`).join("")}
          </ul>`;
      } else {
        html += `<h3>Principals nacionalitats</h3><p><span class="pendent">PENDENT</span></p>`;
      }
      if (s.codi === "42" || s.codi === "43") {
        html += `<p class="panell__nota">${s.codi === "42" ? "El Moianès és comarca des del 2015" : "El Lluçanès és comarca des del 2023"}: abans no hi ha dades pròpies.</p>`;
      }
    } else {
      html += `<p class="panell__nota">Les nacionalitats es mostren només per comarques.</p>`;
    }

    html += htmlFont(font, `1 de gener de ${estat.any}`);
    contingutPanell.innerHTML = html;

    if (anysSerie.length > 1) {
      dibuixaMinigrafic(contingutPanell.querySelector(".minigrafic"), ent.serie, d.cat.serie);
    }
    panell.classList.add("obert");
    if (!esEscriptori()) panell.scrollTop = 0;
  }

  function panellCatalunya() {
    const c = d.cat.serie[estat.any];
    return `
      <p class="panell__tipus">Tot Catalunya</p>
      <h2 class="panell__nom">Catalunya</h2>
      <div class="panell__xifra">${fmtPct(c?.pct)}</div>
      <p class="panell__sub">de la població té nacionalitat estrangera (1 de gener de ${estat.any})</p>
      <dl class="panell__dades">
        <div><dt>Població total</dt><dd>${fmtNum(c?.total)}</dd></div>
        <div><dt>Població estrangera</dt><dd>${fmtNum(c?.estrangers)}</dd></div>
      </dl>
      <h3>Evolució ${inputAny.min}–${inputAny.max}</h3>
      <svg class="minigrafic" viewBox="0 0 300 130" role="img" aria-label="Evolució del percentatge de població estrangera a Catalunya"></svg>
      <p class="panell__buit" style="margin-top:1rem">Toca una comarca o un municipi del mapa per veure'n el detall.</p>
      ${htmlFont(c?.font, `1 de gener de ${estat.any}`)}`;
  }

  /** Gràfic petit: % estrangers per any. La línia de Catalunya es dibuixa de referència. */
  function dibuixaMinigrafic(node, serie, serieCat) {
    if (!node) return;
    const g = d3.select(node);
    const m = { t: 10, r: 12, b: 22, l: 30 }, w = 300 - m.l - m.r, h = 130 - m.t - m.b;
    const punts = Object.entries(serie).map(([a, v]) => ({ any: +a, pct: v.pct })).filter(p => p.pct !== null);
    const ref = Object.entries(serieCat).map(([a, v]) => ({ any: +a, pct: v.pct }));
    const anys = d3.extent(ref, p => p.any);
    const x = d3.scaleLinear().domain(anys).range([0, w]);
    const maxim = d3.max([...punts, ...ref], p => p.pct) || 1;
    const y = d3.scaleLinear().domain([0, maxim * 1.12]).nice(4).range([h, 0]);
    const cos = g.append("g").attr("transform", `translate(${m.l},${m.t})`);

    cos.append("g").attr("class", "eix").call(d3.axisLeft(y).ticks(4).tickSize(-w).tickFormat(v => v + "%"))
      .call(a => a.select(".domain").remove())
      .call(a => a.selectAll("line").attr("stroke-opacity", 0.6));
    cos.append("g").attr("class", "eix").attr("transform", `translate(0,${h})`)
      .call(d3.axisBottom(x).tickValues([anys[0], 2010, 2020, anys[1]].filter((v, i, arr) => arr.indexOf(v) === i)).tickFormat(d3.format("d")).tickSize(3));

    // Canvi de font (padró → cens)
    const tall = 2021;
    if (tall > anys[0] && tall <= anys[1]) {
      cos.append("line").attr("class", "tall").attr("x1", x(tall - 0.5)).attr("x2", x(tall - 0.5)).attr("y1", 0).attr("y2", h);
    }

    const linia = d3.line().x(p => x(p.any)).y(p => y(p.pct)).defined(p => p.pct !== null);
    if (serie !== serieCat) {
      cos.append("path").datum(ref).attr("d", linia).attr("fill", "none")
        .attr("stroke", "var(--tinta-feble)").attr("stroke-width", 1.2).attr("stroke-dasharray", "3 3");
    } else {
      cos.append("path").datum(punts).attr("class", "area")
        .attr("d", d3.area().x(p => x(p.any)).y0(h).y1(p => y(p.pct)));
    }
    cos.append("path").datum(punts).attr("class", "linia").attr("d", linia);

    const actual = punts.find(p => p.any === estat.any);
    if (actual) cos.append("circle").attr("class", "punt").attr("r", 4.5).attr("cx", x(actual.any)).attr("cy", y(actual.pct));

    if (serie !== serieCat) {
      g.append("text").attr("x", m.l + 4).attr("y", 8).attr("font-size", 10).attr("fill", "var(--tinta-feble)")
        .text("- - - mitjana de Catalunya");
    }
  }

  /* ---------- Cercador ---------- */

  function muntaCercador() {
    const input = document.getElementById("cerca");
    const llista = document.getElementById("cerca-resultats");
    let resultats = [], actiu = -1;

    const index = () => {
      const items = [...d.com.values()].map(c => ({ tipus: "comarca", codi: c.codi, nom: c.nom, extra: "Comarca" }));
      if (d.mun) {
        d.geoMun.features.forEach(f => items.push({
          tipus: "municipi", codi: f.properties.CODIMUNI, nom: f.properties.NOMMUNI,
          extra: d.com.get(f.properties.CODICOMAR)?.nom || "Municipi"
        }));
      }
      return items.map(i => ({ ...i, clau: normalitza(i.nom) }));
    };
    let items = null;

    input.addEventListener("focus", async () => {
      if (!d.mun) { await carregaMunicipis(); items = null; }
    });

    input.addEventListener("input", () => {
      items = items || index();
      const q = normalitza(input.value.trim());
      if (q.length < 2) { tanca(); return; }
      resultats = items
        .filter(i => i.clau.includes(q))
        .sort((a, b) => (b.clau.startsWith(q) - a.clau.startsWith(q)) || a.nom.localeCompare(b.nom, "ca"))
        .slice(0, 8);
      actiu = -1;
      pintaResultats();
    });

    input.addEventListener("keydown", e => {
      if (llista.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); actiu = Math.min(resultats.length - 1, actiu + 1); pintaResultats(); }
      if (e.key === "ArrowUp") { e.preventDefault(); actiu = Math.max(0, actiu - 1); pintaResultats(); }
      if (e.key === "Enter") { e.preventDefault(); tria(resultats[Math.max(0, actiu)]); }
      if (e.key === "Escape") tanca();
    });

    llista.addEventListener("mousedown", e => e.preventDefault());
    llista.addEventListener("click", e => {
      const li = e.target.closest("li[data-i]");
      if (li) tria(resultats[+li.dataset.i]);
    });
    input.addEventListener("blur", () => setTimeout(tanca, 150));

    function pintaResultats() {
      llista.innerHTML = resultats.length
        ? resultats.map((r, i) => `<li role="option" id="res-${i}" data-i="${i}" aria-selected="${i === actiu}">${esc(r.nom)}<span>${esc(r.extra)}</span></li>`).join("")
        : `<li class="cercador__buit">Cap resultat</li>`;
      llista.hidden = false;
      input.setAttribute("aria-expanded", "true");
      if (actiu >= 0) input.setAttribute("aria-activedescendant", `res-${actiu}`);
    }
    function tanca() {
      llista.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }
    async function tria(r) {
      if (!r) return;
      tanca();
      input.value = r.nom;
      input.blur();
      await canviaNivell(r.tipus === "comarca" ? "comarques" : "municipis");
      document.querySelector(".mapa-marc").scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "start" });
      selecciona(r.tipus, r.codi, true);
    }
  }

  /* ---------- Notes ---------- */

  function muntaNotes() {
    const m = d.metadades;
    const notes = [
      "Les xifres són a 1 de gener de cada any.",
      m.definicio,
      "Nacionalitat no és el mateix que lloc de naixement: les persones nascudes a l'estranger que ja tenen la nacionalitat espanyola no compten com a estrangeres, i els fills de pares estrangers nascuts aquí sí que hi poden comptar.",
      "Fonts: " + fontsText() + ".",
      m.avis_serie,
      m.nota_territori,
      `Dades descarregades de l'API de l'Idescat el ${m.descarregat}.`
    ].filter(Boolean);
    document.getElementById("notes-dades").innerHTML = notes.map(n => `<li>${esc(n)}</li>`).join("");
  }

  inicia();
})();

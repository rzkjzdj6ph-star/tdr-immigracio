/* ==========================================================
   comparador.js — compara dos anys, dues comarques o dues
   nacionalitats. Dades: catalunya-serie.json, comarques.json,
   nacionalitats.json. L'estat es desa a l'adreça (#...) per
   poder compartir una comparació concreta.
   ========================================================== */

(async function () {
  const COLOR_A = "#2f6f73";
  const COLOR_B = "#c08a2e";
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tooltip = document.getElementById("xf-tooltip");

  const [cat, com, nac] = await Promise.all([
    carregaJSON("data/catalunya-serie.json"),
    carregaJSON("data/comarques.json"),
    carregaJSON("data/nacionalitats.json")
  ]);
  if (!cat || !com || !nac) return;

  /* ---------- Territoris ---------- */

  const territoris = new Map();
  territoris.set("CAT", { nom: "Catalunya", serie: cat.serie });
  [...com.comarques].sort((a, b) => a.nom.localeCompare(b.nom, "ca"))
    .forEach(c => territoris.set(c.codi, { nom: c.nom, serie: c.serie }));
  const comarques = [...territoris.keys()].filter(k => k !== "CAT");
  const anysDe = codi => Object.keys(territoris.get(codi).serie).map(Number).sort((a, b) => a - b);
  const anysCat = anysDe("CAT");
  const darrer = anysCat[anysCat.length - 1];
  const anyCanvi = Number(Object.keys(cat.fonts).at(-1).split("-")[0]); // 2021

  const paisos = new Map(nac.paisos.map(p => [p.pais, p.serie]));
  const nomsPaisos = [...paisos.keys()].sort((a, b) => a.localeCompare(b, "ca"));

  const codiPerNom = nom => [...territoris].find(([, t]) => t.nom === nom)?.[0];

  /* ---------- Estat ---------- */

  const estat = {
    mode: "anys",
    indicador: "pct",
    anys: { terr: "CAT", a: anysCat[0], b: darrer },
    comarques: { a: codiPerNom("Barcelonès") || comarques[0], b: codiPerNom("Segarra") || comarques[1], any: darrer },
    grups: { a: nomsPaisos.includes("Marroc") ? "Marroc" : nomsPaisos[0], b: nomsPaisos.includes("Colòmbia") ? "Colòmbia" : nomsPaisos[1], any: nac.anys.at(-1) }
  };

  llegeixHash();

  function llegeixHash() {
    const p = decodeURIComponent(location.hash.slice(1)).split("/");
    if (p[0] === "anys" && territoris.has(p[1])) {
      const anys = anysDe(p[1]);
      estat.mode = "anys"; estat.anys.terr = p[1];
      if (anys.includes(+p[2])) estat.anys.a = +p[2];
      if (anys.includes(+p[3])) estat.anys.b = +p[3];
    } else if (p[0] === "comarques" && territoris.has(p[1]) && territoris.has(p[2])) {
      estat.mode = "comarques"; estat.comarques.a = p[1]; estat.comarques.b = p[2];
      if (anysCat.includes(+p[3])) estat.comarques.any = +p[3];
    } else if (p[0] === "grups" && paisos.has(p[1]) && paisos.has(p[2])) {
      estat.mode = "grups"; estat.grups.a = p[1]; estat.grups.b = p[2];
      if (nac.anys.includes(+p[3])) estat.grups.any = +p[3];
    }
    if (p[4] === "abs" || p[4] === "pct") estat.indicador = p[4];
  }

  function escriuHash() {
    const e = estat[estat.mode];
    const parts = estat.mode === "anys" ? [e.terr, e.a, e.b] : [e.a, e.b, e.any];
    history.replaceState(null, "", "#" + [estat.mode, ...parts, estat.indicador].map(encodeURIComponent).join("/"));
  }

  /* ---------- Controls ---------- */

  const modes = document.querySelectorAll(".cp-modes [data-mode]");
  modes.forEach(b => b.addEventListener("click", () => {
    estat.mode = b.dataset.mode;
    if (estat.mode === "grups") estat.indicador = "abs";
    actualitza(true);
  }));

  const opcionsTerr = (sel, nomesComarques) =>
    [...territoris].filter(([k]) => !nomesComarques || k !== "CAT")
      .map(([k, t]) => `<option value="${k}"${k === sel ? " selected" : ""}>${esc(t.nom)}</option>`).join("");
  const opcionsAny = (anys, sel) => anys.map(a => `<option${a === sel ? " selected" : ""}>${a}</option>`).join("");
  const opcionsPais = sel => nomsPaisos.map(p => `<option${p === sel ? " selected" : ""}>${esc(p)}</option>`).join("");

  const camp = (id, etiqueta, opcions, classe = "") =>
    `<label class="cp-camp ${classe}" for="${id}"><span>${etiqueta}</span><select id="${id}">${opcions}</select></label>`;
  const intercanvi = `<button type="button" class="cp-intercanvia" id="cp-intercanvia" aria-label="Intercanvia A i B" title="Intercanvia A i B">⇄</button>`;
  const commutadorIndicador = () => `
    <div class="cp-camp cp-camp--ample"><span>Al gràfic</span>
      <div class="commutador commutador--petit" role="radiogroup" aria-label="Unitat del gràfic">
        <button type="button" role="radio" aria-checked="${estat.indicador === "pct"}" data-ind="pct">% de la població</button>
        <button type="button" role="radio" aria-checked="${estat.indicador === "abs"}" data-ind="abs">Nombre de persones</button>
      </div>
    </div>`;

  function muntaControls() {
    const form = document.getElementById("cp-controls");
    const m = estat.mode;
    if (m === "anys") {
      const e = estat.anys, anys = anysDe(e.terr);
      form.innerHTML =
        camp("cp-terr", "Territori", opcionsTerr(e.terr), "cp-camp--ample") +
        `<div class="cp-parella">${camp("cp-a", "Any A", opcionsAny(anys, e.a), "cp-camp--a")}${intercanvi}${camp("cp-b", "Any B", opcionsAny(anys, e.b), "cp-camp--b")}</div>` +
        commutadorIndicador();
      form.querySelector("#cp-terr").addEventListener("change", ev => {
        e.terr = ev.target.value;
        const disp = anysDe(e.terr);
        if (!disp.includes(e.a)) e.a = disp[0];
        if (!disp.includes(e.b)) e.b = disp.at(-1);
        actualitza(true);
      });
    } else if (m === "comarques") {
      const e = estat.comarques;
      form.innerHTML =
        `<div class="cp-parella">${camp("cp-a", "Territori A", opcionsTerr(e.a), "cp-camp--a")}${intercanvi}${camp("cp-b", "Territori B", opcionsTerr(e.b), "cp-camp--b")}</div>` +
        camp("cp-any", "Any", opcionsAny(anysCat, e.any)) +
        commutadorIndicador();
    } else {
      const e = estat.grups;
      form.innerHTML =
        `<div class="cp-parella">${camp("cp-a", "Nacionalitat A", opcionsPais(e.a), "cp-camp--a")}${intercanvi}${camp("cp-b", "Nacionalitat B", opcionsPais(e.b), "cp-camp--b")}</div>` +
        camp("cp-any", "Any", opcionsAny(nac.anys, e.any));
    }

    const e = estat[m];
    const num = m === "anys" ? Number : String;
    form.querySelector("#cp-a").addEventListener("change", ev => { e.a = num(ev.target.value); actualitza(); });
    form.querySelector("#cp-b").addEventListener("change", ev => { e.b = num(ev.target.value); actualitza(); });
    form.querySelector("#cp-any")?.addEventListener("change", ev => { e.any = Number(ev.target.value); actualitza(); });
    form.querySelector("#cp-intercanvia").addEventListener("click", () => { [e.a, e.b] = [e.b, e.a]; actualitza(true); });
    form.querySelectorAll("[data-ind]").forEach(b => b.addEventListener("click", () => {
      estat.indicador = b.dataset.ind;
      form.querySelectorAll("[data-ind]").forEach(x => x.setAttribute("aria-checked", String(x === b)));
      actualitza();
    }));
  }

  /* ---------- Resultats ---------- */

  const varPct = (a, b) => (a ? (100 * (b - a)) / a : null);

  function targeta(lletra, color, titol, xifres, font) {
    return `
      <article class="cp-targeta" style="--color:${color}">
        <p class="cp-targeta__lletra">${lletra}</p>
        <h2 class="cp-targeta__titol">${esc(titol)}</h2>
        ${xifres}
        ${font}
      </article>`;
  }

  function xifresTerritori(d) {
    if (!d) return `<p class="cp-gran"><span class="pendent">Sense dades</span></p><p class="cp-detall">Aquest territori no té dades pròpies aquest any.</p>`;
    return `
      <p class="cp-gran">${fmtNum(d.estrangers)}</p>
      <p class="cp-detall">persones de nacionalitat estrangera</p>
      <dl class="cp-llista">
        <div><dt>% de la població</dt><dd>${fmtPct(d.pct)}</dd></div>
        <div><dt>Població total</dt><dd>${fmtNum(d.total)}</dd></div>
      </dl>`;
  }

  function filaDif(etiqueta, valor, nota = "") {
    return `<div><dt>${etiqueta}</dt><dd>${valor}${nota ? `<small>${nota}</small>` : ""}</dd></div>`;
  }

  function targetaDiferencia(titol, files, avis = "") {
    return `
      <article class="cp-targeta cp-targeta--dif">
        <p class="cp-targeta__lletra">B − A</p>
        <h2 class="cp-targeta__titol">${esc(titol)}</h2>
        <dl class="cp-llista cp-llista--dif">${files.join("")}</dl>
        ${avis ? `<p class="cp-avis">${esc(avis)}</p>` : ""}
      </article>`;
  }

  const sentit = (n, mes, menys, igual = "el mateix") => (n > 0 ? mes : n < 0 ? menys : igual);

  function resultatsAnys() {
    const e = estat.anys, t = territoris.get(e.terr);
    const A = t.serie[e.a], B = t.serie[e.b];
    const creua = Math.min(e.a, e.b) < anyCanvi && Math.max(e.a, e.b) >= anyCanvi;
    const dif = B.estrangers - A.estrangers;
    document.getElementById("cp-resum").innerHTML =
      e.a === e.b
        ? `Has triat el mateix any dues vegades. Canvia l'any A o el B per comparar.`
        : `A <strong>${esc(t.nom)}</strong>, entre el ${e.a} i el ${e.b} la població de nacionalitat estrangera ha passat de ` +
          `<strong>${fmtNum(A.estrangers)}</strong> a <strong>${fmtNum(B.estrangers)}</strong> persones ` +
          `(${fmtSigne(dif)}; ${fmtSigne(varPct(A.estrangers, B.estrangers), 1)}%). ` +
          `El seu pes ${sentit(B.pct - A.pct, "ha pujat", "ha baixat", "s'ha mantingut")} del ${fmtPct(A.pct)} al ${fmtPct(B.pct)} de la població.`;
    document.getElementById("cp-targetes").innerHTML =
      targeta("A", COLOR_A, `${t.nom}, ${e.a}`, xifresTerritori(A), htmlFont(A.font, `1 de gener de ${e.a}`)) +
      targeta("B", COLOR_B, `${t.nom}, ${e.b}`, xifresTerritori(B), htmlFont(B.font, `1 de gener de ${e.b}`)) +
      targetaDiferencia(`Del ${e.a} al ${e.b}`, [
        filaDif("Persones estrangeres", fmtSigne(dif), `${fmtSigne(varPct(A.estrangers, B.estrangers), 1)}%`),
        filaDif("Pes sobre la població", `${fmtSigne(B.pct - A.pct, 1)} punts`),
        filaDif("Població total", fmtSigne(B.total - A.total), `${fmtSigne(varPct(A.total, B.total), 1)}%`)
      ], creua ? `Atenció: el ${anyCanvi} canvia la font (del padró continu al cens anual). Part de la diferència pot ser deguda a aquest canvi.` : "");
  }

  function resultatsComarques() {
    const e = estat.comarques, tA = territoris.get(e.a), tB = territoris.get(e.b);
    const A = tA.serie[e.any], B = tB.serie[e.any];
    const resum = document.getElementById("cp-resum");
    if (e.a === e.b) resum.innerHTML = `Has triat el mateix territori dues vegades. Canvia'n un per comparar.`;
    else if (!A || !B) resum.innerHTML = `${esc((!A ? tA : tB).nom)} no té dades pròpies el ${e.any}. Tria un altre any.`;
    else resum.innerHTML =
      `El ${e.any}, la població de nacionalitat estrangera era el <strong>${fmtPct(A.pct)}</strong> a ${esc(tA.nom)} ` +
      `i el <strong>${fmtPct(B.pct)}</strong> a ${esc(tB.nom)}: una diferència de ${fmtNum(Math.abs(B.pct - A.pct), 1)} punts. ` +
      `En nombre de persones, ${esc(tA.nom)} en tenia ${fmtNum(A.estrangers)} i ${esc(tB.nom)}, ${fmtNum(B.estrangers)}.`;
    const font = d => htmlFont(d?.font, `1 de gener de ${e.any}`);
    document.getElementById("cp-targetes").innerHTML =
      targeta("A", COLOR_A, tA.nom, xifresTerritori(A), A ? font(A) : "") +
      targeta("B", COLOR_B, tB.nom, xifresTerritori(B), B ? font(B) : "") +
      (A && B ? targetaDiferencia(`${tB.nom} respecte de ${tA.nom}`, [
        filaDif("Persones estrangeres", fmtSigne(B.estrangers - A.estrangers), `${fmtSigne(varPct(A.estrangers, B.estrangers), 1)}%`),
        filaDif("Pes sobre la població", `${fmtSigne(B.pct - A.pct, 1)} punts`),
        filaDif("Població total", fmtSigne(B.total - A.total), `${fmtSigne(varPct(A.total, B.total), 1)}%`)
      ]) : "");
  }

  function resultatsGrups() {
    const e = estat.grups, i = nac.anys.indexOf(e.any);
    const sA = paisos.get(e.a), sB = paisos.get(e.b);
    const A = sA[i], B = sB[i];
    const estr = cat.serie[e.any]?.estrangers;
    const quota = v => (estr && v != null ? (100 * v) / estr : null);
    const resum = document.getElementById("cp-resum");
    const primer = nac.anys[0];
    if (e.a === e.b) resum.innerHTML = `Has triat la mateixa nacionalitat dues vegades. Canvia'n una per comparar.`;
    else resum.innerHTML =
      `Persones residents a Catalunya el ${e.any}, segons la nacionalitat: ` +
      `<strong>${esc(e.a)}, ${fmtNum(A)}</strong>; <strong>${esc(e.b)}, ${fmtNum(B)}</strong>. ` +
      (e.any > primer
        ? `Des del ${primer}, el grup A ha variat un ${fmtSigne(varPct(sA[0], A), 1)}% i el B, un ${fmtSigne(varPct(sB[0], B), 1)}%.`
        : "");
    const xifres = (v, s) => `
      <p class="cp-gran">${fmtNum(v)}</p>
      <p class="cp-detall">persones residents a Catalunya</p>
      <dl class="cp-llista">
        <div><dt>% de la població estrangera</dt><dd>${fmtPct(quota(v))}</dd></div>
        <div><dt>Canvi des del ${primer}</dt><dd>${e.any > primer ? fmtSigne(varPct(s[0], v), 1) + "%" : "—"}</dd></div>
      </dl>`;
    const font = htmlFont(nac.font, `1 de gener de ${e.any}`);
    document.getElementById("cp-targetes").innerHTML =
      targeta("A", COLOR_A, `Nacionalitat: ${e.a}`, xifres(A, sA), font) +
      targeta("B", COLOR_B, `Nacionalitat: ${e.b}`, xifres(B, sB), font) +
      targetaDiferencia(`${e.b} respecte de ${e.a}, ${e.any}`, [
        filaDif("Persones", fmtSigne(B - A), `${fmtSigne(varPct(A, B), 1)}%`),
        filaDif("Pes dins la població estrangera", `${fmtSigne(quota(B) - quota(A), 1)} punts`)
      ]);
  }

  /* ---------- Gràfic ---------- */

  function mostraTooltip(html, x, y) {
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    const r = tooltip.getBoundingClientRect();
    tooltip.style.left = `${Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2))}px`;
    tooltip.style.top = `${y - r.height - 14 < 8 ? y + 18 : y - r.height - 14}px`;
  }
  const amagaTooltip = () => { tooltip.hidden = true; };
  window.addEventListener("scroll", amagaTooltip, { passive: true });

  const fmtCurt = v => (v >= 1e6 ? fmtNum(v / 1e6, 1) + " M" : v >= 1e4 ? fmtNum(v / 1e3, 0) + " mil" : fmtNum(v));

  function dadesGrafic() {
    const m = estat.mode, pct = estat.indicador === "pct";
    const deTerr = codi => Object.entries(territoris.get(codi).serie)
      .map(([a, d]) => ({ any: +a, v: pct ? d.pct : d.estrangers })).sort((x, y) => x.any - y.any);
    if (m === "anys") {
      const e = estat.anys, t = territoris.get(e.terr);
      return {
        titol: `${t.nom}: ${pct ? "% de població estrangera" : "persones de nacionalitat estrangera"}, ${anysDe(e.terr)[0]}–${anysDe(e.terr).at(-1)}`,
        series: [{ nom: t.nom, color: "#6b7580", punts: deTerr(e.terr) }],
        marques: [{ any: e.a, color: COLOR_A, lletra: "A" }, { any: e.b, color: COLOR_B, lletra: "B" }],
        pct, canvi: true,
        font: Object.entries(cat.fonts).map(([a, f]) => `${f} (${a.replace("-", "–")})`).join("; ")
      };
    }
    if (m === "comarques") {
      const e = estat.comarques;
      return {
        titol: `${pct ? "% de població estrangera" : "Persones de nacionalitat estrangera"}, ${anysCat[0]}–${darrer}`,
        series: [
          { nom: territoris.get(e.a).nom, color: COLOR_A, punts: deTerr(e.a) },
          { nom: territoris.get(e.b).nom, color: COLOR_B, punts: deTerr(e.b) }
        ],
        guia: e.any, pct, canvi: true,
        font: Object.entries(cat.fonts).map(([a, f]) => `${f} (${a.replace("-", "–")})`).join("; ")
      };
    }
    const e = estat.grups;
    const punts = s => nac.anys.map((a, i) => ({ any: a, v: s[i] }));
    return {
      titol: `Persones residents a Catalunya per nacionalitat, ${nac.anys[0]}–${nac.anys.at(-1)}`,
      series: [
        { nom: e.a, color: COLOR_A, punts: punts(paisos.get(e.a)) },
        { nom: e.b, color: COLOR_B, punts: punts(paisos.get(e.b)) }
      ],
      guia: e.any, pct: false, canvi: false,
      font: `${nac.font}. ${nac.nota}`
    };
  }

  function dibuixa(animat) {
    const g = dadesGrafic();
    document.getElementById("cp-titol-grafic").textContent = g.titol;
    document.getElementById("cp-llegenda").innerHTML = g.series.length > 1
      ? g.series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.nom)}</span>`).join("")
      : `<span><i style="background:${g.series[0].color}"></i>${esc(g.series[0].nom)}</span>` +
        g.marques.map(mk => `<span><i class="rodo" style="background:${mk.color}"></i>Any ${mk.lletra}: ${mk.any}</span>`).join("");
    document.getElementById("cp-peu").innerHTML = `<strong>Font:</strong> ${esc(g.font.replace(/\.$/, ""))}.`;

    const cont = document.getElementById("cp-grafic");
    const W = cont.clientWidth, H = Math.max(240, Math.min(360, W * 0.58));
    const m = { t: 18, r: W < 500 ? 14 : 110, b: 30, l: g.pct ? 40 : 54 };
    const tots = g.series.flatMap(s => s.punts).filter(p => p.v != null);
    const anys = d3.extent(tots, p => p.any);
    const x = d3.scaleLinear().domain(anys).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([0, d3.max(tots, p => p.v) * 1.1]).nice().range([H - m.b, m.t]);
    const fv = v => (g.pct ? fmtPct(v) : fmtNum(v));

    cont.innerHTML = "";
    const svg = d3.select(cont).append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("width", W).attr("height", H)
      .attr("role", "img").attr("aria-label", g.titol);

    svg.append("g").attr("class", "xf-eix").attr("transform", `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(v => (g.pct ? v + "%" : fmtCurt(v))))
      .call(s => s.select(".domain").remove());
    const ticksX = anys[1] - anys[0] <= 6 ? d3.range(anys[0], anys[1] + 1) : d3.range(Math.ceil(anys[0] / 5) * 5, anys[1] + 1, 5);
    if (!ticksX.includes(anys[1])) ticksX.push(anys[1]);
    svg.append("g").attr("class", "xf-eix xf-eix--x").attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(x).tickValues(ticksX).tickFormat(d3.format("d")).tickSize(4));

    if (g.canvi && anys[0] < anyCanvi) {
      const a = svg.append("g").attr("class", "xf-anotacio");
      a.append("line").attr("x1", x(anyCanvi - 0.5)).attr("x2", x(anyCanvi - 0.5)).attr("y1", m.t).attr("y2", H - m.b);
      a.append("text").attr("x", x(anyCanvi - 0.5) - 4).attr("y", H - m.b - 6).attr("text-anchor", "end").text("Canvi de font");
    }

    // Franja entre l'any A i el B (mode anys)
    if (g.marques) {
      const [a0, a1] = d3.extent(g.marques, mk => mk.any);
      svg.append("rect").attr("class", "cp-franja").attr("x", x(a0)).attr("width", Math.max(0, x(a1) - x(a0)))
        .attr("y", m.t).attr("height", H - m.t - m.b);
    }
    if (g.guia !== undefined) {
      svg.append("line").attr("class", "cp-guia-any").attr("x1", x(g.guia)).attr("x2", x(g.guia)).attr("y1", m.t).attr("y2", H - m.b);
    }

    const linia = d3.line().defined(p => p.v != null).x(p => x(p.any)).y(p => y(p.v)).curve(d3.curveMonotoneX);
    g.series.forEach(s => {
      const cami = svg.append("path").datum(s.punts).attr("class", "xf-linia").attr("stroke", s.color).attr("d", linia);
      if (animat && !reduit) {
        const L = cami.node().getTotalLength();
        cami.attr("stroke-dasharray", `${L} ${L}`).attr("stroke-dashoffset", L)
          .transition().duration(900).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0)
          .on("end", () => cami.attr("stroke-dasharray", null));
      }
      if (g.series.length > 1) {
        const valids = s.punts.filter(p => p.v != null);
        const sel = valids.find(p => p.any === g.guia) || valids.at(-1);
        if (sel) svg.append("circle").attr("cx", x(sel.any)).attr("cy", y(sel.v)).attr("r", 5)
          .attr("fill", s.color).attr("stroke", "var(--blanc)").attr("stroke-width", 2);
        const ultim = valids.at(-1);
        if (W >= 500 && ultim) {
          s.etiqueta = { x: x(ultim.any) + 8, y: y(ultim.v) + 4, text: `${s.nom} ${fv(ultim.v)}` };
        }
      }
    });
    // Etiquetes finals sense solapar-se
    const etq = g.series.map(s => s.etiqueta).filter(Boolean).sort((a, b) => a.y - b.y);
    for (let i = 1; i < etq.length; i++) if (etq[i].y - etq[i - 1].y < 14) etq[i].y = etq[i - 1].y + 14;
    etq.forEach(t => svg.append("text").attr("class", "xf-etiqueta-final").attr("x", t.x).attr("y", t.y).text(t.text));

    if (g.marques) {
      const s = g.series[0];
      g.marques.forEach(mk => {
        const p = s.punts.find(q => q.any === mk.any);
        if (!p || p.v == null) return;
        svg.append("circle").attr("cx", x(p.any)).attr("cy", y(p.v)).attr("r", 6)
          .attr("fill", mk.color).attr("stroke", "var(--blanc)").attr("stroke-width", 2);
        svg.append("text").attr("class", "cp-marca-text").attr("x", x(p.any)).attr("y", y(p.v) - 12)
          .attr("text-anchor", p.any === anys[0] ? "start" : p.any === anys[1] ? "end" : "middle")
          .text(`${mk.lletra} · ${fv(p.v)}`);
      });
    }

    // Capa d'interacció
    const guia = svg.append("line").attr("class", "xf-guia").attr("y1", m.t).attr("y2", H - m.b).style("opacity", 0);
    const punts = g.series.map(s => svg.append("circle").attr("r", 4.5).attr("fill", s.color)
      .attr("stroke", "var(--blanc)").attr("stroke-width", 2).style("opacity", 0).style("pointer-events", "none"));
    const mou = ev => {
      const [px] = d3.pointer(ev, svg.node());
      const any = Math.max(anys[0], Math.min(anys[1], Math.round(x.invert(px))));
      guia.attr("x1", x(any)).attr("x2", x(any)).style("opacity", 1);
      let html = `<strong>${any}</strong>`;
      g.series.forEach((s, i) => {
        const p = s.punts.find(q => q.any === any);
        const te = p && p.v != null;
        punts[i].style("opacity", te ? 1 : 0);
        if (te) punts[i].attr("cx", x(any)).attr("cy", y(p.v));
        html += `<span><i style="background:${s.color}"></i>${esc(s.nom)}: ${te ? fv(p.v) : "sense dades"}</span>`;
      });
      if (g.canvi && any === anyCanvi) html += `<em>Des del ${anyCanvi} la font és el cens anual</em>`;
      mostraTooltip(html, ev.clientX, ev.clientY);
    };
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b)
      .attr("fill", "transparent").style("cursor", "crosshair")
      .on("pointermove", mou).on("pointerdown", mou)
      .on("pointerleave", () => { guia.style("opacity", 0); punts.forEach(p => p.style("opacity", 0)); amagaTooltip(); });
  }

  /* ---------- Actualització ---------- */

  function actualitza(refaControls = false, animat = true) {
    modes.forEach(b => b.setAttribute("aria-checked", String(b.dataset.mode === estat.mode)));
    if (refaControls) muntaControls();
    ({ anys: resultatsAnys, comarques: resultatsComarques, grups: resultatsGrups })[estat.mode]();
    dibuixa(animat);
    document.getElementById("cp-nota-serie").textContent = estat.mode === "grups"
      ? nac.nota
      : cat.avis_serie;
    escriuHash();
  }

  actualitza(true);
  window.addEventListener("hashchange", () => { llegeixHash(); actualitza(true); });

  let ampleAnterior = document.body.clientWidth;
  window.addEventListener("resize", () => {
    if (document.body.clientWidth === ampleAnterior) return;
    ampleAnterior = document.body.clientWidth;
    clearTimeout(window.__cpResize);
    window.__cpResize = setTimeout(() => dibuixa(false), 150);
  });
})();

/* ==========================================================
   xifres.js — infografia "Catalunya en xifres" (D3).
   Dades: data/catalunya-serie.json i data/comarques.json
   ========================================================== */

(async function () {
  const COLOR_CAT = "#2f6f73";
  const COLOR_ESP = "#c08a2e";
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tooltip = document.getElementById("xf-tooltip");

  const [cat, com] = await Promise.all([
    carregaJSON("data/catalunya-serie.json"),
    carregaJSON("data/comarques.json")
  ]);
  if (!cat || !com) return;

  const anys = Object.keys(cat.serie).map(Number).sort((a, b) => a - b);
  const primer = anys[0], darrer = anys[anys.length - 1];
  const sPrimer = cat.serie[primer], sDarrer = cat.serie[darrer];
  const nascuts = cat.nascuts_estranger?.serie?.[darrer];
  const naix = cat.naixements?.serie?.[darrer];
  const esp = cat.espanya?.serie?.[darrer];
  const fontCens = sDarrer.font;

  /* ---------- Tooltip comú ---------- */

  function mostraTooltip(html, x, y) {
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    const r = tooltip.getBoundingClientRect();
    const esquerra = Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2));
    const dalt = y - r.height - 14 < 8 ? y + 18 : y - r.height - 14;
    tooltip.style.left = `${esquerra}px`;
    tooltip.style.top = `${dalt}px`;
  }
  const amagaTooltip = () => { tooltip.hidden = true; };
  window.addEventListener("scroll", amagaTooltip, { passive: true });

  /* ---------- Xifres destacades ---------- */

  const vegades = sDarrer.estrangers / sPrimer.estrangers;
  const destacades = [
    { valor: sDarrer.estrangers, dec: 0, sufix: "", text: `persones de nacionalitat estrangera viuen a Catalunya (${fmtPct(sDarrer.pct)} de la població).`, font: fontCens, any: `1 de gener de ${darrer}` },
    nascuts && { valor: nascuts.pct, dec: 1, sufix: "%", text: `de la població ha nascut a l'estranger (${fmtNum(nascuts.nascuts_estranger)} persones). Moltes ja tenen la nacionalitat espanyola.`, font: cat.nascuts_estranger.font, any: `1 de gener de ${darrer}` },
    { valor: vegades, dec: 1, prefix: "×", sufix: "", text: `s'ha multiplicat la població estrangera des del ${primer} (${fmtNum(sPrimer.estrangers)} persones aleshores).`, font: `${sPrimer.font}; ${fontCens}`, any: `${primer} i ${darrer}` },
    naix && { valor: naix.pct_mare_estrangera, dec: 1, sufix: "%", text: `dels nadons nascuts el ${darrer} tenen mare de nacionalitat estrangera (${fmtNum(naix.mare_estrangera)} de ${fmtNum(naix.total)}).`, font: naix.font || cat.naixements.font, any: String(darrer) }
  ].filter(Boolean);

  const contDest = document.getElementById("destacades");
  contDest.innerHTML = destacades.map((x, i) => `
    <article class="xf-destacada revela" style="transition-delay:${i * 80}ms">
      <p class="xf-destacada__num" data-valor="${x.valor}" data-dec="${x.dec}" data-prefix="${x.prefix || ""}" data-sufix="${x.sufix}">${x.prefix || ""}${fmtNum(x.valor, x.dec)}${x.sufix}</p>
      <p class="xf-destacada__text">${esc(x.text)}</p>
      ${htmlFont(x.font, x.any)}
    </article>`).join("");
  activaRevela(contDest);
  comptadors(contDest);

  function comptadors(arrel) {
    if (reduit || !("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver(entrades => entrades.forEach(en => {
      if (!en.isIntersecting) return;
      obs.unobserve(en.target);
      const el = en.target, fi = +el.dataset.valor, dec = +el.dataset.dec, t0 = performance.now();
      const pas = ara => {
        const t = Math.min(1, (ara - t0) / 1100), s = 1 - Math.pow(1 - t, 3);
        el.textContent = el.dataset.prefix + fmtNum(fi * s, dec) + el.dataset.sufix;
        if (t < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    }), { threshold: 0.5 });
    arrel.querySelectorAll("[data-valor]").forEach(el => obs.observe(el));
  }

  /* ---------- 1. Evolució ---------- */

  const unDeCada = p => Math.round(100 / p);
  document.getElementById("t-evolucio").textContent =
    `D'1 de cada ${unDeCada(sPrimer.pct)} a ${100 / sDarrer.pct > 5.25 ? "gairebé " : ""}1 de cada ${Math.floor(100 / sDarrer.pct)}`;
  document.getElementById("text-evolucio").textContent =
    `El ${primer}, el ${fmtPct(sPrimer.pct)} dels habitants de Catalunya tenia nacionalitat estrangera. El ${darrer}, el ${fmtPct(sDarrer.pct)}. ` +
    `Després de la crisi del 2008 el creixement es va aturar i entre el 2013 i el 2016 la xifra va baixar; a partir del 2017 torna a créixer. La línia d'Espanya permet veure que la tendència és semblant, però a Catalunya el pes és més alt.`;

  let modeEvol = "pct";
  const serieCat = anys.map(a => ({ any: a, ...cat.serie[a] }));
  const serieEsp = Object.entries(cat.espanya?.serie || {}).map(([a, v]) => ({ any: +a, ...v }));

  document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
    modeEvol = b.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-checked", String(x === b)));
    dibuixaEvolucio();
  }));

  function dibuixaEvolucio() {
    const cont = document.getElementById("g-evolucio");
    const W = cont.clientWidth, H = Math.max(240, Math.min(380, W * 0.6));
    const m = { t: 16, r: W < 500 ? 14 : 70, b: 30, l: modeEvol === "abs" ? 52 : 38 };
    const amb = modeEvol === "pct";
    const series = amb
      ? [{ nom: "Catalunya", color: COLOR_CAT, punts: serieCat }, { nom: "Espanya", color: COLOR_ESP, punts: serieEsp }]
      : [{ nom: "Catalunya", color: COLOR_CAT, punts: serieCat }];
    const val = p => (amb ? p.pct : p.estrangers);

    document.getElementById("llegenda-evolucio").innerHTML = series.length > 1
      ? series.map(s => `<span><i style="background:${s.color}"></i>${s.nom}</span>`).join("")
      : `<span><i style="background:${COLOR_CAT}"></i>Persones de nacionalitat estrangera a Catalunya</span>`;

    const x = d3.scaleLinear().domain([primer, darrer]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([0, d3.max(series.flatMap(s => s.punts), val) * 1.08]).nice().range([H - m.b, m.t]);

    cont.innerHTML = "";
    const svg = d3.select(cont).append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("width", W).attr("height", H)
      .attr("role", "img").attr("aria-label", amb
        ? `Gràfic de línies: percentatge de població estrangera a Catalunya i a Espanya, ${primer}–${darrer}`
        : `Gràfic de línies: nombre de persones estrangeres a Catalunya, ${primer}–${darrer}`);

    svg.append("g").attr("class", "xf-eix").attr("transform", `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(v => amb ? v + "%" : fmtCurt(v)))
      .call(g => g.select(".domain").remove());
    svg.append("g").attr("class", "xf-eix xf-eix--x").attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(x).tickValues(d3.range(primer, darrer + 1, W < 500 ? 5 : 5).concat(darrer % 5 ? [darrer] : [])).tickFormat(d3.format("d")).tickSize(4));

    // Anotacions: crisi i canvi de font
    const notes = [{ any: 2008, text: "Crisi" }, { any: 2020.5, text: "Canvi de font", tall: true }];
    notes.forEach(n => {
      const g = svg.append("g").attr("class", "xf-anotacio");
      g.append("line").attr("x1", x(n.any)).attr("x2", x(n.any)).attr("y1", m.t).attr("y2", H - m.b);
      g.append("text").attr("x", x(n.any) + 4).attr("y", m.t + 10).text(n.text);
    });

    const linia = d3.line().x(p => x(p.any)).y(p => y(val(p))).curve(d3.curveMonotoneX);
    series.forEach(s => {
      const cami = svg.append("path").datum(s.punts).attr("class", "xf-linia").attr("stroke", s.color).attr("d", linia);
      if (!reduit) {
        const L = cami.node().getTotalLength();
        cami.attr("stroke-dasharray", `${L} ${L}`).attr("stroke-dashoffset", L)
          .transition().duration(1200).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0)
          .on("end", () => cami.attr("stroke-dasharray", null));
      }
      // Etiqueta directa al final (només a pantalla ampla)
      const ultim = s.punts[s.punts.length - 1];
      if (W >= 500) {
        svg.append("text").attr("class", "xf-etiqueta-final").attr("x", x(ultim.any) + 8).attr("y", y(val(ultim)) + 4)
          .text(`${s.nom} ${amb ? fmtPct(ultim.pct) : fmtCurt(ultim.estrangers)}`);
      }
      svg.append("circle").attr("cx", x(ultim.any)).attr("cy", y(val(ultim))).attr("r", 4.5)
        .attr("fill", s.color).attr("stroke", "var(--blanc)").attr("stroke-width", 2);
    });

    // Capa d'interacció: línia vertical + punts + tooltip
    const guia = svg.append("line").attr("class", "xf-guia").attr("y1", m.t).attr("y2", H - m.b).style("opacity", 0);
    const marques = series.map(s => svg.append("circle").attr("r", 5).attr("fill", s.color)
      .attr("stroke", "var(--blanc)").attr("stroke-width", 2).style("opacity", 0));

    const capa = svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b)
      .attr("fill", "transparent").style("cursor", "crosshair");

    const mou = e => {
      const [px] = d3.pointer(e, svg.node());
      const escala = W / svg.node().getBoundingClientRect().width;
      const a = Math.round(x.invert(px * (escala > 0 ? 1 : 1)));
      const any = Math.max(primer, Math.min(darrer, a));
      guia.attr("x1", x(any)).attr("x2", x(any)).style("opacity", 1);
      let html = `<strong>${any}</strong>`;
      series.forEach((s, i) => {
        const p = s.punts.find(q => q.any === any);
        marques[i].style("opacity", p ? 1 : 0);
        if (p) {
          marques[i].attr("cx", x(any)).attr("cy", y(val(p)));
          html += `<span><i style="background:${s.color}"></i>${s.nom}: ${amb ? fmtPct(p.pct) : fmtNum(p.estrangers)}</span>`;
        } else {
          html += `<span><i style="background:${s.color}"></i>${s.nom}: sense dades</span>`;
        }
      });
      if (any === 2021) html += `<em>Des del 2021 la font és el cens anual</em>`;
      const pt = e.touches ? e.touches[0] : e;
      mostraTooltip(html, pt.clientX, pt.clientY);
    };
    const surt = () => { guia.style("opacity", 0); marques.forEach(mk => mk.style("opacity", 0)); amagaTooltip(); };
    capa.on("pointermove", mou).on("pointerdown", mou).on("pointerleave", surt);

    document.getElementById("peu-evolucio").innerHTML =
      `<strong>Font:</strong> Catalunya: ${esc(Object.entries(cat.fonts).map(([a, f]) => `${f} (${a.replace("-", "–")})`).join("; "))}. ` +
      (amb && serieEsp.length ? `Espanya: ${esc(cat.espanya.font)}, ${serieEsp[0].any}–${serieEsp[serieEsp.length - 1].any}. ${esc(cat.espanya.nota)}` : "");
  }

  function fmtCurt(v) {
    if (v >= 1e6) return fmtNum(v / 1e6, 1) + " M";
    if (v >= 1e3) return fmtNum(v / 1e3, 0) + " mil";
    return fmtNum(v);
  }

  // Taula de dades
  document.getElementById("taula-evolucio").innerHTML = `
    <table>
      <thead><tr><th>Any</th><th>Població total</th><th>Estrangers</th><th>% Catalunya</th><th>% Espanya</th></tr></thead>
      <tbody>${serieCat.map(p => {
        const e = cat.espanya?.serie?.[p.any];
        return `<tr><td>${p.any}</td><td>${fmtNum(p.total)}</td><td>${fmtNum(p.estrangers)}</td><td>${fmtPct(p.pct)}</td><td>${e ? fmtPct(e.pct) : "—"}</td></tr>`;
      }).join("")}</tbody>
    </table>`;

  /* ---------- 2. Nacionalitats ---------- */

  const nac = cat.nacionalitats?.llista || [];
  const nacAny = cat.nacionalitats?.any;
  if (nac.length) {
    const primera = nac[0];
    document.getElementById("text-nac").textContent =
      `La nacionalitat estrangera més nombrosa és la de ${primera.pais}: ${fmtNum(primera.persones)} persones, el ${fmtPct((100 * primera.persones) / sDarrer.estrangers)} de tota la població estrangera. ` +
      `Les deu primeres sumen el ${fmtPct((100 * d3.sum(nac, n => n.persones)) / sDarrer.estrangers)}: la resta es reparteix entre moltes altres nacionalitats.`;
    document.getElementById("peu-nac").innerHTML = `<strong>Font:</strong> ${esc(cat.nacionalitats.font)}, 1 de gener de ${nacAny}.`;
  }

  function dibuixaBarres(contId, dades, opcions) {
    const cont = document.getElementById(contId);
    const W = cont.clientWidth;
    const fila = 34, H = dades.length * fila + 8;
    const ampleEtiqueta = Math.min(150, W * 0.36);
    const ampleValor = opcions.ampleValor || 78;
    const x = d3.scaleLinear().domain([0, opcions.max || d3.max(dades, opcions.valor)]).range([0, W - ampleEtiqueta - ampleValor]);

    cont.innerHTML = "";
    const svg = d3.select(cont).append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("width", W).attr("height", H)
      .attr("role", "img").attr("aria-label", opcions.aria);

    const g = svg.selectAll("g").data(dades).join("g").attr("transform", (d, i) => `translate(0,${i * fila + 4})`);
    g.append("text").attr("class", "xf-barra__nom").attr("x", ampleEtiqueta - 10).attr("y", fila / 2).attr("text-anchor", "end")
      .attr("dominant-baseline", "middle").text(d => opcions.nom(d));
    const barres = g.append("rect").attr("class", "xf-barra").attr("x", ampleEtiqueta).attr("y", fila / 2 - 9)
      .attr("height", 18).attr("rx", 3).attr("fill", opcions.color || COLOR_CAT)
      .attr("width", reduit ? d => Math.max(2, x(opcions.valor(d))) : 0);
    if (!reduit) {
      const obs = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        obs.disconnect();
        barres.transition().duration(800).delay((d, i) => i * 50).ease(d3.easeCubicOut).attr("width", d => Math.max(2, x(opcions.valor(d))));
      }, { threshold: 0.2 });
      obs.observe(cont);
    }
    g.append("text").attr("class", "xf-barra__valor").attr("x", d => ampleEtiqueta + x(opcions.valor(d)) + 8).attr("y", fila / 2)
      .attr("dominant-baseline", "middle").text(d => opcions.etiqueta(d));

    if (opcions.referencia !== undefined) {
      const rx = ampleEtiqueta + x(opcions.referencia);
      svg.append("line").attr("class", "xf-referencia").attr("x1", rx).attr("x2", rx).attr("y1", 0).attr("y2", H);
    }

    // Zona sensible a tota la fila
    g.append("rect").attr("x", 0).attr("y", 0).attr("width", W).attr("height", fila).attr("fill", "transparent")
      .on("pointermove pointerdown", (e, d) => mostraTooltip(opcions.tooltip(d), e.clientX, e.clientY))
      .on("pointerleave", amagaTooltip);
  }

  /* ---------- 3. Territori ---------- */

  const comDarrer = com.comarques
    .map(c => ({ nom: c.nom, ...(c.serie[darrer] || {}) }))
    .filter(c => c.pct !== undefined)
    .sort((a, b) => b.pct - a.pct);
  const mes = comDarrer.slice(0, 5), menys = comDarrer.slice(-5).reverse();
  document.getElementById("text-terr").textContent =
    `El ${darrer}, la comarca amb més pes de població estrangera és ${mes[0].nom} (${fmtPct(mes[0].pct)}) i la que en té menys és ${menys[0].nom} (${fmtPct(menys[0].pct)}). ` +
    `La mitjana de Catalunya és del ${fmtPct(sDarrer.pct)}.`;
  document.getElementById("peu-terr").innerHTML =
    `La línia vertical marca la mitjana de Catalunya (${fmtPct(sDarrer.pct)}). <strong>Font:</strong> ${esc(fontCens)}, 1 de gener de ${darrer}.`;

  /* ---------- 4. Pes demogràfic ---------- */

  const pes = [
    { titol: "Catalunya", sub: "població de nacionalitat estrangera", pct: sDarrer.pct, color: COLOR_CAT, font: fontCens, any: `1 de gener de ${darrer}` },
    esp && { titol: "Espanya", sub: "població de nacionalitat estrangera", pct: esp.pct, color: COLOR_ESP, font: cat.espanya.font, any: `1 de gener de ${darrer}` },
    nascuts && { titol: "Catalunya", sub: "població nascuda a l'estranger", pct: nascuts.pct, color: COLOR_CAT, font: cat.nascuts_estranger.font, any: `1 de gener de ${darrer}` },
    naix && { titol: "Catalunya", sub: `nadons de mare estrangera (${darrer})`, pct: naix.pct_mare_estrangera, color: COLOR_CAT, font: naix.font || cat.naixements.font, any: String(darrer) }
  ].filter(Boolean);
  document.getElementById("pes").innerHTML = pes.map(p => `
    <div class="xf-pes__fila">
      <div class="xf-pes__cap"><strong>${esc(p.titol)}</strong> · ${esc(p.sub)}</div>
      <div class="xf-pes__barra" role="img" aria-label="${esc(p.titol)}: ${fmtPct(p.pct)} ${esc(p.sub)}">
        <span style="--w:${p.pct}%; background:${p.color}"></span>
      </div>
      <div class="xf-pes__valor">${fmtPct(p.pct)}</div>
      ${htmlFont(p.font, p.any)}
    </div>`).join("");
  document.getElementById("peu-pes").textContent = naix
    ? `Hi ha més nadons de mare estrangera (${fmtPct(naix.pct_mare_estrangera)}) que població estrangera (${fmtPct(sDarrer.pct)}) sobretot perquè la població estrangera és més jove: hi ha moltes dones estrangeres en edat de tenir fills.`
    : "";

  /* ---------- Dibuix (i redibuix en canviar la mida) ---------- */

  function dibuixaTot() {
    dibuixaEvolucio();
    if (nac.length) {
      dibuixaBarres("g-nac", nac, {
        valor: d => d.persones, nom: d => d.pais, etiqueta: d => fmtNum(d.persones),
        aria: `Gràfic de barres: les deu nacionalitats estrangeres més nombroses a Catalunya el ${nacAny}`,
        tooltip: d => `<strong>${esc(d.pais)}</strong><span>${fmtNum(d.persones)} persones</span><span>${fmtPct((100 * d.persones) / sDarrer.estrangers)} de la població estrangera</span>`
      });
    }
    const maxPct = Math.max(mes[0].pct, sDarrer.pct) * 1.05;
    const opcTerr = {
      valor: d => d.pct, nom: d => d.nom, etiqueta: d => fmtPct(d.pct), max: maxPct, referencia: sDarrer.pct, ampleValor: 56,
      tooltip: d => `<strong>${esc(d.nom)}</strong><span>${fmtPct(d.pct)} de població estrangera</span><span>${fmtNum(d.estrangers)} de ${fmtNum(d.total)} habitants</span>`
    };
    dibuixaBarres("g-mes", mes, { ...opcTerr, aria: "Les cinc comarques amb més percentatge de població estrangera" });
    dibuixaBarres("g-menys", menys, { ...opcTerr, color: "#6fa2a2", aria: "Les cinc comarques amb menys percentatge de població estrangera" });
  }
  dibuixaTot();
  let ampleAnterior = document.body.clientWidth;
  window.addEventListener("resize", () => {
    if (document.body.clientWidth === ampleAnterior) return;
    ampleAnterior = document.body.clientWidth;
    clearTimeout(window.__xfResize);
    window.__xfResize = setTimeout(dibuixaTot, 150);
  });

  /* ---------- Notes ---------- */

  document.getElementById("xf-notes").innerHTML = [
    "Població estrangera vol dir persones amb una nacionalitat que no és l'espanyola. Nascuts a l'estranger inclou també qui ja té la nacionalitat espanyola.",
    `Fonts de Catalunya: ${Object.entries(cat.fonts).map(([a, f]) => `${f} (${a.replace("-", "–")})`).join("; ")}.`,
    cat.avis_serie,
    cat.espanya ? `Espanya: ${cat.espanya.font}. ${cat.espanya.nota}` : "",
    cat.naixements ? `${cat.naixements.font}. ${cat.naixements.nota}` : "",
    `Dades descarregades el ${cat.descarregat}.`
  ].filter(Boolean).map(n => `<li>${esc(n)}</li>`).join("");
})();

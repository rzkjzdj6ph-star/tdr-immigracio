/* ==========================================================
   linia-temps.js — línia del temps 2000–avui.
   Dades: data/catalunya-serie.json i data/esdeveniments.json
   ========================================================== */

(async function () {
  const CATEGORIES = {
    llei:     { nom: "Lleis",    color: "#2f6f73" },
    economia: { nom: "Economia", color: "#c08a2e" },
    societat: { nom: "Societat", color: "#6d7fa8" },
    politica: { nom: "Política", color: "#9a5b6b" },
    dades:    { nom: "Dades",    color: "#6b7580" }
  };
  const ANY_CANVI_FONT = 2021;
  const PCT_MAX_BARRA = 22;   // la barra més alta (18,7%) queda a ~85%

  const [serieJSON, fetsJSON] = await Promise.all([
    carregaJSON("data/catalunya-serie.json"),
    carregaJSON("data/esdeveniments.json")
  ]);
  if (!serieJSON || !fetsJSON) return;

  const serie = serieJSON.serie;
  const fets = (fetsJSON.esdeveniments || []).filter(f => Number.isFinite(+f.any));
  const anysDades = Object.keys(serie).map(Number);
  const anysFets = fets.map(f => +f.any);
  const anys = d3range(Math.min(...anysDades, ...anysFets), Math.max(...anysDades, ...anysFets));

  const pista = document.getElementById("lt-pista");
  const elAny = document.getElementById("lt-any");
  const elXifres = document.getElementById("lt-xifres");
  const elFets = document.getElementById("lt-fets");
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = null;

  /* ---------- Pista d'anys ---------- */

  pista.innerHTML = anys.map(a => {
    const d = serie[a];
    const alt = d ? Math.max(3, Math.min(100, (d.pct / PCT_MAX_BARRA) * 100)) : 0;
    const punts = fets.filter(f => +f.any === a)
      .map(f => `<i style="background:${(CATEGORIES[f.categoria] || CATEGORIES.dades).color}"></i>`).join("");
    return `
      <li role="presentation">
        <button type="button" role="tab" class="lt-any${d ? "" : " lt-any--sense"}" data-any="${a}"
                aria-selected="false" aria-label="${a}${d ? ": " + fmtPct(d.pct) + " de població estrangera" : ": sense dades"}">
          <span class="lt-any__punts">${punts}</span>
          <span class="lt-any__barra"><span style="height:${alt}%"></span></span>
          <span class="lt-any__num">${a % 5 === 0 || a === anys[anys.length - 1] ? a : "’" + String(a).slice(2)}</span>
        </button>
      </li>`;
  }).join("");

  pista.addEventListener("click", e => {
    const b = e.target.closest("[data-any]");
    if (b) tria(+b.dataset.any);
  });
  pista.addEventListener("keydown", e => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const i = anys.indexOf(actual);
    const nou = e.key === "Home" ? 0 : e.key === "End" ? anys.length - 1 : i + (e.key === "ArrowRight" ? 1 : -1);
    if (anys[nou] !== undefined) { tria(anys[nou]); pista.querySelector(`[data-any="${anys[nou]}"]`).focus(); }
  });
  document.querySelectorAll(".lt-fletxa").forEach(b => b.addEventListener("click", () => {
    const i = anys.indexOf(actual) + +b.dataset.pas;
    if (anys[i] !== undefined) tria(anys[i]);
  }));

  /* ---------- Llegenda de categories ---------- */

  const usades = [...new Set(fets.map(f => f.categoria))];
  document.getElementById("lt-categories").innerHTML = Object.entries(CATEGORIES)
    .filter(([k]) => usades.includes(k))
    .map(([, c]) => `<li><i style="background:${c.color}"></i>${c.nom}</li>`).join("");

  /* ---------- Detall d'un any ---------- */

  function tria(any, desplaca = true) {
    actual = any;
    elAny.textContent = any;
    history.replaceState(null, "", `#${any}`);

    pista.querySelectorAll("[data-any]").forEach(b => {
      const sel = +b.dataset.any === any;
      b.setAttribute("aria-selected", String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (sel && desplaca) {
        const marc = pista.parentElement;
        const centre = b.offsetLeft + b.offsetWidth / 2 - marc.clientWidth / 2;
        marc.scrollTo({ left: centre, behavior: reduit ? "auto" : "smooth" });
      }
    });
    document.querySelector('[data-pas="-1"]').disabled = any === anys[0];
    document.querySelector('[data-pas="1"]').disabled = any === anys[anys.length - 1];

    pintaXifres(any);
    pintaFets(any);
  }

  function pintaXifres(any) {
    const d = serie[any];
    const ant = serie[any - 1];
    if (!d) {
      elXifres.innerHTML = `
        <div class="lt-xifra-gran"><span class="pendent">PENDENT</span></div>
        <p class="lt-xifres__sub">L'Idescat encara no ha publicat la població a 1 de gener de ${any} (darrera consulta: ${esc(serieJSON.descarregat)}). Quan surti, torna a executar <code>eines/descarrega_dades.py</code>.</p>`;
      return;
    }
    let canvi = "";
    if (ant) {
      const dif = d.estrangers - ant.estrangers;
      const difPct = (100 * dif) / ant.estrangers;
      const punts = d.pct - ant.pct;
      canvi = `
        <div class="lt-canvi ${dif >= 0 ? "puja" : "baixa"}">
          <p class="lt-canvi__titol">Respecte a l'1 de gener de ${any - 1}</p>
          <p><strong>${fmtSigne(dif)}</strong> persones estrangeres (${fmtSigne(difPct, 1)}%)</p>
          <p><strong>${fmtSigne(punts, 2)}</strong> punts en el pes sobre la població</p>
          <p>Població total: ${fmtSigne(d.total - ant.total)} persones</p>
          ${any === ANY_CANVI_FONT ? `<p class="lt-avis">Atenció: el ${ANY_CANVI_FONT - 1} és padró i el ${ANY_CANVI_FONT} és cens. Aquesta comparació barreja dues fonts.</p>` : ""}
        </div>`;
    }
    elXifres.innerHTML = `
      <p class="lt-xifres__etiqueta">Població de nacionalitat estrangera</p>
      <div class="lt-xifra-gran">${fmtPct(d.pct)}</div>
      <p class="lt-xifres__sub">de la població de Catalunya, a 1 de gener de ${any}</p>
      <dl class="panell__dades">
        <div><dt>Població estrangera</dt><dd>${fmtNum(d.estrangers)}</dd></div>
        <div><dt>Població total</dt><dd>${fmtNum(d.total)}</dd></div>
      </dl>
      ${canvi}
      ${htmlFont(d.font, `1 de gener de ${any}`)}`;
    animaEntrada(elXifres);
  }

  function pintaFets(any) {
    const delAny = fets.filter(f => +f.any === any);
    if (!delAny.length) {
      elFets.innerHTML = `<li class="lt-fet lt-fet--buit">No hi ha cap esdeveniment destacat per a aquest any.</li>`;
      animaEntrada(elFets);
      return;
    }
    elFets.innerHTML = delAny.map(f => {
      const c = CATEGORIES[f.categoria] || CATEGORIES.dades;
      const enllac = f.url && f.url !== "PENDENT"
        ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${textOPendent(f.font)}</a>`
        : `${textOPendent(f.font)}${f.url === "PENDENT" ? ' · enllaç <span class="pendent">PENDENT</span>' : ""}`;
      return `
        <li class="lt-fet" style="--cat:${c.color}">
          <p class="lt-fet__meta"><span class="lt-fet__cat">${c.nom}</span>${f.data ? esc(f.data) + " " + any : ""}</p>
          <h3 class="lt-fet__titol">${textOPendent(f.titol)}</h3>
          <p class="lt-fet__text">${textOPendent(f.text)}</p>
          <p class="lt-fet__font"><strong>Font:</strong> ${enllac}</p>
        </li>`;
    }).join("");
    animaEntrada(elFets);
  }

  function animaEntrada(el) {
    if (reduit) return;
    el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
  }

  /* ---------- Notes ---------- */

  document.getElementById("lt-notes").innerHTML = [
    "Les xifres de població són a 1 de gener de cada any.",
    serieJSON.definicio,
    ...Object.entries(serieJSON.fonts).map(([a, f]) => `${a.replace("-", "–")}: ${f}.`),
    serieJSON.avis_serie,
    "Una part dels canvis no es deu a arribades o sortides, sinó a persones que obtenen la nacionalitat espanyola i deixen de comptar com a estrangeres.",
    "Els esdeveniments són context: el fet que passin el mateix any que un canvi en les xifres no vol dir que en siguin l'única causa."
  ].filter(Boolean).map(n => `<li>${esc(n)}</li>`).join("");

  /* ---------- Inici ---------- */

  const delHash = +location.hash.slice(1);
  tria(anys.includes(delHash) ? delHash : Math.max(...anysDades), false);
  requestAnimationFrame(() => tria(actual, true));
  window.addEventListener("hashchange", () => {
    const a = +location.hash.slice(1);
    if (anys.includes(a) && a !== actual) tria(a);
  });

  function d3range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }
})();

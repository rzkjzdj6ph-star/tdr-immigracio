/* ==========================================================
   mites.js — targetes desplegables de data/mites.json
   Cada targeta es pot obrir directament amb #id (mites.html#sanitat).
   ========================================================== */

(async function () {
  const dades = await carregaJSON("data/mites.json");
  if (!dades) return;

  const V = dades.veredictes;
  const TIPUS = { oficial: "font oficial", estudi: "estudi", premsa: "premsa", filtrat: "informe filtrat" };
  const llista = document.getElementById("mt-llista");
  const llegenda = document.getElementById("mt-llegenda");
  let filtre = null;

  // Llegenda/filtre de veredictes, amb el recompte de cada un
  const recompte = k => dades.mites.filter(m => m.veredicte === k).length;
  llegenda.innerHTML =
    `<button type="button" class="mt-filtre" aria-pressed="true" data-v="">Tots <span>${dades.mites.length}</span></button>` +
    Object.entries(V).filter(([k]) => recompte(k)).map(([k, v]) =>
      `<button type="button" class="mt-filtre" aria-pressed="false" data-v="${k}" title="${esc(v.descripcio)}">
         <i class="mt-punt mt-punt--${k}" aria-hidden="true"></i>${esc(v.etiqueta)} <span>${recompte(k)}</span>
       </button>`).join("");
  llegenda.addEventListener("click", e => {
    const b = e.target.closest(".mt-filtre");
    if (!b) return;
    filtre = b.dataset.v || null;
    llegenda.querySelectorAll(".mt-filtre").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    llista.querySelectorAll(".mt-targeta").forEach(t => { t.hidden = filtre && t.dataset.v !== filtre; });
  });

  const enllacFont = d => {
    const font = htmlFont(d.font, d.any);
    if (!d.url) return font;
    if (d.url === "PENDENT") return font + ` <span class="mt-enllac">Enllaç: <span class="pendent">PENDENT</span></span>`;
    return font + ` <a class="mt-enllac" href="${esc(d.url)}" target="_blank" rel="noopener">Veure la font ↗</a>`;
  };

  llista.innerHTML = dades.mites.map((m, i) => {
    const v = V[m.veredicte] || { etiqueta: "PENDENT", descripcio: "" };
    return `
    <article class="mt-targeta mt-targeta--${m.veredicte} revela" id="${esc(m.id)}" data-v="${esc(m.veredicte)}">
      <h2 class="mt-cap">
        <button type="button" aria-expanded="false" aria-controls="cos-${esc(m.id)}">
          <span class="mt-num">${String(i + 1).padStart(2, "0")}</span>
          <span class="mt-afirmacio">${esc(m.afirmacio)}</span>
          <span class="mt-veredicte mt-veredicte--${m.veredicte}">${esc(v.etiqueta)}</span>
          <span class="mt-obre" aria-hidden="true"></span>
        </button>
      </h2>
      <div class="mt-cos" id="cos-${esc(m.id)}" hidden>
        <p class="mt-resum">${textOPendent(m.resum)}</p>

        <h3 class="mt-sub">Què diuen les dades</h3>
        <ul class="mt-dades">
          ${m.dades.map(d => `
            <li class="mt-dada">
              <p class="mt-dada__xifra">${textOPendent(d.xifra)}</p>
              <p class="mt-dada__text">${textOPendent(d.text)}</p>
              <p class="mt-dada__font">${d.tipus ? `<span class="mt-tipus mt-tipus--${d.tipus}">${TIPUS[d.tipus] || d.tipus}</span>` : ""}${enllacFont(d)}</p>
            </li>`).join("")}
        </ul>

        ${m.context?.length ? `
        <h3 class="mt-sub">Context per entendre-ho</h3>
        <ul class="mt-text">${m.context.map(c => `<li>${textOPendent(c)}</li>`).join("")}</ul>` : ""}

        ${m.limitacions?.length ? `
        <div class="mt-limitacions">
          <h3 class="mt-sub">Limitacions: què no sabem</h3>
          <ul class="mt-text">${m.limitacions.map(c => `<li>${textOPendent(c)}</li>`).join("")}</ul>
        </div>` : ""}

        <p class="mt-peu">Veredicte: <strong>${esc(v.etiqueta)}</strong>. ${esc(v.descripcio)}${m.apartat_tdr ? ` S'analitza a l'apartat ${esc(m.apartat_tdr)} del treball.` : ""}</p>
      </div>
    </article>`;
  }).join("");

  function obre(targeta, obrir, focus = false) {
    const boto = targeta.querySelector(".mt-cap button");
    const cos = targeta.querySelector(".mt-cos");
    boto.setAttribute("aria-expanded", String(obrir));
    cos.hidden = !obrir;
    targeta.classList.toggle("obert", obrir);
    if (obrir) history.replaceState(null, "", "#" + targeta.id);
    if (focus) targeta.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  llista.addEventListener("click", e => {
    const boto = e.target.closest(".mt-cap button");
    if (!boto) return;
    const t = boto.closest(".mt-targeta");
    obre(t, boto.getAttribute("aria-expanded") !== "true");
  });

  activaRevela(llista);

  const obreHash = () => {
    const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t && t.classList.contains("mt-targeta")) { t.classList.add("visible"); obre(t, true, true); }
  };
  obreHash();
  window.addEventListener("hashchange", obreHash);
})();

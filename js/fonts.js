/* ==========================================================
   fonts.js — referències APA 7 de data/fonts.json, agrupades,
   amb filtre per secció de la web, cerca i botó de copiar.
   Estat a l'adreça: fonts.html#mites filtra per aquesta secció.
   ========================================================== */

(async function () {
  const dades = await carregaJSON("data/fonts.json");
  if (!dades) return;

  const nomSeccio = Object.fromEntries(SECCIONS.map(s => [s.id, s.titol]));
  const hrefSeccio = Object.fromEntries(SECCIONS.map(s => [s.id, s.href]));
  const totes = dades.grups.flatMap(g => g.fonts.map(f => ({ ...f, grup: g.id })));

  // *cursiva* -> <em>; l'URL final es converteix en enllaç; PENDENT es marca
  function htmlAPA(f) {
    let h = esc(f.apa).replace(/\*([^*]+)\*/g, "<em>$1</em>");
    if (f.url) {
      const u = esc(f.url);
      h = h.endsWith(u)
        ? h.slice(0, -u.length) + `<a href="${u}" target="_blank" rel="noopener">${u}</a>`
        : h;
    }
    return h.replace(/PENDENT/g, '<span class="pendent">PENDENT</span>');
  }
  const textPla = f => f.apa.replace(/\*/g, "");

  document.getElementById("fn-treball").innerHTML =
    htmlAPA({ apa: dades.treball }) +
    ` <button type="button" class="fn-copia" data-text="${esc(dades.treball.replace(/\*/g, ""))}">Copia</button>`;

  // Filtres per secció
  const seccionsUsades = SECCIONS.map(s => s.id).filter(id => totes.some(f => f.on.includes(id)));
  const filtres = document.getElementById("fn-filtres");
  filtres.innerHTML =
    `<button type="button" class="mt-filtre" aria-pressed="true" data-s="">Totes <span>${totes.length}</span></button>` +
    seccionsUsades.map(id => `<button type="button" class="mt-filtre" aria-pressed="false" data-s="${id}">
      ${esc(nomSeccio[id])} <span>${totes.filter(f => f.on.includes(id)).length}</span></button>`).join("");

  let seccio = seccionsUsades.includes(location.hash.slice(1)) ? location.hash.slice(1) : "";
  let cerca = "";
  const normal = t => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  function pinta() {
    filtres.querySelectorAll(".mt-filtre").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.s === seccio)));
    const q = normal(cerca.trim());
    const passa = f => (!seccio || f.on.includes(seccio)) && (!q || normal(f.apa + " " + f.url).includes(q));
    let n = 0;
    document.getElementById("fn-llista").innerHTML = dades.grups.map(g => {
      const fonts = g.fonts.filter(passa);
      n += fonts.length;
      if (!fonts.length) return "";
      return `<section class="fn-grup" aria-labelledby="fn-g-${g.id}">
        <h2 class="fn-grup__titol" id="fn-g-${g.id}">${esc(g.titol)} <span>${fonts.length}</span></h2>
        <ol class="fn-refs">${fonts.map(f => `
          <li class="fn-ref${f.pendent ? " fn-ref--pendent" : ""}">
            <p class="fn-apa">${htmlAPA(f)}</p>
            ${f.pendent ? `<p class="fn-falta">${esc(f.pendent)}</p>` : ""}
            <p class="fn-on"><span>Es fa servir a: ${f.on.map(id => `<a href="${hrefSeccio[id]}">${esc(nomSeccio[id])}</a>`).join(", ")}</span>
              ${f.pendent ? "" : `<button type="button" class="fn-copia" data-text="${esc(textPla(f))}">Copia</button>`}</p>
          </li>`).join("")}
        </ol></section>`;
    }).join("") || `<p class="fn-buit">Cap font coincideix amb la cerca.</p>`;
    const pendents = totes.filter(f => f.pendent && passa(f)).length;
    document.getElementById("fn-recompte").textContent =
      `${n} ${n === 1 ? "font" : "fonts"}${seccio ? ` a «${nomSeccio[seccio]}»` : ""}` +
      (pendents ? ` · ${pendents} amb dades pendents` : "");
  }

  filtres.addEventListener("click", e => {
    const b = e.target.closest(".mt-filtre");
    if (!b) return;
    seccio = b.dataset.s;
    history.replaceState(null, "", seccio ? `#${seccio}` : location.pathname);
    pinta();
  });
  document.getElementById("fn-cerca").addEventListener("input", e => { cerca = e.target.value; pinta(); });
  window.addEventListener("hashchange", () => {
    const h = location.hash.slice(1);
    seccio = seccionsUsades.includes(h) ? h : "";
    pinta();
  });

  // Copiar una referència (text sense format)
  document.addEventListener("click", async e => {
    const b = e.target.closest(".fn-copia");
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.text);
      b.textContent = "Copiada ✓";
    } catch {
      b.textContent = "No s'ha pogut copiar";
    }
    setTimeout(() => { b.textContent = "Copia"; }, 1800);
  });

  pinta();
})();

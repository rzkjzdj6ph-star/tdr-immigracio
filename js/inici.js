/* Portada: omple els textos des de data/inici.json, la figura de punts i les targetes. */

(async function () {
  pintaTargetes();

  const dades = await carregaJSON("data/inici.json");
  if (!dades) return;

  document.querySelectorAll("[data-camp]").forEach(el => {
    const valor = dades[el.dataset.camp];
    el.innerHTML = textOPendent(valor);
  });
  document.querySelectorAll("[data-camp-llista]").forEach(el => {
    const llista = dades[el.dataset.campLlista] || [];
    el.innerHTML = llista.length ? llista.map(p => `<p>${esc(p)}</p>`).join("") : `<p>${textOPendent("")}</p>`;
  });

  muntaPunts(dades.xifres_portada || [], dades.poblacio_total);
})();

function pintaTargetes() {
  const ol = document.getElementById("targetes");
  ol.innerHTML = SECCIONS.slice(1).map((s, i) => `
    <li class="revela" style="transition-delay:${(i % 3) * 60}ms">
      <a class="targeta" href="${s.href}">
        <span class="targeta__num">${String(i + 2).padStart(2, "0")}</span>
        <span class="targeta__titol">${s.titol}</span>
        <p class="targeta__desc">${s.desc}</p>
        <span class="targeta__fletxa">Entra</span>
      </a>
    </li>`).join("");
  activaRevela(ol);
}

function muntaPunts(xifres, poblacioTotal) {
  const figura = document.querySelector(".punts");
  if (!xifres.length) { figura.hidden = true; return; }

  const pestanyes = figura.querySelector(".punts__pestanyes");
  const graella = figura.querySelector(".punts__graella");
  const num = document.getElementById("punts-num");
  const text = document.getElementById("punts-text");
  const nota = document.getElementById("punts-nota");

  graella.innerHTML = "<span></span>".repeat(100);
  const punts = [...graella.children];
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;

  pestanyes.innerHTML = xifres.map((x, i) =>
    `<button type="button" role="tab" aria-selected="${i === 0}" data-i="${i}">${esc(x.pestanya)}</button>`).join("");

  let valorActual = 0;
  let animacio;

  function mostra(i) {
    const x = xifres[i];
    pestanyes.querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", String(+b.dataset.i === i)));

    const encesos = Math.round(x.percentatge);
    punts.forEach((p, j) => {
      p.style.transitionDelay = reduit ? "0ms" : `${j * 6}ms`;
      p.classList.toggle("actiu", j < encesos);
    });

    // Xifra que compta fins al valor (o hi salta, si l'usuari ha demanat menys moviment)
    cancelAnimationFrame(animacio);
    const inici = valorActual, fi = x.percentatge, durada = reduit ? 0 : 700, t0 = performance.now();
    const pas = ara => {
      const t = durada ? Math.min(1, (ara - t0) / durada) : 1;
      const suau = 1 - Math.pow(1 - t, 3);
      valorActual = inici + (fi - inici) * suau;
      num.textContent = fmtPct(valorActual, 1);
      if (t < 1) animacio = requestAnimationFrame(pas);
    };
    animacio = requestAnimationFrame(pas);

    text.innerHTML = `<strong>${fmtNum(encesos)}</strong> ${esc(x.text)} <span class="visualment-amagat">(${fmtPct(x.percentatge)}, ${fmtNum(x.persones)} persones)</span>`;
    nota.innerHTML = `Cada punt és l'1% de la població (${fmtNum(poblacioTotal)} habitants). ${fmtNum(x.persones)} persones.${htmlFont(x.font, x.any)}`;
  }

  pestanyes.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) mostra(+b.dataset.i);
  });
  pestanyes.addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const botons = [...pestanyes.querySelectorAll("button")];
    const actual = botons.findIndex(b => b.getAttribute("aria-selected") === "true");
    const seguent = (actual + (e.key === "ArrowRight" ? 1 : -1) + botons.length) % botons.length;
    botons[seguent].focus();
    mostra(seguent);
  });

  // Comença quan la figura entra a la pantalla
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { mostra(0); obs.disconnect(); }
    }, { threshold: 0.3 });
    obs.observe(figura);
  } else {
    mostra(0);
  }
}

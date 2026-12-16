/* ==========================================================
   comu.js — codi compartit per totes les pàgines:
   menú, peu, càrrega de JSON, format de números i animacions.
   ========================================================== */

/* Seccions del menú. Per canviar un nom o una descripció, edita-ho aquí. */
const SECCIONS = [
  { id: "inici",       href: "index.html",       titol: "Inici",                 desc: "Presentació del treball." },
  { id: "mapa",        href: "mapa.html",        titol: "Mapa",                  desc: "Percentatge de població estrangera a cada comarca i municipi." },
  { id: "linia-temps", href: "linia-temps.html", titol: "Línia del temps",       desc: "Del 2000 fins avui, any per any, amb els fets que ho expliquen." },
  { id: "xifres",      href: "xifres.html",      titol: "Catalunya en xifres",   desc: "Les dades principals en una infografia." },
  { id: "comparador",  href: "comparador.html",  titol: "Comparador",            desc: "Tria dos anys, dues comarques o dues nacionalitats i compara-les." },
  { id: "mites",       href: "mites.html",       titol: "Mites i dades",         desc: "Afirmacions habituals contrastades amb dades oficials." },
  { id: "reportatge",  href: "reportatge.html",  titol: "Reportatge fotogràfic", desc: "Comerços, barris, mercats i espais públics." },
  { id: "entrevistes", href: "entrevistes.html", titol: "Entrevistes",           desc: "Dues veus sobre la immigració, en vídeo i transcrites." },
  { id: "documental",  href: "documental.html",  titol: "Documental",            desc: "El treball en un curt de menys de 3 minuts." },
  { id: "fonts",       href: "fonts.html",       titol: "Fonts",                 desc: "D'on surten totes les dades d'aquesta web." }
];

const TITOL_CURT = "Immigració a Catalunya";

/* ---------- Format de números en català ---------- */

/** 1522819 → "1.522.819"; 18.74 (decimals=1) → "18,7" */
function fmtNum(n, decimals = 0) {
  if (n === null || n === undefined || n === "PENDENT" || Number.isNaN(Number(n))) return "PENDENT";
  const fixed = Math.abs(Number(n)).toFixed(decimals);
  const [enter, dec] = fixed.split(".");
  const ambPunts = enter.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (Number(n) < 0 ? "−" : "") + ambPunts + (dec ? "," + dec : "");
}
function fmtPct(n, decimals = 1) {
  const t = fmtNum(n, decimals);
  return t === "PENDENT" ? t : t + "%";
}
function fmtSigne(n, decimals = 0) {
  const t = fmtNum(n, decimals);
  return t === "PENDENT" || Number(n) < 0 ? t : "+" + t;
}

/* ---------- Càrrega de dades ---------- */

async function carregaJSON(ruta) {
  try {
    const resposta = await fetch(ruta, { cache: "no-cache" });
    if (!resposta.ok) throw new Error(`${resposta.status} ${resposta.statusText}`);
    return await resposta.json();
  } catch (e) {
    console.warn(`No s'ha pogut carregar ${ruta}:`, e.message);
    const avis = location.protocol === "file:"
      ? "Has obert la pàgina fent doble clic. Els navegadors no deixen llegir els fitxers de dades així: obre-la amb un servidor local (mira el README) o des de GitHub Pages."
      : `No s'ha pogut llegir el fitxer <code>${ruta}</code>. Comprova que existeix i que el JSON no té errors (una coma de més, unes cometes sense tancar...).`;
    document.querySelectorAll("[data-error-dades]").forEach(el => {
      el.innerHTML = `<p class="error-dades">${avis}</p>`;
    });
    return null;
  }
}

/** Text segur per inserir dins d'HTML */
function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Retorna el text o una etiqueta PENDENT si està buit */
function textOPendent(text) {
  if (!text || text === "PENDENT") return '<span class="pendent">PENDENT</span>';
  // Si "PENDENT" surt enmig d'un text, també el marquem
  return esc(text).replace(/PENDENT/g, '<span class="pendent">PENDENT</span>');
}

/** Línia de font: "Idescat, 2025" */
function htmlFont(font, any) {
  const parts = [font, any].filter(Boolean).map(esc);
  return `<span class="font-dada">${parts.length ? parts.join(", ") : "PENDENT"}</span>`;
}

/* ---------- Capçalera, menú i peu ---------- */

/* Vídeo: YouTube (watch, youtu.be, shorts, embed) o fitxer MP4. Retorna "" si no hi ha URL. */
function idYouTube(url) {
  const m = String(url).match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}
function htmlVideo(url, titol = "Vídeo", portada = "") {
  if (!url) return "";
  const id = idYouTube(url);
  if (id) {
    return `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(titol)}"
      loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  }
  return `<div class="video"><video controls preload="metadata" playsinline ${portada ? `poster="${esc(portada)}"` : ""} src="${esc(url)}">
    El teu navegador no pot reproduir aquest vídeo. <a href="${esc(url)}">Descarrega'l</a>.</video></div>${BOTO_PANTALLA}`;
}

// Botó «Pantalla completa» per als vídeos MP4 (funciona també a l'iPhone).
const BOTO_PANTALLA = `<button type="button" class="boto-pantalla"><span aria-hidden="true">⛶</span> Mira-ho a pantalla completa</button>`;
function pantallaCompleta(video) {
  if (!video) return;
  const p = video.requestFullscreen?.() || video.webkitRequestFullscreen?.();
  if (p && p.catch) p.catch(() => video.webkitEnterFullscreen?.());
  else if (!video.requestFullscreen && !video.webkitRequestFullscreen) video.webkitEnterFullscreen?.();
  video.play?.();
}
document.addEventListener("click", e => {
  const b = e.target.closest(".boto-pantalla");
  if (!b) return;
  const caixa = b.previousElementSibling;
  pantallaCompleta(caixa && caixa.querySelector("video"));
});
function dataLlarga(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return iso || "";
  const mesos = ["de gener", "de febrer", "de març", "d'abril", "de maig", "de juny", "de juliol", "d'agost", "de setembre", "d'octubre", "de novembre", "de desembre"];
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} ${mesos[m - 1]} de ${a}`;
}

function muntaCapcalera() {
  const actual = document.body.dataset.seccio || "inici";
  const items = SECCIONS.map((s, i) => `
      <li><a href="${s.href}"${s.id === actual ? ' aria-current="page"' : ""}>
        <span class="num">${String(i + 1).padStart(2, "0")}</span>${s.titol}</a></li>`).join("");

  const capcalera = document.createElement("header");
  capcalera.className = "capcalera";
  capcalera.innerHTML = `
    <div class="contenidor capcalera__interior">
      <a class="marca" href="index.html"><span class="marca__punt" aria-hidden="true"></span>${TITOL_CURT}</a>
      <button class="boto-menu" type="button" aria-expanded="false" aria-controls="menu-principal">
        <span class="boto-menu__icona" aria-hidden="true"></span>Menú
      </button>
      <nav class="menu" id="menu-principal" aria-label="Seccions">
        <ol>${items}</ol>
      </nav>
    </div>`;

  const salta = document.createElement("a");
  salta.className = "salta-contingut";
  salta.href = "#contingut";
  salta.textContent = "Salta al contingut";

  document.body.prepend(capcalera);
  document.body.prepend(salta);

  const boto = capcalera.querySelector(".boto-menu");
  const menu = capcalera.querySelector(".menu");
  const tanca = () => {
    boto.setAttribute("aria-expanded", "false");
    menu.classList.remove("obert");
    document.body.classList.remove("menu-obert");
  };
  boto.addEventListener("click", () => {
    const obert = boto.getAttribute("aria-expanded") === "true";
    if (obert) { tanca(); return; }
    boto.setAttribute("aria-expanded", "true");
    menu.classList.add("obert");
    document.body.classList.add("menu-obert");
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") tanca(); });
  menu.addEventListener("click", e => { if (e.target.closest("a")) tanca(); });
}

function muntaPeu() {
  const peu = document.createElement("footer");
  peu.className = "peu";
  peu.innerHTML = `
    <div class="contenidor peu__interior">
      <p>Web complementària del treball de recerca <em>L'impacte de la immigració a Catalunya</em>.</p>
      <p><a href="fonts.html">Fonts de les dades</a></p>
    </div>`;
  document.body.append(peu);
}

/* ---------- Animacions suaus en fer scroll ---------- */

function activaRevela(arrel = document) {
  const elements = arrel.querySelectorAll(".revela:not(.visible)");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.forEach(el => el.classList.add("visible"));
    return;
  }
  const obs = new IntersectionObserver(entrades => {
    entrades.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("visible"); obs.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  elements.forEach(el => obs.observe(el));
}

document.addEventListener("DOMContentLoaded", () => {
  muntaCapcalera();
  muntaPeu();
  activaRevela();
});

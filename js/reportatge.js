/* ==========================================================
   reportatge.js — galeria i visor a pantalla completa.
   Dades: data/reportatge.json. Imatges: img/reportatge/.
   Cada foto es pot obrir directament amb #foto-03 (nom del fitxer sense extensió).
   ========================================================== */

(async function () {
  const dades = await carregaJSON("data/reportatge.json");
  if (!dades) return;

  const fotos = dades.fotos || [];
  const ruta = f => `img/reportatge/${encodeURIComponent(f.fitxer)}`;
  const idDe = f => f.fitxer.replace(/\.[^.]+$/, "");
  // Fotos pròpies amb persones identificables sense permís: sempre difuminades
  const senseConsentiment = f => f.origen !== "premsa" && f.persones_identificables === true && f.consentiment !== true;
  // Fotos sensibles: difuminades fins que la persona decideix veure-les
  const vistes = new Set();
  const amagada = f => senseConsentiment(f) || (f.sensible && !vistes.has(f.fitxer));

  document.getElementById("rp-intro").innerHTML = textOPendent(dades.introduccio);

  /* ---------- Galeria ---------- */

  const galeria = document.getElementById("rp-galeria");
  if (!fotos.length) {
    galeria.outerHTML = `<div class="properament"><strong>Pròximament</strong>Encara no hi ha fotos.</div>`;
    return;
  }

  galeria.innerHTML = fotos.map((f, i) => `
    <li class="rp-item revela" data-tema="${esc(f.tema || "")}">
      <button type="button" class="rp-miniatura${amagada(f) ? " rp-miniatura--amagada" : ""}" data-i="${i}"
              aria-label="Obre la foto ${i + 1}: ${esc(f.titol || f.alt || "")}">
        <img src="${ruta(f)}" alt="${esc(f.alt || "")}" loading="lazy" decoding="async">
        ${senseConsentiment(f) ? `<span class="rp-etiqueta">Pendent de permís</span>` : f.sensible ? `<span class="rp-etiqueta">Contingut sensible</span>` : ""}
      </button>
      <p class="rp-item__titol">${textOPendent(f.titol)}</p>
      <p class="rp-item__lloc">${esc(f.font?.mitja || f.lloc || "")}${f.font?.data && f.font.data !== "PENDENT" ? ` · ${esc(f.font.data)}` : ""}</p>
    </li>`).join("");
  activaRevela(galeria);

  // Si una imatge no es troba, ho diem en lloc de deixar un forat
  galeria.querySelectorAll("img").forEach(img => img.addEventListener("error", () => {
    img.replaceWith(Object.assign(document.createElement("span"), {
      className: "rp-falta", textContent: `No es troba ${decodeURIComponent(img.src.split("/").pop())}`
    }));
  }, { once: true }));

  // Filtre per tema
  const temes = [...new Set(fotos.map(f => f.tema).filter(Boolean))];
  const contTemes = document.getElementById("rp-temes");
  if (temes.length > 1) {
    contTemes.innerHTML = `<button type="button" class="mt-filtre" aria-pressed="true" data-t="">Totes <span>${fotos.length}</span></button>` +
      temes.map(t => `<button type="button" class="mt-filtre" aria-pressed="false" data-t="${esc(t)}">${esc(t[0].toUpperCase() + t.slice(1))} <span>${fotos.filter(f => f.tema === t).length}</span></button>`).join("");
    contTemes.addEventListener("click", e => {
      const b = e.target.closest(".mt-filtre");
      if (!b) return;
      contTemes.querySelectorAll(".mt-filtre").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      galeria.querySelectorAll(".rp-item").forEach(li => { li.hidden = b.dataset.t && li.dataset.tema !== b.dataset.t; });
    });
  } else {
    contTemes.remove();
  }

  /* ---------- Visor ---------- */

  const visor = document.getElementById("rp-visor");
  const img = document.getElementById("rp-v-img");
  let actual = 0;
  let botoOrigen = null;

  const visibles = () => [...galeria.querySelectorAll(".rp-item:not([hidden]) .rp-miniatura")].map(b => +b.dataset.i);

  function mostra(i) {
    const f = fotos[i];
    actual = i;
    const llista = visibles();
    img.src = ruta(f);
    img.alt = f.alt || "";
    img.classList.toggle("rp-difuminada", amagada(f));
    const avis = document.getElementById("rp-v-avis");
    avis.hidden = !amagada(f);
    if (senseConsentiment(f)) {
      avis.innerHTML = "Foto difuminada: hi surten persones identificables i encara no hi ha el seu permís.";
    } else if (f.sensible) {
      avis.innerHTML = `${esc(f.sensible)}<button type="button" class="rp-mostra" id="rp-v-mostra">Mostra la imatge</button>`;
      document.getElementById("rp-v-mostra").addEventListener("click", () => {
        vistes.add(f.fitxer);
        galeria.querySelector(`.rp-miniatura[data-i="${i}"]`)?.classList.remove("rp-miniatura--amagada");
        mostra(i);
        document.getElementById("rp-v-tanca").focus();
      });
    }
    document.getElementById("rp-v-titol").innerHTML = textOPendent(f.titol);
    document.getElementById("rp-v-peu").innerHTML = textOPendent(f.peu);
    const meta = [["Lloc", f.lloc], ["Data", f.data], ["Foto", f.credit || f.autor]]
      .filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${textOPendent(v)}`).join(" · ");
    const font = f.font
      ? `<br>Font: ${esc(f.font.mitja)}, «${textOPendent(f.font.titol)}», ${textOPendent(f.font.data)}. ` +
        (f.font.url && f.font.url !== "PENDENT" ? `<a href="${esc(f.font.url)}" target="_blank" rel="noopener">Veure l'original ↗</a>` : "")
      : "";
    document.getElementById("rp-v-meta").innerHTML = meta + font;
    document.getElementById("rp-v-comptador").textContent = `${llista.indexOf(i) + 1} / ${llista.length}`;
    history.replaceState(null, "", "#" + idDe(f));
  }

  function obre(i) {
    botoOrigen = document.activeElement;
    mostra(i);
    if (!visor.open) visor.showModal();
    document.body.classList.add("sense-scroll");
  }

  function tanca() {
    if (visor.open) visor.close();
  }
  visor.addEventListener("close", () => {
    document.body.classList.remove("sense-scroll");
    history.replaceState(null, "", location.pathname + location.search);
    botoOrigen?.focus?.();
  });

  function pas(d) {
    const llista = visibles();
    const pos = llista.indexOf(actual);
    mostra(llista[(pos + d + llista.length) % llista.length]);
  }

  galeria.addEventListener("click", e => {
    const b = e.target.closest(".rp-miniatura");
    if (b) obre(+b.dataset.i);
  });
  document.getElementById("rp-v-tanca").addEventListener("click", tanca);
  document.getElementById("rp-v-ant").addEventListener("click", () => pas(-1));
  document.getElementById("rp-v-seg").addEventListener("click", () => pas(1));
  visor.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") pas(-1);
    if (e.key === "ArrowRight") pas(1);
  });
  // Clic al fons fosc (fora de la imatge i dels botons) tanca
  document.getElementById("rp-v-escena").addEventListener("click", e => {
    if (e.target.id === "rp-v-escena") tanca();
  });

  // Lliscar amb el dit
  let x0 = null, y0 = null;
  visor.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  visor.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) pas(dx < 0 ? 1 : -1);
    x0 = null;
  });

  // Obrir una foto des de l'adreça (#foto-03)
  const desDeHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const i = fotos.findIndex(f => idDe(f) === id);
    if (i >= 0) obre(i);
  };
  desDeHash();
  window.addEventListener("hashchange", desDeHash);
})();

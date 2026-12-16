/* ==========================================================
   entrevistes.js — fitxes de data/entrevistes.json.
   Una fitxa només es mostra sencera si 'publicar' i
   'permis_publicacio' són true; si no, surt «Pròximament».
   ========================================================== */

const Entrevistes = (() => {
  const ple = v => typeof v === "string" ? v.trim() !== "" : Boolean(v);
  const segons = t => String(t).split(":").map(Number).reduce((acc, n) => acc * 60 + n, 0);
  // Botó «Mira-ho al vídeo (mm:ss)»: només per a vídeos MP4 o àudios propis (no YouTube)
  const salt = (e, inici) => ple(inici) && ((ple(e.video) && !idYouTube(e.video)) || ple(e.audio))
    ? `<button type="button" class="en-salta" data-t="${segons(inici)}">▶ ${ple(e.video) ? "Mira-ho al vídeo" : "Escolta-ho"} (${esc(inici)})</button>`
    : (ple(inici) ? `<span class="en-minut">Minut ${esc(inici)}</span>` : "");
  const inicials = nom => nom.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();

  function capcalera(e) {
    const meta = [e.data && dataLlarga(e.data), e.lloc, e.durada].filter(ple).map(esc).join(" · ");
    const visual = e.publicar && e.permis_publicacio && ple(e.foto)
      ? `<img class="en-foto" src="img/entrevistes/${encodeURIComponent(e.foto)}" alt="" loading="lazy">`
      : `<span class="en-inicials" aria-hidden="true">${esc(inicials(e.nom || "?"))}</span>`;
    return `
      <div class="en-cap">
        ${visual}
        <div>
          <h2 class="en-nom">${esc(e.nom || "PENDENT")}</h2>
          ${ple(e.rol) ? `<p class="en-rol">${esc(e.rol)}</p>` : ""}
          ${meta ? `<p class="en-meta">Entrevista: ${meta}</p>` : ""}
        </div>
      </div>`;
  }

  function properament(e) {
    return `
      <article class="en-fitxa" id="${esc(e.id)}">
        ${capcalera(e)}
        ${ple(e.presentacio) ? `<p class="en-presentacio">${esc(e.presentacio)}</p>` : ""}
        <div class="en-properament"><strong>Pròximament</strong>${
          e.format === "video" ? "Entrevista en vídeo, amb el resum i les idees principals."
          : e.format === "audio" ? "Entrevista en àudio, amb el resum i les idees principals."
          : "Aquí hi haurà el resum i les idees principals de l'entrevista."}</div>
      </article>`;
  }

  function completa(e) {
    const cites = (e.cites || []).filter(c => ple(c.text));
    const preguntes = (e.preguntes || []).filter(p => ple(p.pregunta));
    const contrast = (e.contrast || []).filter(c => ple(c.url));
    const seccio = (titol, html) => html ? `<h3 class="mt-sub">${titol}</h3>${html}` : "";
    return `
      <article class="en-fitxa" id="${esc(e.id)}">
        ${capcalera(e)}
        ${ple(e.presentacio) ? `<p class="en-presentacio">${esc(e.presentacio)}</p>` : ""}
        ${htmlVideo(e.video, `Entrevista a ${e.nom}`, e.portada_video)}
        ${ple(e.audio) ? `<audio controls preload="none" src="${esc(e.audio)}"></audio>` : ""}
        ${seccio("Idees principals", (e.punts_clau || []).filter(ple).length
          ? `<ul class="en-punts">${e.punts_clau.filter(ple).map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : "")}
        ${seccio("Cites destacades", cites.length ? `<div class="en-cites">${cites.map(c => `
          <blockquote class="en-cita"><p>«${esc(c.text)}»</p><footer>${esc(c.context || "")} ${salt(e, c.inici)}</footer></blockquote>`).join("")}</div>` : "")}
        ${seccio("Preguntes i respostes", preguntes.length ? `<p class="en-nota">Les respostes estan resumides. Per a les paraules exactes, mira el moment del vídeo.</p><div class="en-qa">${preguntes.map(p => `
          <details><summary>${esc(p.pregunta)}</summary><p>${esc(p.resposta || "")}</p>${salt(e, p.inici)}</details>`).join("")}</div>` : "")}
        ${seccio("Què diuen les dades", contrast.length ? `<ul class="en-punts">${contrast.map(c =>
          `<li><a href="${esc(c.url)}">${esc(c.text || c.url)}</a></li>`).join("")}</ul>` : "")}
        ${ple(e.transcripcio) ? `<div class="en-enllacos"><a class="boto boto--buit" href="${esc(e.transcripcio)}" target="_blank" rel="noopener">Transcripció completa (PDF)</a></div>` : ""}
      </article>`;
  }

  const fitxa = e => (e.publicar === true && e.permis_publicacio === true ? completa(e) : properament(e));
  return { fitxa };
})();

(async function () {
  const dades = await carregaJSON("data/entrevistes.json");
  if (!dades) return;
  document.getElementById("en-intro").textContent = dades.introduccio || "";
  const llista = document.getElementById("en-llista");
  const entrevistes = dades.entrevistes || [];
  llista.innerHTML = entrevistes.map(Entrevistes.fitxa).join("");
  const capPublicada = !entrevistes.some(e => e.publicar && e.permis_publicacio);
  llista.classList.toggle("en-llista--properament", capPublicada);

  // Saltar al moment del vídeo o de l'àudio de la mateixa fitxa
  llista.addEventListener("click", ev => {
    const b = ev.target.closest(".en-salta");
    if (!b) return;
    const mitja = b.closest(".en-fitxa").querySelector("video, audio");
    if (!mitja) return;
    mitja.currentTime = +b.dataset.t;
    mitja.play?.().catch(() => {});
    mitja.scrollIntoView({ behavior: "smooth", block: "center" });
  });
})();

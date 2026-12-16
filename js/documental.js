/* ==========================================================
   documental.js — reproductor (YouTube o MP4), descripció,
   capítols i crèdits. Dades: data/documental.json.
   ========================================================== */

const Documental = (() => {
  const ple = v => typeof v === "string" ? v.trim() !== "" && v !== "PENDENT" : Boolean(v);

  // "mm:ss" o "hh:mm:ss" -> segons
  const segons = t => String(t).split(":").map(Number).reduce((acc, n) => acc * 60 + n, 0);

  function reproductor(d) {
    const id = idYouTube(d.video);
    if (id) {
      return `<div class="video"><iframe id="dc-iframe" src="https://www.youtube-nocookie.com/embed/${id}?rel=0"
        title="${esc(d.titol)}" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
        <p class="dc-alternatiu"><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Obre el vídeo a YouTube ↗</a></p>`;
    }
    return `<div class="video"><video id="dc-video" controls preload="metadata" playsinline
        ${ple(d.portada) ? `poster="${esc(d.portada)}"` : ""} src="${esc(d.video)}">
        ${ple(d.subtitols) ? `<track kind="subtitles" srclang="ca" label="Català" src="${esc(d.subtitols)}" default>` : ""}
        El teu navegador no pot reproduir aquest vídeo. <a href="${esc(d.video)}">Descarrega'l</a>.
      </video></div>${BOTO_PANTALLA}`;
  }

  function salta(d, t) {
    const video = document.getElementById("dc-video");
    if (video) { video.currentTime = t; video.play?.(); }
    const iframe = document.getElementById("dc-iframe");
    if (iframe) iframe.src = `https://www.youtube-nocookie.com/embed/${idYouTube(d.video)}?rel=0&start=${t}&autoplay=1`;
    document.getElementById("dc-reproductor").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function munta(d) {
    const publicat = d.publicar === true && d.persones_que_hi_surten?.permis_de_totes === true && ple(d.video);

    document.getElementById("dc-titol").innerHTML = ple(d.titol) ? esc(d.titol) : `Documental <span class="pendent">PENDENT</span>`;
    document.getElementById("dc-meta").textContent = [d.durada, d.any].filter(ple).join(" · ");

    document.getElementById("dc-reproductor").innerHTML = publicat ? reproductor(d) : `
      <div class="dc-properament">
        <span class="dc-play" aria-hidden="true"></span>
        <strong>Pròximament</strong>
        <span>El documental es podrà veure aquí quan estigui acabat.</span>
      </div>`;

    document.getElementById("dc-descripcio").innerHTML =
      (d.descripcio || []).map(p => `<p>${textOPendent(p)}</p>`).join("");

    const capitols = (d.capitols || []).filter(c => ple(c.inici) && ple(c.titol));
    document.getElementById("dc-capitols").innerHTML = capitols.length ? `
      <h2 class="mt-sub">Capítols</h2>
      <ol class="dc-capitols">${capitols.map(c => `
        <li>${publicat
          ? `<button type="button" data-t="${segons(c.inici)}"><span>${esc(c.inici)}</span>${esc(c.titol)}</button>`
          : `<span class="dc-cap-text"><span>${esc(c.inici)}</span>${esc(c.titol)}</span>`}</li>`).join("")}
      </ol>` : "";
    document.querySelectorAll(".dc-capitols button").forEach(b =>
      b.addEventListener("click", () => salta(d, +b.dataset.t)));

    const credits = (d.credits || []).map(c => ({ rol: c.rol, noms: (c.noms || []).filter(ple) }));
    document.getElementById("dc-credits").innerHTML = credits.map(c => `
      <div><dt>${esc(c.rol)}</dt><dd>${c.noms.length ? c.noms.map(esc).join("<br>") : '<span class="pendent">PENDENT</span>'}</dd></div>`).join("");
  }

  return { munta };
})();

(async function () {
  const d = await carregaJSON("data/documental.json");
  if (d) Documental.munta(d);
})();

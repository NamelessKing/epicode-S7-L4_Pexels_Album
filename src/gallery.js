/**
 * ═══════════════════════════════════════════════════════════════════════════
 * GALLERY MODULE - Layer di rendering delle card foto
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * RESPONSABILITÀ:
 * - Creare elementi DOM per le card Bootstrap delle foto
 * - Sanitizzare l'input per prevenire XSS (Cross-Site Scripting)
 * - Gestire il layout della galleria (griglia Bootstrap)
 * - Preparare data attributes per l'event delegation
 *
 * PERCHÉ SEPARARE IL RENDERING?
 * - **Single Responsibility**: questo modulo si occupa SOLO di creare HTML
 * - **Riusabilità**: possiamo riusare createCard in altri contesti
 * - **Testabilità**: possiamo testare il rendering senza chiamare API
 * - **Manutenibilità**: cambiamenti al layout delle card isolati qui
 *
 * PATTERN UTILIZZATI:
 * - Template Literals per costruire HTML in modo leggibile
 * - DocumentFragment per performance (batch insert)
 * - Data Attributes per passare info agli event handler (delegation)
 * - HTML Escaping per sicurezza contro XSS
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────────────────────────────────────
// HELPER FUNCTIONS (private)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sanitizza una stringa per renderla sicura in HTML (previene XSS)
 *
 * COSA FA:
 * Sostituisce caratteri speciali HTML con le loro entity HTML-encoded
 *
 * PERCHÉ È IMPORTANTE?
 * Se un utente malintenzionato (o l'API) fornisce dati con codice HTML/JS,
 * senza escaping potrebbe essere eseguito nel browser (XSS attack).
 *
 * ESEMPIO DI ATTACCO SENZA ESCAPING:
 * const name = '<img src=x onerror="alert(\'XSS\')">';
 * el.innerHTML = `<h1>${name}</h1>`; // ESEGUE IL CODICE!
 *
 * CON ESCAPING:
 * el.innerHTML = `<h1>${escapeHtml(name)}</h1>`;
 * // Risultato: <h1>&lt;img src=x onerror="alert('XSS')"&gt;</h1>
 * // Il browser mostra il testo, NON esegue il codice
 *
 * CARATTERI SOSTITUITI:
 * & → &amp;   (deve essere primo, altrimenti ri-codifica le altre entity)
 * < → &lt;    (previene apertura tag HTML)
 * > → &gt;    (previene chiusura tag HTML)
 * " → &quot;  (previene escape da attributi HTML)
 * ' → &#39;   (previene escape da attributi con apici singoli)
 *
 * @param {string} s - Stringa potenzialmente non sicura
 * @returns {string} - Stringa HTML-safe
 */
function escapeHtml(s = "") {
  return String(s)
    .replaceAll("&", "&amp;") // DEVE essere prima per non re-encodare
    .replaceAll("<", "&lt;") // Previene tag HTML
    .replaceAll(">", "&gt;") // Previene chiusura tag
    .replaceAll('"', "&quot;") // Previene escape da attributi con "
    .replaceAll("'", "&#39;"); // Previene escape da attributi con '
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API FUNCTIONS (exported)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Crea un elemento DOM card Bootstrap per una singola foto
 *
 * STRUTTURA CREATA (pseudo-HTML per chiarezza):
 *
 * <div class="col-md-4">                          ← Colonna Bootstrap (4/12 = 33%)
 *   <div class="card mb-4 shadow-sm">             ← Card Bootstrap con ombra
 *     <img class="card-img-top clickable-img">    ← Immagine (object-fit: cover via CSS)
 *     <div class="card-body">                     ← Corpo della card
 *       <h5 class="clickable-title">              ← Nome fotografo (cliccabile)
 *       <p class="card-text">                     ← Descrizione/alt della foto
 *       <div class="d-flex ...">                  ← Container bottoni + ID
 *         <div class="btn-group">                 ← Gruppo bottoni
 *           <button class="btn-view">View         ← Bottone modale
 *           <button class="btn-hide">Hide         ← Bottone rimuovi card
 *         <small class="photo-id">123456          ← ID foto (sostituisce "9 mins")
 *       </div>
 *     </div>
 *   </div>
 * </div>
 *
 * COME FUNZIONA:
 * 1. Crea un elemento <div> colonna Bootstrap (col-md-4)
 * 2. Estrae e sanitizza i dati dalla foto (imgSrc, photographer, etc.)
 * 3. Costruisce l'HTML interno con template literal
 * 4. Seleziona gli elementi interattivi (bottoni, img, title)
 * 5. Aggiunge data-attributes per l'event delegation (main.js li usa)
 * 6. Restituisce l'elemento pronto per essere inserito nel DOM
 *
 * PERCHÉ DATA ATTRIBUTES?
 * Gli eventi sono gestiti da main.js con EVENT DELEGATION:
 * - Un solo listener sul container #gallery (performance)
 * - Gli handler leggono data-photo-id per sapere quale foto
 * - Permette di aggiungere/rimuovere card senza re-bind eventi
 *
 * OGGETTO FOTO (da API Pexels):
 * {
 *   id: 325490,
 *   photographer: "Rudolf Jakkel",
 *   photographer_url: "https://...",
 *   url: "https://www.pexels.com/photo/...",
 *   alt: "Close-up of woman holding a hamster",
 *   src: {
 *     original: "https://images.pexels.com/.../original.jpg",
 *     large: "...",
 *     medium: "...",
 *     small: "..."
 *   },
 *   avg_color: "#595E69"
 * }
 *
 * @param {object} photo - Oggetto foto dall'API Pexels
 * @returns {HTMLElement} - Elemento DOM <div class="col-md-4"> pronto
 */
export function createCard(photo) {
  // ─── 1. CREA LA COLONNA BOOTSTRAP ───────────────────────────────────────
  const col = document.createElement("div");
  col.className = "col-md-4"; // 4/12 = 33.33% larghezza su desktop

  // ─── 2. ESTRAI E SANITIZZA I DATI ───────────────────────────────────────
  // Priorità: medium (buon bilanciamento qualità/dimensione) → large → original
  const imgSrc = escapeHtml(
    photo.src.medium || photo.src.large || photo.src.original || ""
  );

  // Nome fotografo (fallback "Unknown" se manca)
  const photographer = escapeHtml(photo.photographer || "Unknown");

  // URL pagina foto su Pexels (fallback "#" se manca)
  const photoUrl = escapeHtml(photo.url || "#");

  // URL per download/modale (priorità: original → large → medium per qualità)
  const downloadUrl = escapeHtml(
    photo.src.original || photo.src.large || photo.src.medium || ""
  );

  // ─── 3. COSTRUISCI L'HTML DELLA CARD ────────────────────────────────────
  // Template literal multi-riga per leggibilità
  // NOTA: data-photo-id sul container card per riferimento generale
  col.innerHTML = `
    <div class="card mb-4 shadow-sm" data-photo-id="${photo.id}">
      <img src="${imgSrc}" class="bd-placeholder-img card-img-top clickable-img" alt="Photo by ${photographer}" />
      <div class="card-body">
        <h5 class="card-title clickable-title">${photographer}</h5>
        <p class="card-text">${escapeHtml(photo.alt || "")}</p>
        <div class="d-flex justify-content-between align-items-center">
          <div class="btn-group">
            <button type="button" class="btn btn-sm btn-outline-secondary btn-view">View</button>
            <button type="button" class="btn btn-sm btn-outline-secondary btn-hide">Hide</button>
          </div>
          <small class="text-muted photo-id">${photo.id}</small>
        </div>
      </div>
    </div>
  `;

  // ─── 4. SELEZIONA GLI ELEMENTI INTERATTIVI ──────────────────────────────
  // Serve per aggiungere data-attributes dopo che innerHTML ha creato il DOM
  const viewBtn = col.querySelector(".btn-view");
  const hideBtn = col.querySelector(".btn-hide");
  const imgEl = col.querySelector(".clickable-img");
  const titleEl = col.querySelector(".clickable-title");

  // ─── 5. AGGIUNGI DATA ATTRIBUTES PER EVENT DELEGATION ──────────────────
  // main.js usa questi attributi per capire quale foto è stata cliccata
  // Event delegation = un solo listener sul #gallery, non su ogni bottone
  viewBtn.setAttribute("data-download-url", downloadUrl);
  viewBtn.setAttribute("data-photo-id", photo.id);
  hideBtn.setAttribute("data-photo-id", photo.id);
  imgEl.setAttribute("data-photo-id", photo.id);
  titleEl.setAttribute("data-photo-id", photo.id);

  // ─── 6. RESTITUISCI L'ELEMENTO PRONTO ──────────────────────────────────
  return col;
}

/**
 * Renderizza un array di foto nella galleria (sostituisce contenuto esistente)
 *
 * COME FUNZIONA:
 * 1. Svuota il container (innerHTML = "")
 * 2. Crea un DocumentFragment (contenitore temporaneo in memoria)
 * 3. Per ogni foto, crea la card e la aggiunge al fragment
 * 4. Appende il fragment al container in una sola operazione DOM
 *
 * PERCHÉ DOCUMENTFRAGMENT?
 * - PERFORMANCE: manipola il DOM in memoria, poi insert in batch
 * - Senza fragment: N operazioni DOM (lente) = reflow/repaint per ogni card
 * - Con fragment: 1 operazione DOM = un solo reflow/repaint
 *
 * CONFRONTO PERFORMANCE:
 * ❌ LENTO (N reflows):
 * photos.forEach(p => container.appendChild(createCard(p)));
 *
 * ✅ VELOCE (1 reflow):
 * const frag = document.createDocumentFragment();
 * photos.forEach(p => frag.appendChild(createCard(p)));
 * container.appendChild(frag);
 *
 * ESEMPIO D'USO:
 * const data = await fetchPhotos("cats");
 * renderGallery(galleryContainer, data.photos);
 * // Il container ora mostra tutte le card cats
 *
 * @param {HTMLElement} container - Container DOM dove inserire le card (#gallery)
 * @param {Array<object>} photos - Array di oggetti foto dall'API
 */
export function renderGallery(container, photos = []) {
  // ─── 1. PULISCI IL CONTAINER ───────────────────────────────────────────
  container.innerHTML = ""; // Rimuove tutte le card precedenti

  // ─── 2. CREA FRAGMENT E POPOLA ─────────────────────────────────────────
  const frag = document.createDocumentFragment(); // Container temporaneo

  // Per ogni foto, crea card e aggiungi al fragment (in memoria, veloce)
  photos.forEach((p) => frag.appendChild(createCard(p)));

  // ─── 3. INSERT NEL DOM IN BATCH ────────────────────────────────────────
  container.appendChild(frag); // Una sola operazione DOM (veloce)
}

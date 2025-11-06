/**
 * ═══════════════════════════════════════════════════════════════════════════
 * MAIN MODULE - Orchestratore UI e gestore eventi
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * RESPONSABILITÀ:
 * - Collegare gli eventi UI (click bottoni, enter su search) alle azioni
 * - Coordinare API service e gallery rendering
 * - Gestire lo stato dell'applicazione (loading, errori)
 * - Implementare la modale Bootstrap per VIEW
 * - Gestire la navigazione verso detail.html
 *
 * PERCHÉ QUESTO MODULO È IL "CERVELLO"?
 * - **Orchestrazione**: coordina apiService (dati) e gallery (rendering)
 * - **Event Handling**: tutti gli eventi UI passano da qui
 * - **Business Logic**: qui decidiamo QUANDO caricare foto, COSA mostrare
 * - **User Feedback**: gestisce messaggi di stato e errori
 *
 * PATTERN UTILIZZATI:
 * - Event Delegation per performance (un listener per molti elementi)
 * - Async/Await per gestione asincrona pulita
 * - Try/Catch per error handling robusto
 * - Lazy Loading della modale (creata solo al primo uso)
 *
 * FLUSSO TIPICO:
 * User clicca "Load Images" → main.js → apiService.fetchPhotos() →
 * → gallery.renderGallery() → DOM aggiornato → user vede foto
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────────────────────────────────────
// IMPORTS
// ─────────────────────────────────────────────────────────────────────────────

import { fetchPhotos, fetchPhotoById } from "./apiService.js";
import { renderGallery } from "./gallery.js";

// ─────────────────────────────────────────────────────────────────────────────
// DOM REFERENCES (selezionati una volta all'avvio)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Riferimenti agli elementi DOM principali
 * Selezionati una volta sola per performance (evita querySelector ripetuti)
 */
const btnLoad = document.getElementById("btnLoad"); // Bottone "Load Images"
const btnLoadSecondary = document.getElementById("btnLoadSecondary"); // Bottone "Load Secondary"
const searchInput = document.getElementById("searchInput"); // Campo di ricerca
const gallery = document.getElementById("gallery"); // Container galleria
const status = document.getElementById("status"); // Elemento per messaggi stato

// ─────────────────────────────────────────────────────────────────────────────
// HELPER FUNCTIONS (private)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Aggiorna il messaggio di stato visibile all'utente
 *
 * QUANDO USARLA:
 * - Durante il loading: "Loading..."
 * - Dopo il successo: "Loaded 9 photos for 'cats'"
 * - In caso di errore: "Error loading images"
 *
 * PERCHÉ È IMPORTANTE?
 * - User feedback: l'utente sa cosa sta succedendo
 * - Accessibility: screen reader legge gli aggiornamenti
 * - Debug: aiuta a capire lo stato dell'app
 *
 * @param {string} text - Testo da mostrare
 */
function setStatus(text) {
  if (status) status.textContent = text;
}

/**
 * Carica foto dall'API e renderizza nella galleria
 *
 * FLUSSO COMPLETO:
 * 1. Mostra "Loading..." all'utente
 * 2. Chiama apiService.fetchPhotos() con i parametri
 * 3. Aspetta la risposta (async/await)
 * 4. Se successo:
 *    - Passa le foto a gallery.renderGallery()
 *    - Aggiorna stato con numero foto e query
 * 5. Se errore:
 *    - Logga l'errore in console (per debug developer)
 *    - Mostra messaggio errore all'utente
 *    - Inserisce messaggio errore nella galleria (user-friendly)
 *
 * PERCHÉ ASYNC/AWAIT?
 * - Codice più leggibile rispetto a .then().catch()
 * - Gestione errori naturale con try/catch
 * - Aspetto sequenziale chiaro: prima API, poi rendering
 *
 * ESEMPIO CONFRONTO:
 * ❌ CON PROMISE CHAIN (meno leggibile):
 * fetchPhotos(query)
 *   .then(data => renderGallery(gallery, data.photos))
 *   .then(() => setStatus("Loaded"))
 *   .catch(err => console.error(err));
 *
 * ✅ CON ASYNC/AWAIT (più chiaro):
 * try {
 *   const data = await fetchPhotos(query);
 *   renderGallery(gallery, data.photos);
 *   setStatus("Loaded");
 * } catch (err) {
 *   console.error(err);
 * }
 *
 * @param {string} query - Parola chiave di ricerca (es. "hamsters")
 * @param {number} page - Numero pagina (per futura paginazione)
 * @param {number} per_page - Risultati per pagina
 */
async function loadAndRender(query = "hamsters", page = 1, per_page = 9) {
  // ─── 1. FEEDBACK IMMEDIATO ALL'UTENTE ──────────────────────────────────
  setStatus("Loading...");

  try {
    // ─── 2. CHIAMATA API (asincrona) ─────────────────────────────────────
    // await "pausa" l'esecuzione finché fetchPhotos non completa
    // Se fetchPhotos lancia errore, viene catturato dal catch
    const data = await fetchPhotos(query, page, per_page);

    // ─── 3. RENDERING FOTO ───────────────────────────────────────────────
    // Pexels restituisce: { page, per_page, photos: [...], total_results }
    // Passiamo solo l'array photos a renderGallery
    renderGallery(gallery, data.photos || []);

    // ─── 4. FEEDBACK SUCCESSO ────────────────────────────────────────────
    // Mostra quante foto sono state caricate e per quale query
    setStatus(`Loaded ${data.photos?.length ?? 0} photos for "${query}"`);
  } catch (err) {
    // ─── 5. GESTIONE ERRORI ──────────────────────────────────────────────
    // Log tecnico per developer (console)
    console.error(err);

    // Messaggio user-friendly nel status
    setStatus("Error loading images");

    // Mostra errore dettagliato nella galleria (utile per debug)
    gallery.innerHTML = `<div class="col-12 text-danger">Error: ${err.message}</div>`;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENT HANDLERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Handler delegato per tutti i click nella galleria
 *
 * PATTERN: EVENT DELEGATION
 * Invece di attaccare listener a ogni bottone/immagine (centinaia!),
 * mettiamo UN SOLO listener sul container #gallery.
 *
 * COME FUNZIONA:
 * 1. L'utente clicca su un elemento dentro #gallery
 * 2. L'evento "bubbles up" fino a #gallery (event bubbling)
 * 3. Questo handler controlla QUALE elemento è stato cliccato
 * 4. Esegue l'azione appropriata
 *
 * VANTAGGI EVENT DELEGATION:
 * - Performance: 1 listener invece di N (N può essere centinaia)
 * - Dinamicità: funziona anche per elementi aggiunti dopo (nuove card)
 * - Memory: meno listener = meno memoria
 *
 * COME IDENTIFICHIAMO L'ELEMENTO CLICCATO?
 * - e.target = l'elemento preciso cliccato (es. <span> dentro bottone)
 * - e.target.closest('.btn-view') = risale finché trova .btn-view
 * - Questo gestisce il caso di click su icone/testo dentro il bottone
 *
 * AZIONI GESTITE:
 * 1. Click su "View" → apre modale con immagine
 * 2. Click su "Hide" → rimuove la card dal DOM
 * 3. Click su immagine o titolo → naviga a detail.html?id=...
 *
 * @param {Event} e - Evento click (bubbled da elemento figlio)
 */
function onGalleryClick(e) {
  // ─── CASO 1: BOTTONE VIEW ───────────────────────────────────────────────
  // Cerca se l'elemento cliccato è (o è dentro) un .btn-view
  const viewBtn = e.target.closest(".btn-view");
  const hideBtn = e.target.closest(".btn-hide");
  const img = e.target.closest(".clickable-img");
  const title = e.target.closest(".clickable-title");

  if (viewBtn) {
    // Trova la card contenitore (per eventuale uso futuro)
    const col = viewBtn.closest(".card")?.parentElement;

    // Legge l'URL dell'immagine ad alta risoluzione dal data attribute
    // (impostato in gallery.js durante createCard)
    const download = viewBtn.getAttribute("data-download-url");

    // Apri modale Bootstrap con l'immagine
    openModalWithImage(download || "");
    return; // Interrompi (evita di processare altri handler)
  }

  // ─── CASO 2: BOTTONE HIDE ───────────────────────────────────────────────
  if (hideBtn) {
    // Trova la colonna contenitore (col-md-4)
    const cardCol = hideBtn.closest(".col-md-4");

    // Rimuovi dal DOM (la card scompare visivamente)
    // NOTA: questo NON chiama l'API per eliminare, solo UI
    if (cardCol) cardCol.remove();
    return;
  }

  // ─── CASO 3: CLICK SU IMMAGINE O TITOLO ─────────────────────────────────
  // Entrambi navigano alla pagina di dettaglio
  const clickTarget = img || title;
  if (clickTarget) {
    // Legge l'ID foto dal data attribute
    const id = clickTarget.getAttribute("data-photo-id");
    if (id) {
      // Naviga a detail.html con ID in query string
      // encodeURIComponent previene injection e gestisce caratteri speciali
      window.location.href = `detail.html?id=${encodeURIComponent(id)}`;
    }
    return;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL MANAGEMENT (Bootstrap Modal)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Assicura che la modale esista nel DOM (lazy loading)
 *
 * PATTERN: LAZY INITIALIZATION
 * La modale viene creata solo quando serve (primo click su View),
 * non all'avvio dell'app (risparmio risorse).
 *
 * COME FUNZIONA:
 * 1. Controlla se #photoModal esiste già nel DOM
 * 2. Se esiste: restituiscilo (riuso)
 * 3. Se NON esiste:
 *    - Crea un div temporaneo
 *    - Inserisci il markup Bootstrap Modal
 *    - Appendi al body
 *    - Restituisci il riferimento
 *
 * STRUTTURA MODALE BOOTSTRAP 5:
 * <div class="modal fade">              ← Wrapper modale
 *   <div class="modal-dialog">          ← Dialog container
 *     <div class="modal-content">       ← Content box
 *       <div class="modal-header">      ← Header con titolo e X
 *       <div class="modal-body">        ← Body con contenuto
 *         <img id="photoModalImg">      ← Immagine ingrandita
 *
 * PERCHÉ LAZY LOADING?
 * - Non tutti gli utenti useranno View
 * - Risparmia DOM iniziale (più veloce first paint)
 * - Riuso: una sola modale per tutte le foto
 *
 * @returns {HTMLElement} - Elemento modale #photoModal
 */
function ensureModal() {
  // ─── CHECK SE ESISTE ────────────────────────────────────────────────────
  let modal = document.getElementById("photoModal");
  if (modal) return modal; // Già creata, riusala

  // ─── CREAZIONE MODALE ───────────────────────────────────────────────────
  modal = document.createElement("div");
  modal.innerHTML = `
    <div class="modal fade" id="photoModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-xl modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Image</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body text-center">
            <img id="photoModalImg" src="" alt="" class="img-fluid" />
          </div>
        </div>
      </div>
    </div>
  `;

  // ─── INSERISCI NEL DOM ──────────────────────────────────────────────────
  document.body.appendChild(modal);

  // ─── RESTITUISCI RIFERIMENTO ───────────────────────────────────────────
  return document.getElementById("photoModal");
}

/**
 * Apre la modale Bootstrap con l'immagine specificata
 *
 * FLUSSO:
 * 1. Assicura che la modale esista (ensureModal)
 * 2. Trova l'elemento <img> dentro la modale
 * 3. Imposta l'src dell'immagine (carica immagine HD)
 * 4. Crea istanza Bootstrap Modal (se non esiste)
 * 5. Mostra la modale (con animazione fade)
 *
 * BOOTSTRAP MODAL API:
 * - new bootstrap.Modal(element) → crea istanza controllabile
 * - .show() → mostra con animazione
 * - .hide() → nasconde (chiamato automaticamente da btn-close)
 *
 * PERCHÉ BOOTSTRAP.MODAL?
 * - Gestisce automaticamente backdrop (sfondo scuro)
 * - Gestisce keyboard (ESC chiude)
 * - Gestisce focus trap (accessibilità)
 * - Gestisce scroll locking (body non scrolla sotto modale)
 *
 * @param {string} src - URL dell'immagine da mostrare
 */
function openModalWithImage(src) {
  // ─── 1. ASSICURA MODALE ESISTA ──────────────────────────────────────────
  const modalEl = ensureModal();

  // ─── 2. IMPOSTA IMMAGINE ────────────────────────────────────────────────
  const modalImg = modalEl.querySelector("#photoModalImg");
  modalImg.src = src; // Browser carica immagine HD

  // ─── 3. CREA ISTANZA BOOTSTRAP E MOSTRA ────────────────────────────────
  const bsModal = new bootstrap.Modal(modalEl);
  bsModal.show(); // Animazione fade-in + backdrop
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENT WIRING (collegamento eventi → handler)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * BOTTONE "Load Images" → carica hamsters
 *
 * PERCHÉ e.preventDefault()?
 * Se il bottone fosse in un <form>, preventDefault blocca il submit
 * (anche se qui non è tecnicamente necessario, è buona pratica)
 */
btnLoad?.addEventListener("click", (e) => {
  e.preventDefault();
  loadAndRender("hamsters", 1, 9);
});

/**
 * BOTTONE "Load Secondary Images" → carica tigers
 */
btnLoadSecondary?.addEventListener("click", (e) => {
  e.preventDefault();
  loadAndRender("tigers", 1, 9);
});

/**
 * CAMPO DI RICERCA → carica query personalizzata su Enter
 *
 * PERCHÉ KEYDOWN E NON KEYPRESS?
 * - keydown è più moderno e affidabile cross-browser
 * - keypress è deprecato
 *
 * FLUSSO:
 * 1. User digita nel campo
 * 2. User preme Enter
 * 3. Legge il valore del campo (.trim() rimuove spazi)
 * 4. Se non vuoto, carica quella query
 */
searchInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const q = searchInput.value.trim();
    if (q) loadAndRender(q, 1, 9);
  }
});

/**
 * GALLERIA → event delegation per View/Hide/Click
 *
 * UN SOLO LISTENER per gestire:
 * - Click su tutti i bottoni View
 * - Click su tutti i bottoni Hide
 * - Click su tutte le immagini
 * - Click su tutti i titoli
 *
 * Molto più efficiente di:
 * document.querySelectorAll('.btn-view').forEach(btn => btn.addEventListener(...))
 */
gallery?.addEventListener("click", onGalleryClick);

// ─────────────────────────────────────────────────────────────────────────────
// INITIAL LOAD (caricamento automatico all'avvio)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Carica automaticamente "hamsters" quando la pagina si apre
 *
 * PERCHÉ?
 * - User experience: l'utente vede subito contenuto
 * - Non lasciamo la galleria vuota
 * - È un buon default per mostrare che l'app funziona
 *
 * QUANDO SI ESEGUE?
 * - Appena il modulo viene importato da pexels-start.html
 * - Prima di qualsiasi interazione utente
 */
loadAndRender("hamsters", 1, 9);

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS (per potenziale riuso o testing)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Esporta loadAndRender per:
 * - Testing automatico (mock API e testa rendering)
 * - Riuso in altre parti dell'app (es. paginazione futura)
 * - Estensioni future (es. infinite scroll)
 */
export { loadAndRender };

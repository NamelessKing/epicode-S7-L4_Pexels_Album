/**
 * ═══════════════════════════════════════════════════════════════════════════
 * API SERVICE MODULE - Layer di comunicazione con l'API Pexels
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * RESPONSABILITÀ:
 * - Gestire tutte le chiamate HTTP verso l'API Pexels
 * - Aggiungere l'header di autenticazione (API key) richiesto da Pexels
 * - Gestire errori HTTP e fornire messaggi chiari
 * - Costruire URL con parametri query corretti
 *
 * PERCHÉ SEPARARE L'API IN UN MODULO?
 * - **Separation of Concerns**: la logica API è isolata dalla UI
 * - **Riusabilità**: possiamo usare queste funzioni in più parti dell'app
 * - **Manutenibilità**: se l'API cambia, modifichiamo solo questo file
 * - **Testabilità**: possiamo testare l'API layer indipendentemente dalla UI
 *
 * NOTA SICUREZZA:
 * La API key è memorizzata qui temporaneamente solo per scopo didattico.
 * In produzione dovrebbe essere:
 * - Su un server backend (proxy) che fa le chiamate per conto del client
 * - In variabili d'ambiente (process.env) NON committate nel repository
 * - Protetta con rate limiting e autenticazione utente
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURAZIONE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * API Key fornita da Pexels (TEMPORANEA - non committare in produzione!)
 * Per ottenerne una: https://www.pexels.com/api/
 */
const PEXELS_API_KEY =
  "I4Rf3ZW27ACB7DOlwbOWnK3xNBVFRAD60hiVtMSdFEkxp1hCd9yH1tRg";

/**
 * Base URL dell'API Pexels v1
 * Tutti gli endpoint saranno costruiti a partire da questo URL
 */
const BASE = "https://api.pexels.com/v1";

// ─────────────────────────────────────────────────────────────────────────────
// HELPER FUNCTIONS (private)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Helper generico per fare richieste HTTP e parsare JSON
 *
 * COSA FA:
 * 1. Esegue la chiamata fetch con l'URL e le opzioni fornite
 * 2. Controlla se la risposta è OK (status 200-299)
 * 3. Se NON è OK: lancia un errore con status e messaggio del server
 * 4. Se è OK: parsa e restituisce il JSON
 *
 * PERCHÉ QUESTA FUNZIONE?
 * - Evita di ripetere la stessa logica di error handling in ogni chiamata
 * - Centralizza la gestione degli errori HTTP
 * - Rende il codice più DRY (Don't Repeat Yourself)
 *
 * @param {string} url - URL completo della risorsa
 * @param {object} options - Opzioni per fetch (headers, method, body, etc.)
 * @returns {Promise<object>} - Promise che risolve con i dati JSON
 * @throws {Error} - Se la risposta HTTP non è OK (status >= 400)
 */
async function fetchJson(url, options = {}) {
  // Esegui la richiesta HTTP
  const res = await fetch(url, options);

  // Se la risposta non è OK (es. 401 Unauthorized, 404 Not Found, 500 Server Error)
  if (!res.ok) {
    // Leggi il corpo della risposta come testo (spesso contiene dettagli dell'errore)
    const text = await res.text();
    // Lancia un errore con status e messaggio del server
    throw new Error(`HTTP ${res.status}: ${text}`);
  }

  // Se tutto ok, parsa e restituisci il JSON
  return res.json();
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API FUNCTIONS (exported)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cerca foto su Pexels tramite query di ricerca
 *
 * ENDPOINT: GET https://api.pexels.com/v1/search
 *
 * COME FUNZIONA:
 * 1. Costruisce i parametri query (query, page, per_page) con URLSearchParams
 * 2. Crea l'URL completo: BASE + /search + ?parametri
 * 3. Chiama l'API con l'header Authorization richiesto da Pexels
 * 4. Restituisce l'oggetto JSON con i risultati
 *
 * STRUTTURA RISPOSTA PEXELS:
 * {
 *   page: 1,
 *   per_page: 9,
 *   photos: [
 *     {
 *       id: 123456,
 *       width: 4000,
 *       height: 3000,
 *       photographer: "Nome Cognome",
 *       photographer_url: "https://...",
 *       url: "https://www.pexels.com/photo/...",
 *       src: {
 *         original: "https://images.pexels.com/photos/.../original.jpg",
 *         large: "...",
 *         medium: "...",
 *         small: "...",
 *         ...
 *       },
 *       alt: "Descrizione della foto",
 *       avg_color: "#A1B2C3"
 *     },
 *     ...
 *   ],
 *   total_results: 1500,
 *   next_page: "https://api.pexels.com/v1/search?page=2&..."
 * }
 *
 * @param {string} query - Parola chiave di ricerca (es. "hamsters", "nature")
 * @param {number} page - Numero della pagina (default: 1, per paginazione)
 * @param {number} per_page - Numero di risultati per pagina (default: 9)
 * @returns {Promise<object>} - Promise che risolve con l'oggetto risposta Pexels
 * @throws {Error} - Se la richiesta fallisce (rete, autenticazione, etc.)
 *
 * ESEMPIO D'USO:
 * const data = await fetchPhotos("cats", 1, 15);
 * console.log(data.photos); // array di oggetti foto
 */
export async function fetchPhotos(query = "hamsters", page = 1, per_page = 9) {
  // Costruisce i parametri query con URLSearchParams (gestisce encoding automatico)
  const params = new URLSearchParams({ query, page, per_page });

  // URL completo: https://api.pexels.com/v1/search?query=hamsters&page=1&per_page=9
  const url = `${BASE}/search?${params.toString()}`;

  // Chiama fetchJson con l'header Authorization richiesto da Pexels
  return fetchJson(url, {
    headers: {
      Authorization: PEXELS_API_KEY, // Header obbligatorio per autenticazione
    },
  });
}

/**
 * Ottiene i dettagli di una singola foto tramite ID
 *
 * ENDPOINT: GET https://api.pexels.com/v1/photos/{id}
 *
 * COME FUNZIONA:
 * 1. Costruisce l'URL con l'ID della foto (encoded per sicurezza)
 * 2. Chiama l'API con l'header Authorization
 * 3. Restituisce l'oggetto foto completo
 *
 * QUANDO USARLA:
 * - Nella pagina di dettaglio (detail.html) quando arriviamo da una card
 * - Per ottenere info aggiuntive su una foto specifica
 * - Per refresh dei dati di una foto già caricata
 *
 * STRUTTURA RISPOSTA:
 * Stesso oggetto photo della ricerca, ma singolo (non array):
 * {
 *   id: 123456,
 *   photographer: "...",
 *   src: { original: "...", large: "...", ... },
 *   avg_color: "#...",
 *   ...
 * }
 *
 * @param {string|number} id - ID univoco della foto Pexels
 * @returns {Promise<object>} - Promise che risolve con l'oggetto foto
 * @throws {Error} - Se la foto non esiste (404) o altri errori
 *
 * ESEMPIO D'USO:
 * const photo = await fetchPhotoById(325490);
 * console.log(photo.photographer); // "Rudolf Jakkel"
 */
export async function fetchPhotoById(id) {
  // Costruisce URL: https://api.pexels.com/v1/photos/325490
  // encodeURIComponent previene injection e gestisce caratteri speciali
  const url = `${BASE}/photos/${encodeURIComponent(id)}`;

  // Chiama fetchJson con Authorization header
  return fetchJson(url, {
    headers: { Authorization: PEXELS_API_KEY },
  });
}

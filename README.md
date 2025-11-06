# epicode-S7-L4_Pexels_Album

Questo repository contiene lo starting template per l'esercizio "Pexels Album" usato nella lezione di Javascript (API fetch, DOM, moduli ES).

## Esercizio

Scarica lo starting template dalla sezione Materiali e implementa le seguenti funzionalità usando le migliori pratiche JavaScript (modularità, separation of concerns, async/await, gestione errori):

PRIMA COSA:

1. Registrati su https://www.pexels.com/join/ per ottenere la tua API key.
2. Usa la key negli header delle richieste con la proprietà `Authorization: LA_TUA_API_KEY`.

REQUISITI (obbligatori):

1. Premere sul bottone "Load Images" deve sostituire tutte le immagini già presenti nel documento con i risultati di ricerca da:
   `https://api.pexels.com/v1/search?query=hamsters`.
2. Premere sul bottone "Load Secondary Images" deve fare una ricerca con:
   `https://api.pexels.com/v1/search?query=tigers`.
3. Il tasto "Edit" del template va sostituito con "Hide".
4. Quando si preme "Hide", l'intera card deve scomparire.
5. Sostituire il testo "9 mins" con l'ID dell'immagine corrispondente.
6. Aggiungere nella sezione principale un campo di ricerca; usare il valore per cercare nuove immagini e rimpiazzare quelle esistenti (usa `URLSearchParams` per la query string se necessario).
7. Cliccare l'immagine o il suo nome porta a una pagina di dettaglio per quella immagine (mostrare immagine, nome artista, link alla pagina personale dell'artista). Fornire un modo per tornare indietro.

[EXTRA] (opzionali): 8) Il background della pagina di dettaglio dovrebbe essere la media dei colori presenti nella foto. 9) Quando l'utente clicca su "VIEW" della card, aprire l'immagine in un modale.

Documentazione utile:

- Pexels API docs: https://www.pexels.com/it-it/api/documentation/
- Photos search: https://www.pexels.com/it-it/api/documentation/#photos-search
- URLSearchParams: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams/URLSearchParams

## Piano di lavoro (suddiviso in task)

Lavoreremo con un approccio step-by-step, creando moduli separati e testando ogni parte:

1. Preparazione
   - Aggiungere indicazioni su dove inserire la API key (variabile di ambiente o costante locale non committata).
2. API layer
   - `src/apiService.js`: funzione per chiamare endpoint Pexels (fetch con header Authorization), gestione errori e mappatura minima della risposta.
3. Gallery renderer
   - `src/gallery.js`: funzioni per creare le card (template function), sanificazione minima dei dati, e render nella griglia di Bootstrap.
4. Orchestrator / UI
   - `src/main.js`: wiring degli eventi (Load Images, Load Secondary, ricerca), stato di loading, gestione del click su Hide/View e navigazione verso dettaglio.
5. Pagina di dettaglio
   - `detail.html` o routing client-side con `detail.html?id=...`: mostrare immagine, artista, link e background color extract (extra).
6. Modal
   - Implementare modale Bootstrap per aprire l'immagine al clic su VIEW.
7. Test e rifinitura
   - Test manuale rapido, migliorare accessibilità (alt text), edge cases.

## Contract minimo per i moduli

- `apiService.fetchPhotos(query, page, per_page)` => Promise<Photo[]> (throws su error network/HTTP)
- `gallery.render(container, photos)` => void
- `main.init()` => wiring degli eventi

## Edge cases principali

- Nessuna connessione / 401 API key mancante o non valida.
- Risposta vuota (nessun risultato per la query).
- Image URL non raggiungibile.

## Come eseguire (dev)

1. Apri `pexels-start.html` nel browser (o esegui un semplice server statico: `npx serve` o `python -m http.server` nella cartella del progetto).
2. Inserisci la tua API key nel punto indicato (vedi `src/apiService.js` o usa un file `.env.local` se aggiungi tooling).

Nota sulla sicurezza: non committare la tua API key nel repository pubblico. Per lo sviluppo locale puoi inserire la key in una variabile in `src/apiService.js` (temporaneo) o usare un piccolo server proxy.

## Next steps consigliati

- Implementare i moduli come sopra e testare con Picsum per prototipo se vuoi partire senza API key.
- Poi sostituire l'API Picsum con Pexels una volta ottenuta la key.

---

## 🗺️ Schema Architettura e Flusso del Codice

### Architettura Modulare (3 Layer)

L'applicazione segue un'architettura a tre livelli per separazione delle responsabilità:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        USER INTERACTION LAYER                            │
│                    (pexels-start.html / detail.html)                     │
│                                                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                  │
│  │ Load Images  │  │    Search    │  │  Click Card  │                  │
│  │    Button    │  │    Field     │  │ (View/Hide)  │                  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘                  │
│         │                  │                  │                          │
└─────────┼──────────────────┼──────────────────┼──────────────────────────┘
          ↓                  ↓                  ↓
┌─────────────────────────────────────────────────────────────────────────┐
│                      ORCHESTRATION LAYER                                 │
│                          (src/main.js)                                   │
│                                                                           │
│  ┌──────────────────────────────────────────────────────────┐           │
│  │  Event Delegation & Coordination                         │           │
│  │  ─────────────────────────────────────────────────────   │           │
│  │  • onGalleryClick() → Handle View/Hide/Navigate         │           │
│  │  • loadAndRender() → Coordinate API + Rendering         │           │
│  │  • ensureModal() → Lazy modal creation                  │           │
│  └────────────┬────────────────────────────┬────────────────┘           │
│               │                            │                             │
└───────────────┼────────────────────────────┼─────────────────────────────┘
                ↓                            ↓
  ┌─────────────────────────┐    ┌─────────────────────────┐
  │   DATA LAYER            │    │   PRESENTATION LAYER    │
  │   (src/apiService.js)   │    │   (src/gallery.js)      │
  │                         │    │                         │
  │  • fetchPhotos()        │    │  • escapeHtml()         │
  │  • fetchPhotoById()     │    │  • createCard()         │
  │  • fetchJson() wrapper  │    │  • renderGallery()      │
  └──────────┬──────────────┘    └─────────────────────────┘
             ↓
  ┌─────────────────────────┐
  │    EXTERNAL API         │
  │   (Pexels API v1)       │
  │                         │
  │  GET /v1/search         │
  │  GET /v1/photos/:id     │
  └─────────────────────────┘
```

### 📊 Flusso Dati Completo (Esempio: Load Images Button)

```
1. USER CLICK
   └─> Button "Load Images" clicked
       │
       ↓
2. EVENT HANDLER (main.js)
   └─> btnLoad.addEventListener("click")
       │
       ↓
3. ORCHESTRATION (main.js)
   └─> loadAndRender("hamsters", 1, 15)
       ├─> setStatus("Loading hamsters...")
       │   └─> #status element updated
       │
       ├─> await fetchPhotos("hamsters", 1, 15)  ← CALL TO API LAYER
       │   │
       │   ↓
       ┌───────────────────────────────────────────────────────────┐
       │ 4. API LAYER (apiService.js)                              │
       │    └─> fetchJson(URL, {Authorization: API_KEY})           │
       │        │                                                   │
       │        ↓                                                   │
       │    5. HTTP REQUEST                                        │
       │       GET https://api.pexels.com/v1/search?query=hamsters │
       │       Header: Authorization: YOUR_API_KEY                 │
       │        │                                                   │
       │        ↓                                                   │
       │    6. PEXELS API RESPONSE                                 │
       │       { photos: [{id, src, photographer, ...}, ...] }     │
       │        │                                                   │
       │        ↓                                                   │
       │    7. RETURN Promise<Photo[]>                             │
       └────────┬──────────────────────────────────────────────────┘
                │
                ↓
       ├─> photos = [...] (array of photo objects)
       │
       ├─> renderGallery(galleryContainer, photos)  ← CALL TO PRESENTATION
       │   │
       │   ↓
       ┌───────────────────────────────────────────────────────────┐
       │ 8. PRESENTATION LAYER (gallery.js)                        │
       │    └─> for each photo:                                    │
       │        ├─> escapeHtml(photographer) ← XSS PREVENTION      │
       │        ├─> createCard(photo) ← CREATE DOM ELEMENT         │
       │        │   └─> Returns <div class="col-md-4">...</div>   │
       │        └─> fragment.appendChild(card)                     │
       │                                                            │
       │    └─> galleryContainer.innerHTML = ""                    │
       │    └─> galleryContainer.appendChild(fragment)             │
       └────────┬──────────────────────────────────────────────────┘
                │
                ↓
9. DOM UPDATED
   └─> Gallery shows 15 hamster photos
       │
       └─> setStatus("")  ← Clear loading message
```

### 🔄 Event Delegation Pattern (Gallery Interactions)

Invece di aggiungere listener individuali a ogni pulsante (performance pessima con molte card):

```
❌ APPROCCIO SBAGLIATO (N listener):
   button1.addEventListener("click", ...)
   button2.addEventListener("click", ...)
   button3.addEventListener("click", ...)
   ...
   button100.addEventListener("click", ...)

✅ APPROCCIO CORRETTO (1 listener):
   galleryContainer.addEventListener("click", (e) => {
     if (e.target.matches("[data-action='view']")) { ... }
     if (e.target.matches("[data-action='hide']")) { ... }
   })
```

**Flusso Event Delegation:**

```
USER CLICK on "View" button
   ↓
Event bubbles up DOM tree
   ↓
galleryContainer catches event (single listener)
   ↓
onGalleryClick(e) in main.js
   ├─> Check e.target.dataset.action
   │
   ├─> action === "view"
   │   └─> Extract data-src from <img>
   │       └─> ensureModal() ← Create modal if needed (LAZY)
   │           └─> openModalWithImage(src)
   │               └─> Bootstrap Modal API: modal.show()
   │
   ├─> action === "hide"
   │   └─> Find closest .col-md-4 parent
   │       └─> card.remove() ← Remove from DOM
   │
   └─> tagName === "IMG" || tagName === "H5"
       └─> Extract data-photo-id
           └─> Navigate to detail.html?id=325490
```

### 🎨 Detail Page - Background Color Extraction

```
detail.html?id=325490
   ↓
1. Parse Query String
   URLSearchParams(window.location.search).get("id")
   ↓
2. Fetch Photo Details
   fetchPhotoById("325490")
   ↓
3. Display Image + Photographer Info
   ↓
4. EXTRA: Extract Background Color
   │
   ├─> OPTION A (PREFERRED): API avg_color field
   │   └─> if (data.avg_color) {
   │       └─> Use hex color directly (e.g., "#595E69")
   │       └─> Apply: document.body.style.backgroundColor = hex
   │       └─> Calculate luminance for text contrast
   │           └─> L = 0.2126*R + 0.7152*G + 0.0722*B
   │               ├─> L < 140 → Dark bg → White text (#ffffff)
   │               └─> L ≥ 140 → Light bg → Dark text (#111827)
   │
   └─> OPTION B (FALLBACK): Canvas extraction
       └─> Create virtual canvas
       └─> Downscale image to 100x67 (performance)
       └─> ctx.getImageData() → Read pixel RGBA array
       └─> Calculate average RGB: Σ(R,G,B) / pixel_count
       └─> Apply rgb(r, g, b) to body background
       └─> Calculate luminance and adjust text
       └─> NOTE: May fail due to CORS (tainted canvas)
```

### 📦 Module Dependencies

```
pexels-start.html
   └─> <script type="module" src="src/main.js">
       │
       ├─> import { fetchPhotos } from "./apiService.js"
       └─> import { renderGallery, createCard } from "./gallery.js"

detail.html
   └─> <script type="module"> (inline)
       │
       └─> import { fetchPhotoById } from "./src/apiService.js"

DEPENDENCY GRAPH:
   main.js ─┬─> apiService.js
            └─> gallery.js

   detail.html ─> apiService.js

   gallery.js ─> (nessuna dipendenza, pure rendering)
   apiService.js ─> (nessuna dipendenza, pure data)
```

### 🔐 Security & Best Practices

```
┌─────────────────────────────────────────────────────────────┐
│ SECURITY LAYERS                                             │
├─────────────────────────────────────────────────────────────┤
│ 1. XSS Prevention                                           │
│    └─> escapeHtml() sanitizes user/API strings             │
│        └─> Converts: < → &lt;, > → &gt;, & → &amp;         │
│                                                              │
│ 2. API Key Protection                                       │
│    └─> ⚠️ CURRENT: Client-side (educational only)          │
│    └─> ✅ PRODUCTION: Server-side proxy required           │
│                                                              │
│ 3. Error Handling                                           │
│    └─> try/catch wraps all async operations                │
│    └─> User-friendly error messages                        │
│    └─> Console logging for debugging                       │
│                                                              │
│ 4. CORS Handling                                            │
│    └─> img.crossOrigin = "anonymous" for canvas            │
│    └─> Graceful fallback if CORS fails                     │
└─────────────────────────────────────────────────────────────┘
```

### 🚀 Performance Optimizations

```
┌─────────────────────────────────────────────────────────────┐
│ OPTIMIZATION TECHNIQUES                                      │
├─────────────────────────────────────────────────────────────┤
│ 1. Event Delegation                                         │
│    └─> 1 listener instead of N → Less memory               │
│    └─> Dynamic cards don't need new listeners              │
│                                                              │
│ 2. DocumentFragment Batch Rendering                         │
│    └─> Build all cards in memory                           │
│    └─> Single DOM insertion → 1 reflow instead of N        │
│                                                              │
│ 3. Lazy Modal Creation                                      │
│    └─> ensureModal() creates modal only on first use       │
│    └─> Saves initial page load time                        │
│                                                              │
│ 4. Image Downscaling for Color Extraction                   │
│    └─> 4000x3000 image → 100x67 canvas                     │
│    └─> 12M pixels → 6.7K pixels (1800x faster!)            │
│                                                              │
│ 5. Async/Await Non-Blocking                                 │
│    └─> UI remains responsive during API calls              │
│    └─> Status updates keep user informed                   │
└─────────────────────────────────────────────────────────────┘
```

---

## Implementazione Completata ✅

Tutti i requisiti (obbligatori + extra) sono stati implementati seguendo il piano step-by-step con architettura modulare, gestione errori robusta, e pattern di performance come event delegation e DocumentFragment rendering.

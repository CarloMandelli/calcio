# Architettura, §8, test

## 8. Test

### Unit (Vitest, ambiente Node)
Tutti i criteri **U**. File vicini alla spec: `s2-impatto`, `s3-potenza`, `s4-fisica`, `s5-rigori`, `s6-punizioni`, `s7-esito`, più la difficoltà. Nessun test usa seed casuali.

### Difficoltà (S8)
Griglia: `u` e `v` da −0,8 a 0,8 a passi di 0,2; i punti fuori dal cerchio si riportano al bordo come in S2.2. Restano 77 punti distinti, che con 10 potenze danno 770 combinazioni.

La misura è completa ma evita simulazioni inutili, **senza cambiare il massimo trovato**:
1. calcolare una volta sola per combinazione il punto di arrivo senza ostacoli;
2. provare 10 seed per combinazione e ordinare per gol;
3. proseguire fino a 200 seed, abbandonando una combinazione quando, anche segnando sempre, non può raggiungere la migliore;
4. a parità di gol vince la prima nell'ordine della griglia;
5. rimisurare la migliore sui seed 1000-1999. La soglia si applica a questa seconda misura.

Un file per scenario, così Vitest li esegue in parallelo; timeout di 120 s per test. Per gli altri unit test il limite è 30 s.

**S8.4** usa lo stesso metodo su 1000 combinazioni estratte con seed 99: punto uniforme nel cerchio valido (`0,8 · √r` e angolo casuale), potenza uniforme 10-100%. Sta in `npm test`, nel file `unit/difficolta/rigori-fuori-griglia.test.ts`, separato da S8.1 per girare in parallelo. Non va spostato in un comando a parte: ogni ritocco al tiro o al portiere deve farlo scattare.

**S8.5** è la stessa misura per le punizioni, dalle tre posizioni di S8.2 e con le stesse 1000 combinazioni (seed 99), ma **a richiesta**, fuori da `npm test` (D24, D27).
- File: `tests/a-richiesta/punizioni-fuori-griglia.test.ts`, `it.each(PARTENZE)` (`tests/supporto/punizioni.ts`), limite 120 s per posizione, con `tiriIn`, `miglioreConAbbandono`, `percentualeGol` e `comandiFuoriGriglia(1000, 99)`: come `rigori-fuori-griglia.test.ts`, con `creaScenario('punizioni', seed, partenza)`. Soglia: al massimo 85%. Ogni test scrive con `console.log` combinazione e percentuale, da riportare nella card.
- Comando: `npm run test:difficolta`, cioè `vitest run --mode difficolta --reporter=verbose`. In `vite.config.ts` la configurazione diventa una funzione, `defineConfig(({ mode }) => ({ … }))`: con `difficolta` include solo `tests/a-richiesta/**/*.test.ts`, altrimenti solo `tests/unit/**/*.test.ts`; il resto non cambia. **[V]** La scelta per `mode` funziona con Vitest 5.1.2, e `verbose` mostra il testo scritto. `tsc` controlla già tutta la cartella `tests`.
- **[V]** Provato il 2026-12-30 su una copia del ramo `card/47` seguendo queste istruzioni: 53 s in tutto in locale, 13, 22 e 18 s per posizione, una dopo l'altra. Non serve dividerlo in tre file.

  | Posizione | Migliore `(u; v; potenza)` | Gol |
  |---|---|---|
  | sinistra | (−0,095; −0,134; 43%) | 71,9% |
  | centro | (−0,133; 0,102; 81%) | 57,8% |
  | destra | (0,122; 0,630; 72%) | 74,2% |

  Sono i valori prima del tuffo a tempo. Dalla #53, sul codice: sinistra 55,0% con (−0,297; 0,457; 92%), centro 55,4% con (−0,347; 0,684; 69%), destra 53,9% con (−0,132; −0,155; 89%). Chi rilancia la misura senza aver cambiato la simulazione deve ottenere questi.
- Quando: se cambiano lancio, contatti, barriera o portiere delle punizioni. La CI non lo esegue.
- Realizzato nella #53.

Tempi di `npm test`, solo Vitest. La CI ha 4 processori e quindi 3 worker **[S]**; il locale ne ha 10.

| Suite | Locale | Locale con 3 worker | CI |
|---|---|---|---|
| Con S8.4 (#35, #36) | - | - | 39-67 s, 447 test |
| Con le partenze (#12) | 17,6 s | - | 68,5 s, 499 test, una sola corsa |
| Stesso codice, copia **[P29]** | 15,9 s | 28,5 s | |
| Con barriera, portiere e S8.2 per tre zone **[P29]** | 23,4 s | 47,8 s | - |
| Codice della #14 (PR #45) | 24,9-29,0 s | - | 84-107 s |
| Con la serie, 571 test (PR #46) **[CI29]** | - | - | 83-159 s |
| Con la #47, 627 test (PR #50) | - | - | job `unit` intero 162-175 s |
| Con il tuffo a tempo e la #17, 727-729 test **[CI30]** | - | - | 95-192 s; job `unit` intero 103-203 s |
| Con le figure della #59, 972 test **[CI34]** | - | - | `npm test` intero 206-231 s; job `unit` 219-239 s |
| Con i test del tester, 977 test, 1.0.20 **[CI35]** | - | - | job `unit` intero 255 s |

- In CI conta soprattutto la macchina assegnata: gli stessi 447 test sono durati da 39 a 67 s. I 47 test di `s6-punizioni` pesano 1,6 s: i 68,5 s non sono un peggioramento dovuto alla card.
- **[CI29]** In CI S8.1 dura 11-27 s, S8.4 13-32 s, S8.2 16-44 s per zona. **[CI30]** Con il tuffo a tempo: S8.1 8-19 s, S8.4 13-36 s, S8.2 16-50 s per zona, S5.14 6-19 s per i rigori e 3-13 s per ogni partenza delle punizioni. Il margine sui 60 s di S8.2 è di circa 10 s.
- **S8.2 [P29]:** 73.000-85.000 tiri per zona, 8-11 s per zona in locale, circa 27 s di calcolo in tutto.
- **`npm test` resta in un job solo, per ora.** **[CI35]** `unit` è il job più lento, 255 s contro i 227 di WebKit: dividerlo accorcerebbe l'attesa di soli 28 s, e il job è sotto l'obiettivo di 300.
- **Si divide in due**, con `vitest run --shard` in una matrice, se `unit` supera 300 s in due corse o un test di difficoltà supera in CI i 60 s. Essere il job più lento non basta più. In locale `npm test` resta completo.

### Portiere: riconoscere la zona e provare i tempi (D26)
**Zona scelta.** Non si legge più a 0,3 s dal calcio: lì il portiere può essere ancora in preparazione. Un solo aiuto in `tests/supporto/portiere.ts` ricava il piano con `pianificaPortiere` e guarda `portiereAl(piano, 10)`, cioè il corpo a tuffo finito: verticale è centro, inclinato è un lato. Non si aspetta l'istantanea finale: se il tiro finisce prima, il tuffo è a metà. I test non leggono `piano.zona` da solo, che non prova il movimento.

**S5.2** si misura con lo spostamento **massimo** nei primi 0,3 s, non con quello a 0,3 s: chi resta al centro prima si abbassa e poi sale, e ripassa vicino alla quota di partenza.

**Test nuovi della #53**, in `s5-tuffo.test.ts`: S5.10-S5.13 e S5.15 sul piano e su `portiereAl`, senza simulare il pallone. Rigori e punizioni da `PARTENZE`, tutta la griglia, 300 seed, con `prevediArrivoTiro` calcolato una volta per comando.
- S5.10: prima di `inizioTuffo` centro, capsula e `posa` sono uguali per le tre zone a parità di tempo; `x` non cambia.
- S5.11 e S5.12: per ogni tiro. La fine del tuffo si ricava dal movimento, campionando `portiereAl` su pochi tiri, e si confronta con quella calcolata usata per tutti gli altri.
- S5.15: per ogni tiro della griglia, 300 seed, dal dischetto e da `PARTENZE`: se la zona indovinata è laterale, `a.x − da.x` e `inclinazione` hanno il segno del lato del pallone.
- S5.13: medie sull'insieme dei tiri centrali e di quelli angolati, non tiro per tiro.
- S5.14 simula il pallone, quindi sta in un file proprio, `difficolta/tiri-angolati.test.ts`: 27.500 tiri per i rigori, 2,8 s in locale.
- S7.3 e S4.7 con palloni appoggiati: le prove su tutta la griglia di `s7-appoggio` e `s7-portiere` restano, senza modifiche.
- Dopo l'esito valgono i test di S16; `s7-portiere-dopo-esito` prova una punizione respinta dalla barriera e un gol con il tuffo a metà.

**S5.12 dipende dal blocco di seed**, come S5.3 (§10): il test vale sui seed 0-299 e cambiarli può farlo fallire.

### E2E (Playwright)
- Progetti: `chromium` (da `Pixel 7`) e `webkit` (da `iPhone 13`), entrambi a 360 × 640. S9.4 si ripete a 390 × 844.
- Impostare **sia `viewport` sia `screen`**: **[V]** cambiando solo `viewport`, `screen` resta quello del dispositivo di partenza e falsa S9.1.
- `webServer` esegue `npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort`, con `reuseExistingServer: false`. I test provano quindi la build vera sotto `/calcio/` e non ne presuppongono una già fatta.
- `fullyParallel: true`: **[P27]** i test sono indipendenti e la suite Chromium passa divisa in due parti.
- Tempo: `page.clock.install()` prima di `goto`, poi `pauseAt` e `runFor`. **[V]** In entrambi i motori controlla `performance.now()` e `requestAnimationFrame`: 600 ms simulati danno esattamente 600 ms.
- Pressione prolungata: `dispatchEvent` con `pointerdown` e `pointerup`, `pointerType: 'touch'`, `isPrimary: true` e coordinate `clientX`/`clientY`. Per i tocchi brevi, `tap()`.
- Apertura: ogni test del gioco arriva al primo tiro con `apriTiro(page, { seed, modalita })` di `tests/supporto/apertura.ts`. Attiva la scelta con un `click` senza puntatore, che non fa scattare la protezione dai doppi tocchi. Richiede il telefono in verticale. Usano `goto` solo i test sull'apertura della pagina: `s9-dispositivo*`, `s1-scelta` e l'apertura in orizzontale di `s9-ruota-telefono`.
- Esito atteso: il test importa `simulaTiro`, lo calcola con lo stesso seed e comando e lo confronta con `data-esito`.
- S10.3: ogni richiesta registrata deve avere lo stesso host della pagina.
- Sito pubblicato (S10): `E2E_BASE_URL=https://carlomandelli.github.io/calcio/ npm run test:e2e`, a mano dopo il deploy. Con questa variabile `webServer` non parte.
  - La barra finale è obbligatoria: senza, `./` porta fuori da `/calcio/`.
  - Il codice locale deve essere lo stesso commit pubblicato, cioè `main` aggiornato dopo il job `deploy`: i test calcolano l'esito atteso da `src/`, e con un altro commit fallirebbero o proverebbero il gioco sbagliato.
  - **[V]** 2026-12-30, commit 64a2989 (PR #55): suite intera sul sito, Chromium e WebKit, 594 test superati, 0 falliti, 12 saltati (tocchi reali, solo in Chromium), 2,1 minuti.
- Serie intere senza errori (#17): `registraProblemi`, in `tests/supporto/problemi.ts`, raccoglie errori in console, eccezioni, risposte 4xx e 5xx, file mancanti e richieste ad altri host. Va chiamata prima di aprire la pagina. La usano `s10-percorso-completo`, `s9-dispositivo` e i test di serie intera di `s7-serie`, rigori e punizioni: S10.1-S10.3 valgono così per entrambe le modalità senza giocare altre serie.
- Indirizzo nell'invito (S9.2, #17): si apre la pagina con `?seed=1` e il testo atteso è `baseURL` senza parametri, così lo stesso test vale in locale e sul sito.

Restano manuali: S9.5 e S9.6 su un telefono reale, perché il WebKit di Playwright non è Safari per iOS.

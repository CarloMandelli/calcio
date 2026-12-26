# Architettura

Fonte: `docs/spec.md`. Etichette: **[V]** verificato il 2026-12-26 con prove usa e getta, **[S]** stima o scelta da confermare durante lo sviluppo.

## 1. Stack

Sito statico in TypeScript: DOM/CSS per i comandi, Canvas 2D per la scena, nessuna libreria nel gioco pubblicato.

| Pacchetto (tutti `devDependencies`) | Versione esatta | Perché |
|---|---|---|
| `typescript` | 7.1.2 | Tipi sulle interfacce tra moduli; si usa solo `tsc --noEmit` |
| `vite` | 8.4.6 | Server locale e build statica con percorso base |
| `vitest` | 5.1.2 | Unit test in Node, un worker per file, stessa configurazione di Vite |
| `@playwright/test` | 1.66.1 | Chromium e WebKit con tocco e orologio controllabile |
| `@types/node` | 24.19.5 | Tipi per configurazioni e test, allineati alla CI |

- `dependencies` resta vuoto. Versioni senza `^` o `~`, `save-exact=true` in `.npmrc`, `package-lock.json` nel repository, `"engines": { "node": ">=24" }`.
- **[V]** `npm ci`, `tsc`, Vitest e build funzionano con Node 26.15.0. `tsc`, Vitest e build funzionano anche con Node 24.24.0. `npm audit`: 0 vulnerabilità.
- Scartati: Three.js e Phaser (peso e funzioni superflue per una scena con un pallone e pochi personaggi), motori fisici (servono controllo fine e riproducibilità), framework UI (poche schermate).
- Obiettivo di peso **[S]**: JavaScript entro 50 kB gzip.

## 2. Cartelle e moduli

```
index.html
vite.config.ts  playwright.config.ts  tsconfig.json  .npmrc
src/
  main.ts                    avvio: collega i moduli, legge ?seed
  stile.css
  comune/                    tipi.ts, vettori.ts, casuale.ts
  fisica/                    costanti.ts, lancio.ts, pallone.ts, contatti.ts
  avversari/                 parametri.ts, portiere.ts, barriera.ts
  simulazione/               scenario.ts, tiro.ts
  gioco/                     stato.ts, potenza.ts
  input/                     mira.ts, pulsante-tira.ts
  rendering/                 proiezione.ts, scena.ts, interfaccia.ts
  piattaforma/               dispositivo.ts
tests/
  unit/                      *.test.ts
  unit/difficolta/           rigori, punizioni-sinistra, punizioni-centro, punizioni-destra
  e2e/                       *.spec.ts
  supporto/                  griglia, misura della difficoltà, gesti Playwright
```

| Modulo | Responsabilità | Può importare |
|---|---|---|
| `comune` | Tipi, vettori, generatore casuale | niente |
| `fisica` | Lancio, volo, rimbalzi, contatti geometrici | `comune` |
| `avversari` | Posizione iniziale, scelte e movimento di portiere e barriera | `comune`, `fisica` |
| `simulazione` | Crea lo scenario, avanza il tiro, decide l'esito | `comune`, `fisica`, `avversari` |
| `gioco` | Fasi, serie, punteggio, curva di potenza | `comune`, `simulazione` |
| `input` | Trasforma i gesti in comandi | `comune`, `gioco/potenza` |
| `rendering` | Disegna scena e interfaccia, sola lettura | `comune`, tipi di `gioco` e `simulazione` |
| `piattaforma` | Smartphone, orientamento | niente |

**Regola:** `comune`, `fisica`, `avversari`, `simulazione` e `gioco` sono puri: niente DOM, `Date`, `performance`, `Math.random` o API di Vite. Così girano in Node e anche i test Playwright possono importarli. Le costanti stanno solo in `costanti.ts` e `parametri.ts`.

### Interfacce

```ts
type Vec3 = { x: number; y: number; z: number }
type Modalita = 'rigori' | 'punizioni'
type Esito = 'Gol' | 'Parata' | 'Palo' | 'Barriera' | 'Fuori'
type Comando = { u: number; v: number; potenza: number }      // potenza 0-1
type Casuale = () => number                                   // [0, 1)

// fisica
puntoValido(u: number, v: number): { u: number; v: number }
lancia(modalita: Modalita, partenza: Vec3, c: Comando, opzioni?: { effetto: boolean }): Pallone
avanza(p: Pallone, dt: number, opzioni?: { aria: boolean }): void

// simulazione
creaScenario(modalita: Modalita, seed: number, partenza?: Vec3): Scenario  // partenza fissa per S8.2
creaTiro(s: Scenario, c: Comando, opzioni?: { portiere: boolean }): Tiro
tiro.passo(): void                 // avanza di DT
tiro.istantanea(): Istantanea      // tempo, pallone, portiere, giocatori della barriera, esito | null
simulaTiro(s: Scenario, c: Comando, opzioni?): { esito: Esito; tempo: number; arrivo: Vec3; ultimoContatto: string | null }

// gioco
riduci(stato: StatoGioco, evento: EventoGioco): StatoGioco
potenzaDopo(ms: number): number    // triangolo 0-1-0 in 2400 ms, periodico
```

### Flusso

Fasi: `scelta` → `mira` → `carica` → `volo` → `esito` → `mira` (tiro successivo) oppure `fine`.

- `carica` torna a `mira` se si rilascia sotto il 10% o fuori dal pulsante, con `pointercancel`, pagina nascosta o rotazione. Il tiro non conta.
- "Ruota il telefono" è un velo sopra la fase corrente, non una fase: lo stato non cambia. Un tiro già in volo prosegue.
- "Apri dal telefono" si decide all'avvio, quando il gioco non viene creato.
- Prototipo: parte da `mira` in `rigori`; da `esito` si torna a `mira` con "Riprova".

## 3. Coordinate e unità

Metri, secondi, radianti; gradi solo nelle costanti con suffisso `_GRADI`.

- Origine: centro della porta, a terra. **x** a destra vista da chi calcia, **y** in alto, **z** dalla porta verso il campo.
- La linea di porta è `z = 0`. Il rigore parte da `(0; 0,11; 11)`. Il pallone viaggia verso z decrescente.
- Punto di impatto `(u, v)` in frazioni del raggio: `u > 0` a destra, `v > 0` in alto, `hypot(u, v) ≤ 0,8`. Un punto esterno si riporta al bordo lungo il raggio.

## 4. Modello fisico

### Lancio
Con `q = (potenza − 0,1) / 0,9`:

| Grandezza | Formula |
|---|---|
| Velocità `s` | rigori `12 + 18q`, punizioni `15 + 17q` |
| Elevazione | `v ≥ 0`: `5° · (1 − v/0,8)`; `v < 0`: `5° + 25° · (−v/0,8)` |
| Azimut | direzione del centro porta, meno `16° · (1 − 0,45q) · u/0,8` (positivo = destra) |
| Effetto laterale | `ω = 0,20 · u · s / r` attorno a +y |
| Effetto verticale | `ω = 0,12 · (−v/0,8) · s / r` attorno a `(cos az; 0; sin az)` |

Più il tiro è forte, meno si allarga: serve a non rendere imparabili gli angoli alla massima potenza. Il tiro non ha errore casuale (S4.9).

### Volo
- `g = 9,81`, massa 0,43 kg, raggio 0,11 m, aria 1,2 kg/m³, `K = ½ · ρ · π r² / m`.
- Resistenza: `−K · 0,25 · |v| · v`.
- Effetto (Magnus): modulo `K · Cl · |v|²`, direzione `ω × v`, `Cl = min(0,30; r|ω|/|v|)`. L'effetto resta costante in volo.
- Integrazione al punto medio: accelerazione → velocità a metà passo → posizione → accelerazione a metà passo → velocità.

### Contatti
Pallone come sfera, ostacoli come capsule (segmento con raggio). Si corregge la compenetrazione, poi la velocità. Gli avversari sono trattati come fermi nell'urto, quindi l'energia non aumenta.

| Superficie | Restituzione normale | Componente tangente | Effetto dopo |
|---|---|---|---|
| Terreno | 0,60 | attrito 0,30 | × 0,7 |
| Pali e traversa (raggio 0,06; asse in `z = 0`) | 0,70 | attrito 0,20 | × 0,7 |
| Portiere | 0,30 | × 0,2 | 0 |
| Barriera | 0,30 | × 0,3 | 0 |

- Attrito: la velocità tangente cala di `μ · (1 + e) · |vn|`, senza invertirsi.
- Terreno: con velocità normale sotto 0,3 m/s il pallone rotola e rallenta di 0,6 m/s².

### Passo ed esito
- `DT = 1/240 s`. Ordine: volo, terreno, portiere, barriera, pali, linea di porta, fine.
- Il ciclo di disegno accumula il tempo reale ed esegue passi interi; un fotogramma vale al massimo 0,1 s. L'interpolazione serve solo al disegno.
- Il tiro finisce quando `z ≤ −0,11`: è gol se `|x| < 3,66` e `y < 2,44`. Finisce anche se il pallone torna indietro oltre `z = 2`, se è sotto 0,3 m/s o dopo 5 s simulati.
- Se non è gol, l'esito è l'ultimo contatto con portiere, palo o barriera; altrimenti `Fuori`.

## 5. Avversari

### Portiere
"Corpo" in S5.2 e S5.4 significa il suo **centro**, a 0,95 m di altezza da fermo; mani e braccia possono essere più veloci.

1. Rigori: parte da `x = 0`. Punizioni: tra 0,3 e 1,0 m dal centro, dal lato opposto al palo coperto.
2. Alla partenza la simulazione calcola il punto di arrivo del pallone senza ostacoli. Zona: centro se `|x| ≤ 1,0`, altrimenti sinistra o destra.
3. Con probabilità `L` legge la zona giusta, altrimenti sceglie a caso una delle tre. Rigori: `L` sale da 0 a 0,55 quando il tempo di volo va da 0,42 a 0,72 s. Punizioni: `L = 0,40`.
4. Zona giusta: mira al punto di arrivo con errore gaussiano di 0,15 m per asse, limitato a `|x| ≤ 3,8` e `0,15 ≤ y ≤ 2,5`. Zona sbagliata: `(±2,0; 0,9)` o il centro.
5. Ritardo uniforme 0,05-0,15 s, poi accelerazione 40 m/s² fino a 6 m/s.
6. Tuffo laterale: il centro va verso il bersaglio e si ferma a 1,26 m. Capsula di raggio 0,20 m che in 0,2 s ruota da verticale verso il bersaglio: 0,8 m dietro il centro, da 0,95 a 1,40 m davanti. Centro mai sotto 0,20 m, estremi mai sotto 0,15 m.
7. Centro: si sposta solo di lato. Capsula verticale di raggio 0,30 m, da 0,1 a 1,6 m, che sale a 2,3 m.

### Barriera
- Centro a 9,15 m dal pallone verso il palo più vicino; giocatori a 0,50 m l'uno dall'altro, perpendicolari a quella direzione. Zona centrale: palo scelto dal seed.
- Giocatore: capsula verticale alta 1,80 m, raggio 0,25 m.
- Salto unico per tutti: ritardo uniforme 0-0,3 s, altezza uniforme 0,3-0,5 m, moto balistico.

### Partenza delle punizioni
Zona con probabilità 1/3 ciascuna; distanza uniforme 18-25 m; `x` uniforme in ±3 m al centro, 6-12 m ai lati.

## 6. Seed

- Generatore `mulberry32` in `comune/casuale.ts`, con rimescolamento del seed, perché i test usano seed consecutivi.
- `?seed=<intero 0-4294967295>` fissa il seed della serie. Se manca o non è valido si usa `crypto.getRandomValues`.
- Seed di ogni tiro = `mescola(seedSerie, indice)`, con indice che cresce anche dopo "Riprova", "Rigioca" e "Cambia modalità". Un tiro annullato non lo fa crescere.
- `creaScenario` estrae **subito** tutti i valori casuali, comprese le scelte del portiere, in ordine fisso e in numero costante. La potenza e il punto non cambiano quindi le estrazioni.
- Unit test: seed passato a `creaScenario`. E2E: `?seed=`.

## 7. Input, rendering e piattaforma

- Pointer Events, solo puntatore primario. `touch-action: none` e `user-select: none` sui comandi, `contextmenu` annullato.
- "Rilascio fuori" si decide confrontando le coordinate di `pointerup` con il rettangolo del pulsante: con il tocco il puntatore resta catturato e `pointerleave` non è affidabile.
- La potenza si calcola dai tempi di pressione e rilascio con `performance.now()`, non dall'ultimo fotogramma disegnato.
- Canvas per campo, porta, pallone in volo e avversari, con `devicePixelRatio` limitato a 2 **[S]**. DOM per pallone da colpire, pulsanti, potenza, punteggio, esito e inviti.
- `proiezione.ts` è l'unico punto che converte metri in pixel. Valori visivi e inquadratura sono in `docs/design.md`.
- Smartphone: `matchMedia('(pointer: coarse)')` e `min(screen.width, screen.height) ≤ 500`. Orientamento: `matchMedia('(orientation: portrait)')`.
- Solo caratteri di sistema e risorse locali (D14).

### Stato leggibile dai test
`<main id="gioco">` espone attributi di sola lettura, sempre presenti anche in produzione: `data-fase`, `data-modalita`, `data-seed`, `data-tiro`, `data-gol`, `data-esito`, `data-potenza` (0-100), `data-u`, `data-v`. Non esistono comandi nascosti per i test.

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

Un file per scenario, così Vitest li esegue in parallelo; timeout di 120 s per test.

**[V]** Sul computer locale, in sequenza: 311.000 simulazioni in circa 20 s contro 616.000 in circa 41 s senza abbandono, con gli stessi massimi. **[S]** In CI, in parallelo, meno di un minuto.

### E2E (Playwright)
- Progetti: `chromium` (da `Pixel 7`) e `webkit` (da `iPhone 13`), entrambi a 360 × 640. S9.4 si ripete a 390 × 844.
- Impostare **sia `viewport` sia `screen`**: **[V]** cambiando solo `viewport`, `screen` resta quello del dispositivo di partenza e falsa S9.1.
- `webServer` esegue `npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort`, con `reuseExistingServer: false`. I test provano quindi la build vera sotto `/calcio/` e non ne presuppongono una già fatta.
- Tempo: `page.clock.install()` prima di `goto`, poi `pauseAt` e `runFor`. **[V]** In entrambi i motori controlla `performance.now()` e `requestAnimationFrame`: 600 ms simulati danno esattamente 600 ms.
- Pressione prolungata: `dispatchEvent` con `pointerdown` e `pointerup`, `pointerType: 'touch'`, `isPrimary: true` e coordinate `clientX`/`clientY`. Per i tocchi brevi, `tap()`.
- Esito atteso: il test importa `simulaTiro`, lo calcola con lo stesso seed e comando e lo confronta con `data-esito`.
- S10.3: ogni richiesta registrata deve avere lo stesso host della pagina.
- Sito pubblicato (S10.1, S10.2): `E2E_BASE_URL=https://carlomandelli.github.io/calcio/ npm run test:e2e`. Con questa variabile `webServer` non parte. Si esegue a mano dopo il deploy.

Restano manuali: S9.5 e S9.6 su un telefono reale, perché il WebKit di Playwright non è Safari per iOS.

## 9. Contratto npm e pubblicazione

| Comando | Contenuto |
|---|---|
| `npm run dev` | `vite` |
| `npm test` | `tsc --noEmit && vitest run` |
| `npm run test:e2e` | `playwright test` |
| `npm run build` | `tsc --noEmit && vite build`, output in `dist/` |

- `base: '/calcio/'` in `vite.config.ts`, minuscolo come il repository. Le risorse si importano dal codice o usano `import.meta.env.BASE_URL`, mai percorsi che iniziano con `/`.
- Vitest include solo `tests/unit/**/*.test.ts`, Playwright solo `tests/e2e`.
- Il workflow attuale va bene così. Miglioria facoltativa: `npx playwright install --with-deps chromium webkit`, per non scaricare Firefox.

## 10. Verifica delle soglie

**[V]** Un prototipo usa e getta con le formule e i parametri delle sezioni 4 e 5 rispetta insieme le soglie provate. I coefficienti sono valori di partenza plausibili, non misure reali. Nel codice vero le percentuali possono spostarsi di qualche punto: il prototipo estrae i valori casuali in un ordine diverso da quello della sezione 6.

| Criterio | Soglia | Ottenuto |
|---|---|---|
| S4.2 | entro 1% | errore trascurabile (circa 10⁻¹³ m) |
| S4.3 | più lento con aria | 19,8 contro 23,0 m/s |
| S4.4 | mai decrescente | 0; 1,3; 2,5; 3,8; 5; 11,3; 17,5; 23,8; 30° |
| S4.5 | speculare entro 1 cm | differenza 0 |
| S4.6 | ≥ 0,5 m; ≤ 0,05 m | 2,11 m; 0 m |
| S5.3 | ≥ 10% ciascuna | minimo 14,3% su tutte le combinazioni |
| S5.5 | almeno una per angolo e una fuori | angoli bassi 33 per lato, **alti 2 per lato**; 154 non segnano |
| S6.8 | almeno una per zona | 140-189 senza toccare la barriera; in ogni zona almeno una le passa sopra |
| S7.3 | entro 6 s | massimo 4,2 s su 40.000 tiri |
| S8.1 | 65-85% | 71,6% |
| S8.2 | 40-70% | sinistra 63,8%, centro 52,9%, destra 62,1% |
| S8.3 | ≤ 40% | 33,9% |

Altre prove **[V]**:
- 4000 comandi a caso fuori griglia per ciascuno di tre scenari (rigori, sinistra, centro) non hanno trovato tiri migliori: massimi 72%, 59% e 52%.
- Stessi risultati con Node 24 e 26.
- Tra 240 e 960 Hz il punto di arrivo cambia di meno di 1 mm in volo e di circa 2,5 mm dopo i rimbalzi.

Non provati: distribuzione delle partenze (S6.1), comandi e schermate reali, prestazioni su telefono, tempi in CI.

### Regolare la difficoltà
Lo sviluppatore verifica S8 appena portiere o barriera cambiano. Ordine di intervento:
1. probabilità di lettura `L`, separata per rigori e punizioni;
2. errore di mira del portiere;
3. ritardo, entro S5.2.

Non toccare le velocità di S3.5 né aggiungere errore al tiro. Margini stretti: S8.3 (6 punti), S8.2 ai lati (6 punti), S8.1 verso il basso (7 punti), S5.5 negli angoli alti.

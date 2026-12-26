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
- Effetto (Magnus): modulo `K · Cl · |v|²`, direzione `ω × v`, `Cl = min(0,30; r|ω|/|v|)`. L'effetto resta costante in volo e nel rotolamento: cala solo negli urti, secondo la tabella dei contatti.
- Integrazione al punto medio: accelerazione → velocità a metà passo → posizione → accelerazione a metà passo → velocità.

### Contatti
Pallone come sfera, ostacoli come capsule (segmento con raggio). Gli avversari sono trattati come fermi nell'urto, nella posizione di fine passo, quindi l'energia non aumenta.

| Superficie | Restituzione normale | Componente tangente | Effetto dopo |
|---|---|---|---|
| Terreno | 0,60 | attrito 0,30 | × 0,7 |
| Pali e traversa (raggio 0,06; asse in `z = 0`) | 0,70 | attrito 0,20 | × 0,7 |
| Portiere | 0,30 | × 0,2 | 0 |
| Barriera | 0,30 | × 0,3 | 0 |

- Attrito: la velocità tangente cala di `μ · (1 + e) · |vn|`, senza invertirsi.
- Terreno: il pallone torna ad altezza 0,11 m e rimbalza. Con velocità normale sotto 0,3 m/s rotola e rallenta di 0,6 m/s².
- Pali, traversa e portiere: si cerca il primo tocco lungo il tratto percorso nel passo. Il pallone torna in quel punto e lì si calcola il rimbalzo; il resto del passo si perde. A 30 m/s un passo è lungo 12,5 cm: controllare solo la posizione finale farebbe sfuggire i tocchi di striscio.
- Portiere e palo toccati nello stesso passo: vale solo il contatto che avviene prima lungo il percorso.
- Portiere che, muovendosi, finisce sul pallone: lo sposta solo lungo z, dal lato della linea in cui si trova il centro del pallone. Portiere e pali stanno nel piano della porta, quindi così il pallone non entra in un palo o nel terreno e non guadagna quota. Se il pallone si sta già allontanando, velocità ed effetto non cambiano, ma il tocco conta per l'esito; se però nello stesso passo tocca anche un palo, vale il palo.

### Passo ed esito
- `DT = 1/240 s`. Ordine: volo, terreno, portiere, barriera, pali, linea di porta, fine.
- Il ciclo di disegno accumula il tempo reale ed esegue passi interi; un fotogramma vale al massimo 0,1 s. L'interpolazione serve solo al disegno.
- Il tiro finisce quando `z ≤ −0,11`: è gol se `|x| < 3,66` e `y < 2,44`. Gol e punto di arrivo si valutano nel punto interpolato in cui il percorso attraversa `z = −0,11`, non a fine passo.
- Finisce anche, senza gol, se il pallone torna indietro oltre `z = 2`, se è fermo o dopo 5 s simulati.
- Il pallone è fermo se a fine passo la sua velocità è sotto 0,3 m/s e in quel passo è a terra o ha toccato portiere, barriera, palo o traversa. Un pallone che si appoggia sul portiere è quindi trattenuto: `Parata`, subito. In aria e senza contatti la soglia non vale: un pallone quasi fermo può ancora cadere in porta. Il controllo del gol viene prima.
- Se non è gol, l'esito è l'ultimo contatto con portiere, palo o barriera; altrimenti `Fuori`.

## 5. Avversari

### Portiere
"Corpo" in S5.2 e S5.4 significa il suo **centro**, a 0,95 m di altezza da fermo; mani e braccia possono essere più veloci.

1. Rigori: parte da `x = 0`. Punizioni: tra 0,3 e 1,0 m dal centro, dal lato opposto al palo coperto.
2. Alla partenza la simulazione calcola punto e tempo di arrivo del pallone alla linea `z = 0`, con il terreno ma senza ostacoli. Se non ci arriva, usa la posizione finale entro 5 s. Zona: centro se `|x| ≤ 1,0`, altrimenti sinistra o destra.
3. Con probabilità `L` legge la zona giusta, altrimenti sceglie a caso una delle tre. Rigori: `L` sale da 0 a 0,55 quando il tempo di volo va da 0,42 a 0,72 s. Punizioni: `L = 0,40`.
4. Zona giusta: mira al punto di arrivo con errore gaussiano di 0,15 m per asse, limitato a `|x| ≤ 3,8` e `0,15 ≤ y ≤ 2,5`. Zona sbagliata: `(±2,0; 0,9)` o il centro.
5. Ritardo uniforme 0,05-0,15 s, poi il centro va in linea retta alla posizione finale, con accelerazione 40 m/s² fino a 6 m/s, e lì si ferma.
6. Tuffo laterale: il centro va verso il bersaglio e si ferma a 1,26 m **dal bersaglio**, che le mani raggiungono. Se il bersaglio è già a portata di mani, il centro si sposta comunque di 0,3 m verso di esso, così il movimento richiesto da S5.2 c'è sempre. Capsula di raggio 0,20 m che in 0,2 s ruota da verticale verso il bersaglio: 0,8 m dietro il centro, da 0,95 a 1,40 m davanti. Centro mai sotto 0,20 m, estremi mai sotto 0,15 m.
7. Centro: il corpo si sposta di lato fino alla `x` del bersaglio e sale da 0,95 a 1,20 m, metà della capsula a braccia alzate. La salita fa muovere anche chi non deve spostarsi di lato (S5.2). La capsula resta verticale e in 0,2 s passa da quella in piedi (raggio 0,20 m, da 0,15 a 1,90 m) a quella finale (raggio 0,30 m, da 0,10 a 2,30 m).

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
- `creaScenario` estrae **subito** tutti i valori casuali, comprese le scelte del portiere, in ordine fisso e in numero costante. La potenza e il punto non cambiano quindi le estrazioni. Il portiere ne usa cinque: lettura, zona casuale, due per l'errore di mira, ritardo.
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

Un file per scenario, così Vitest li esegue in parallelo; timeout di 120 s per test. Per gli altri unit test il limite è 30 s.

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

**[V]** Le soglie provate sono rispettate. "Codice" indica una misura su `src/`, con i parametri delle sezioni 4 e 5; "prototipo" una prova usa e getta con le stesse formule, da ripetere sul codice quando esisteranno le punizioni. Il prototipo azzerava l'effetto nel rotolamento ed estraeva i valori casuali in un altro ordine: le sue percentuali possono spostarsi di qualche punto. I coefficienti sono valori plausibili, non misure reali.

| Criterio | Soglia | Ottenuto | Fonte |
|---|---|---|---|
| S4.2 | entro 1% | errore trascurabile (circa 10⁻¹³ m) | prototipo |
| S4.3 | più lento con aria | 19,8 contro 23,0 m/s | prototipo |
| S4.4 | mai decrescente | 0; 1,3; 2,5; 3,8; 5; 11,3; 17,5; 23,8; 30° | prototipo |
| S4.5 | speculare entro 1 cm | differenza 0 | prototipo |
| S4.6 | ≥ 0,5 m; ≤ 0,05 m | 2,11 m; 0 m | prototipo |
| S5.2 | si muove entro 0,3 s | a 0,3 s il centro si è spostato di almeno 0,25 m | codice |
| S5.3 | ≥ 10% ciascuna | minimo 12,3% su tutte le combinazioni | codice |
| S5.5 | almeno una per angolo e una fuori | angoli bassi 37 per lato, **alti 2 per lato**; 154 non segnano | codice |
| S6.8 | almeno una per zona | 140-189 senza toccare la barriera; in ogni zona almeno una le passa sopra | prototipo |
| S7.3 | entro 6 s | massimo 5 s, il limite del §4; ci arrivano 64 tiri su 40.040 | codice |
| S8.1 | 65-85% | 69,5% | codice |
| S8.2 | 40-70% | sinistra 63,8%, centro 52,9%, destra 62,1% | prototipo |
| S8.3 | ≤ 40% | 33,2% sui seed 1000-1999, 30,2% sui seed 0-999 | codice |

S8.3 si misura sui seed 1000-1999, come la seconda misura di S8.1.

Altre prove **[V]**:
- Pallone fermo, codice con la regola del §4: su 231.000 rigori della griglia (300 seed) e 320.000 fuori griglia, il pallone non resta mai in aria sotto 0,3 m/s per più di 0,08 s. Lo stesso vale per 320.000 tiri dalle partenze delle punizioni, con il portiere spostato di 0,3-1,0 m e senza barriera; velocità di tiro e lettura erano quelle dei rigori.
- Rigori, codice: 4000 comandi a caso fuori griglia non hanno trovato un tiro migliore (69,1%).
- Punizioni da sinistra e dal centro, prototipo: stessa prova, massimi 59% e 52%.
- Effetto nel rotolamento, codice: conservarlo o azzerarlo non cambia S8.1 e S8.3; gli angoli bassi passano da 37 a 33 combinazioni per lato.
- Passo, codice: tra 240 e 960 Hz, a porta vuota e senza tocchi di palo, il punto di arrivo cambia in mediana di 0,02 mm. Dopo i rimbalzi può cambiare di più: 36 mm al 99° percentile, 89 mm al massimo. Nessun esito cambia. `DT` è fisso e non dipende dai fotogrammi, quindi S4.8 non ne risente; cambiarlo richiede di rimisurare S8.

Non provati: distribuzione delle partenze (S6.1), comandi e schermate reali, prestazioni su telefono, tempi in CI.

### Regolare la difficoltà
Lo sviluppatore verifica S8 appena portiere o barriera cambiano. Ordine di intervento:
1. probabilità di lettura `L`, separata per rigori e punizioni;
2. errore di mira del portiere;
3. ritardo, entro S5.2.

Non toccare le velocità di S3.5 né aggiungere errore al tiro. Margini stretti: S5.3 (2 punti), S8.1 verso il basso (4 punti), S8.2 ai lati (6 punti), S8.3 (7 punti), S5.5 negli angoli alti. Alzare `L` abbassa S5.3 e S8.1.

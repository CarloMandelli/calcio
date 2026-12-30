# Architettura

Fonte: `docs/spec.md`. Etichette: **[V]** verificato il 2026-12-26 con prove usa e getta, **[S]** stima o scelta da confermare durante lo sviluppo. **[P27]**: misurato il 2026-12-27 su una copia usa e getta di `src/` con le regole nuove dei §4 e §5. Sono nel codice dalle card #34, #35 e #12. **[P29]**: misurato il 2026-12-29 su una copia usa e getta del ramo `card/12`, con barriera e portiere delle punizioni scritti secondo i §4-§6; nel codice dalle card #13 e #14. **[CI29]**: letto il 2026-12-29 nei log della CI, PR #45 e #46.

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
  input/                     mira.ts, pulsante-tira.ts, rigioca.ts
  rendering/                 proiezione.ts, scena.ts, interfaccia.ts, esito.ts, effetto.ts, pallone.ts,
                             figura-portiere.ts, fine-tiro.ts, onda-rete.ts, scia.ts
  piattaforma/               dispositivo.ts
tests/
  unit/                      *.test.ts
  unit/difficolta/           rigori, rigori-fuori-griglia, punizioni-sinistra, punizioni-centro, punizioni-destra
  e2e/                       *.spec.ts
  a-richiesta/               punizioni-fuori-griglia.test.ts: S8.5, fuori da npm test (dalla #17, §8)
  supporto/                  griglia, misura della difficoltà, gesti e serie Playwright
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
type Uscita = 'sinistra' | 'destra' | 'sopra' | 'non-arrivato'   // solo con esito 'Fuori'
type Comando = { u: number; v: number; potenza: number }      // potenza 0-1
type Casuale = () => number                                   // [0, 1)

// fisica
puntoValido(u: number, v: number): { u: number; v: number }
lancia(modalita: Modalita, partenza: Vec3, c: Comando, opzioni?: { effetto: boolean }): Pallone
avanza(p: Pallone, dt: number, opzioni?: { aria: boolean }): void

// simulazione
creaScenario(modalita: 'rigori', seed: number, partenza?: Vec3): ScenarioRigore       // partenza fissa per S8.2
creaScenario(modalita: 'punizioni', seed: number, partenza?: Vec3): ScenarioPunizione
creaScenario(modalita: Modalita, seed: number, partenza?: Vec3): Scenario             // dalla #16
type OpzioniTiro = {
  portiere?: boolean               // predefinito true
  barriera?: boolean               // predefinito true; nei rigori non ha effetto
  arrivoPrevisto?: ArrivoPrevisto  // già calcolato per la stessa partenza e lo stesso comando
}
creaTiro(s: Scenario, c: Comando, opzioni?: OpzioniTiro): Tiro
tiro.passo(): void                 // avanza di DT
tiro.finito(): boolean             // senza costruire l'istantanea
tiro.istantanea(): Istantanea      // tempo, pallone, portiere, giocatori della barriera, esito | null, uscita | null
simulaTiro(s: Scenario, c: Comando, opzioni?: OpzioniTiro): { esito: Esito; tempo: number; arrivo: Vec3; ultimoContatto: string | null; uscita: Uscita | null }

// gioco
riduci(stato: StatoGioco, evento: EventoGioco): StatoGioco
potenzaDopo(ms: number): number    // triangolo 0-1-0 in 2400 ms, periodico
```

**Avversari assenti.** Le due opzioni sono indipendenti e tolgono l'avversario solo dal tiro: lo scenario e le estrazioni non cambiano.

| Misura | `portiere` | `barriera` |
|---|---|---|
| S4.10, S6.9 | `false` | `false` |
| S6.8 | `false` | presente |
| Gioco, S8.2 | presente | presente |

Dalla #13 `{ portiere: false }` da solo lascia quindi la barriera: i test delle punizioni senza avversari devono passare anche `barriera: false`.

**Scenario delle punizioni.** Contiene partenza, barriera (palo coperto, posizioni dei giocatori, ritardo e altezza del salto) e portiere. **Non** conserva la zona, che si può sempre ricavare: è centrale se `|x| ≤ 3`, altrimenti laterale dal lato del segno di `x`. La ricava solo `estraiBarriera` in `avversari/barriera.ts`, dalla partenza effettiva, usando il limite di `ZONE_PUNIZIONE`. Così una partenza fissa ha la barriera giusta anche se il seed aveva estratto un'altra zona. Il portiere non usa la zona ma il palo coperto.

`Istantanea.barriera` contiene i piedi di ogni giocatore, `null` se la barriera manca. `creaVolo` li interpola come il portiere.

### Flusso

Fasi: `mira` → `carica` → `volo` → `esito` → `mira` (tiro successivo) oppure `fine`. La #16 aggiunge `scelta`, prima di `mira`.

| Evento | Vale in | Effetto |
|---|---|---|
| `punto`, `premi` | `mira` | sposta il punto; passa a `carica` |
| `potenza`, `rilascia`, `interrompi` | `carica` | aggiorna la potenza; passa a `volo` o torna a `mira` |
| `concludi` | `volo` | passa a `esito`; solo qui si conta il gol |
| `prosegui` | `esito` | tiri 1-4: prepara il successivo; tiro 5: passa a `fine` |
| `rigioca` | `fine` | tiro 1 della stessa modalità, gol a zero |

In ogni altra fase l'evento non cambia lo stato.

- `carica` torna a `mira` se si rilascia sotto il 10% o fuori dal pulsante, con `pointercancel`, pagina nascosta o rotazione. Il tiro non conta.
- "Ruota il telefono" è un velo sopra la fase corrente, non una fase: lo stato non cambia. Un tiro già in volo prosegue.
- "Apri dal telefono" si decide all'avvio, quando il gioco non viene creato.
- **Attesa dopo l'esito (S7.6, D25).** I 2 s si contano sommando i fotogrammi in cui l'esito è visibile, non con un timer: si fermano da soli con la pagina nascosta e, per scelta, sotto "Ruota il telefono". `main.ts` tiene il conto e invia `prosegui`. A fine serie non resta nulla di acceso.
- **Scambio di schermata.** Comandi di schermate diverse occupano gli stessi punti. `osservaScambio` (`input/rigioca.ts`) registra in quale schermata comincia ogni gesto e fa ignorare quelli iniziati altrove e il secondo tocco entro 300 ms. Un tocco isolato vale subito; tastiera e tecnologie assistive non passano da qui.
- Fino alla #16 si parte da `mira` in `rigori`.

### Focus e "Tira" (#37)
- Il focus si sposta solo al cambio di schermata, verso il titolo (design §9). `main.ts` chiama `portaFocusAlTitolo` quando cambia la schermata visibile, non a ogni tiro.
- In `volo` ed `esito` "Tira" usa `aria-disabled="true"` al posto di `disabled`, così non perde il focus. Il browser quindi non blocca più i tocchi: li ignora `collegaTira` con la funzione `ignora` passata da `main.ts`, che comprende `stato.fase !== 'mira'`. Senza, una pressione in `esito` aprirebbe un gesto che finisce nel tiro successivo.
- **Un tocco ignorato non sposta il focus.** Servono due cose insieme:
  - "Tira" disattivato riceve i tocchi: non ha `pointer-events: none`. Con quella regola, in Chromium il tocco finiva sull'elemento sotto, che non può avere il focus, e "Tira" lo perdeva. In `stile.css` resta un solo selettore per l'aspetto, `#tira[aria-disabled='true'] .faccia`. I doppi tocchi si riconoscono comunque, perché `osservaScambio` ascolta su `#gioco` in cattura.
  - Se `ignora()` è vero, `collegaTira` annulla anche `mousedown`: WebKit altrimenti toglierebbe il focus al pulsante toccato.

### Modalità e punizioni a schermo (#16)

**Stato.** In `scelta` non esistono tiro né scenario, quindi lo stato diventa un'unione e il compilatore indica chi li usa senza controllare:
```ts
type StatoScelta = { fase: 'scelta'; seedSerie: number; indice: number }  // indice del prossimo tiro
type StatoPartita = { fase: 'mira' | 'carica' | 'volo' | 'esito' | 'fine'; modalita: Modalita; scenario: Scenario /* e gli altri campi di oggi */ }
type StatoGioco = StatoScelta | StatoPartita
```
| Evento nuovo | Vale in | Effetto |
|---|---|---|
| `{ tipo: 'scegli', modalita }` | `scelta` | tiro 1 della modalità, con lo stesso `indice` |
| `{ tipo: 'cambia-modalita' }` | `fine` | `scelta`, con `indice + 1` |

- `statoIniziale(seed)` dà `scelta` con indice 0: il primo rigore resta `mescola(seed, 0)` e i seed dei test non cambiano. Quattro file di unit test lo usano come tiro pronto (`s2-scelta-punto`, `s3-fasi`, `s7-serie`, `stato-iniziale`): passano da una funzione comune in `tests/supporto/stato.ts`, che applica anche `scegli`.
- `rigorePronto` diventa `tiroPronto(modalita, …)`. `ModalitaGiocabile` sparisce. La terza firma di `creaScenario` accetta un valore `Modalita` generico; le prime due restano, perché i test usano i tipi precisi.
- In `scelta` gli attributi `data-*` del §7 restano presenti, vuoti tranne `data-fase` e `data-seed`.

**Schermate.** `#scelta` è una sezione dentro `#gioco`, come `#fine`: velo, `inert` e `osservaScambio` la coprono senza altro codice. La schermata di tiro si crea una volta sola; titolo nascosto, nome del canvas e modalità nella fine serie si aggiornano dallo stato. In `scelta` `disegna()` non fa nulla e `aggiornaSchermataGioco` aggiorna solo gli attributi `data-*`.
- `#scelta` precede `#fine` nel DOM e contiene il proprio `h1`: `#gioco > h1` resta il titolo nascosto del tiro.
- In `scelta` la schermata di tiro è nascosta con `visibility: hidden`, come in `fine`, non con `display: none`: conserva le misure e il primo disegno, che avviene prima di `aggiorna()`, trova il canvas già largo.

**Focus.** Oggi `schermataAperta` (`main.ts`) e `portaFocusAlTitolo` (`interfaccia.ts`) distinguono solo tiro e fine, ciascuna per conto proprio: con una terza fase manderebbero il focus al titolo del tiro, invisibile.
- `Schermata` passa in `comune/tipi.ts`. `SchermataGioco` contiene `titoli: Record<Schermata, HTMLElement>` e `portaFocusAlTitolo(schermata, aperta)` riceve il valore di `schermataAperta()`: la distinzione sta in un punto solo e il compilatore segnala un titolo mancante. Con il velo aperto vince sempre il titolo del velo.
- `scegli` e `cambia-modalita` passano da `prosegui`, come `rigioca`: il confronto tra schermata prima e dopo sposta già il focus, dopo `aggiorna()`, perché un titolo ancora nascosto non può riceverlo. Verso `scelta`, `prosegui` non prepara l'istantanea, perché non c'è scenario.
- All'avvio `portaFocusAlTitolo` non si chiama. Se il telefono ruota durante la scelta, al ritorno il focus va al titolo della scelta.

**Doppi tocchi.** `Schermata` diventa `'scelta' | 'tiro' | 'fine'`; la regola di `osservaScambio` non cambia. `input/rigioca.ts` diventa `input/pulsanti.ts` e `collegaRigioca` diventa `collegaPulsante`, usato da "Punizioni", "Rigori", "Rigioca" e "Cambia modalità", ciascuno con `!inVerticale() || ignora(<propria schermata>)`, come "Rigioca" oggi. Se il tocco è ignorato, `collegaPulsante` annulla anche `mousedown`, come "Tira": altrimenti il secondo tocco su "Cambia modalità" sposterebbe il focus dal titolo a "Rigori". Casi da provare: "Cambia modalità" sopra "Rigori", scelta sopra pallone e "Tira".

**Test E2E da adattare.** `apriTiro` non basta per tutti:

| File | Cosa cambia |
|---|---|
| `tests/supporto/apertura.ts` | Tra `goto` e il controllo di `mira`: attende `data-fase="scelta"`, poi `dispatchEvent('click')` su `#rigori` o `#punizioni`. `modalita` diventa `Modalita` |
| `s9-dispositivo` | Usa `goto`, quindi resta sulla scelta: il titolo atteso è "Punizioni e rigori" e, a 844 × 390, la fase è `scelta` |
| `s9-dispositivo-limiti` | Nessuna modifica: controlla solo `#gioco` e lo scorrimento, che ora riguardano la scelta |
| `s9-ruota-telefono`, "aperto in orizzontale" | Non può usare `apriTiro`: in orizzontale la scelta è ignorata. Apre con `goto`; dopo la rotazione attende `scelta`, i due pulsanti visibili e il focus sul titolo. Gli altri test del file si aprono in verticale e non cambiano |
| `s7-serie`, serie intera | Cerca un solo pulsante, "Rigioca", in basso: ora sono due e "Rigioca" sta 68 px più in alto |
| `s7-serie`, doppio tocco sopra il pallone | Il punto comune tra "Rigioca" e pallone passa dalla metà bassa a quella alta: il controllo finale su `v` cambia segno |
| `s7-esito-limiti`, "il dito già appoggiato quando finisce la serie" | A 30 px dal fondo di "Tira" ora c'è "Cambia modalità": il punto diventa a 30 px dal bordo alto. `traRigiocaE` qui non serve, perché "Rigioca" non è ancora comparso |

**Inquadratura.** Una voce `punizioni` in `INQUADRATURE`, con i valori di design §4. La formula è già generale per partenze di lato. Non si aggiunge altro a `proiezione.ts`.

**Barriera.** `rendering/figura-barriera.ts` è una funzione pura, come quella del portiere: dai piedi in `Istantanea.barriera` dà i contorni in metri. La direzione di lato va dal primo all'ultimo giocatore, quindi non servono zona, palo o normale. `scena.ts` aggiunge un elemento per giocatore all'ordinamento per profondità. Il test confronta i contorni con `capsuleAl`.

**Salto dopo l'esito.** La simulazione è finita e `Istantanea` non cambia. `simulazione/tiro.ts` esporta `piediBarriera(s: Scenario, tempo: number): Vec3[] | null`, che chiama `piediAl` e serve anche a `istantaneaIniziale`. Dopo l'esito `main.ts` passa alla scena l'istantanea finale con la sola barriera aggiornata:
```ts
{ ...istantanea, barriera: piediBarriera(stato.scenario, istantanea.tempo + secondiDallaFine()) }
```
- È la stessa legge con lo stesso tempo, quindi al passaggio non c'è scatto e `rendering` continua a leggere solo `Istantanea.barriera`.
- `avversari/barriera.ts` esporta `fineSalto(b) = ritardo + 2 · √(2h / g)`, al massimo 0,94 s. `scenaFerma` diventa vera solo se è passato anche questo tempo: oggi guarda soltanto `movimento.durata`, che può essere 0, e fermerebbe i giocatori in aria.

**Pallone fermo in aria.** In `fine-tiro.ts` la situazione D con `y > 0,11` e `z > 2` cade in verticale secondo design §4: `durata` è il tempo per arrivare a terra. Negli altri casi D resta 0. Il limite 2 è `distanzaRitorno`, già in `MisureCampo`.

**Rete esterna.** Riguarda solo la situazione B di `fine-tiro.ts` e si prova con unit test.

**Divisione in due card.** Da sola la #16 cambia stato, tutte le schermate, la scena e l'avvio di tutti i test E2E: troppo per un passaggio. Le punizioni diventano giocabili con la prima.

| Card | Contenuto |
|---|---|
| #16, punizioni giocabili | Stato, scelta, "Cambia modalità", focus sulle due schermate nuove, inquadratura, figura e ombre della barriera, salto e pallone che finiscono a terra dopo l'esito, fondo dell'icona "Barriera" |
| #47, rifinitura | Rete esterna, bordo `#FFC53D` sulla barriera, spessore minimo delle linee, triangolo e frasi di lato nelle punizioni, serie intera di punizioni negli E2E, divisione di "sei tiri di seguito" e nuovi pesi della CI (§9) |

Tra le due card un tiro uscito di lato può attraversare a schermo il fianco della rete: l'esito è comunque giusto. L'utente può provare le punizioni dopo la prima; la #17 aspetta entrambe.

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
| Azimut | direzione del centro porta, meno `segno(u) · D(L)`, con `L = \|u\|/0,8` (positivo = destra) |
| Effetto laterale | `ω = 0,20 · u · s / r` attorno a +y |
| Effetto verticale | `ω = 0,12 · (−v/0,8) · s / r` attorno a `(cos az; 0; sin az)` |

Deviazione `D(L)`, con `B = 16° · (1 − 0,45q)`:
- **Punizioni:** `D = B · L`.
- **Rigori:** `D = B · L + (18,5° − B) · max(0, 2L − 1)`. Fino a metà zona laterale (`|u| ≤ 0,4`) vale la formula delle punizioni; oltre, la deviazione cresce in linea retta fino a 18,5° al bordo, uguali a ogni potenza.

`18,5°` è la costante `DEVIAZIONE_AL_BORDO_GRADI`, definita per modalità: dove manca vale `B`, cioè nessuna aggiunta.

Nei rigori, a metà altezza e a porta vuota **[P27]**, il pallone tocca il palo da `|u|` circa 0,70 (tra 0,697 e 0,707 secondo la potenza; il minimo è al 50%) ed esce di lato da circa 0,75 (tra 0,746 e 0,765), a **ogni** potenza dal 10 al 100% **[P29]**. Con `|u| = 0,8` passa a 4,13-4,34 m dal centro. L'errore si impara dal segno sul pallone; il tiro non ha errore casuale (S4.9).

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
- **Appoggio su pali e traversa.** Se il pallone tocca con velocità normale verso il palo sotto 0,05 m/s (`VELOCITA_APPOGGIO`), o se ne sta già allontanando, non rimbalza e il passo **non** si perde: scivola. Si tiene la posizione di fine passo, spinta lungo la normale solo se è dentro il palo, e si toglie la velocità normale entrante. Se la spinta alza il pallone, si riduce la velocità di quanto serve a non aumentare l'energia. La regola non vale se a fine passo il pallone è a terra. Motivo: vedi §10, "Pallone bloccato sulla traversa".
- **Incrocio tra palo e traversa.** Se scivolando sul primo elemento toccato il pallone finirebbe dentro un altro (tolleranza 10⁻⁹ m), scivola su quello più vicino alla posizione di fine passo. Vale solo se anche contro questo la velocità normale è sotto 0,05 m/s e se la nuova posizione è libera; altrimenti il pallone torna al punto del primo tocco e vale il rimbalzo normale.
- Pali, traversa e portiere: negli altri casi si cerca il primo tocco lungo il tratto percorso nel passo. Il pallone torna in quel punto e lì si calcola il rimbalzo; il resto del passo si perde. A 30 m/s un passo è lungo 12,5 cm: controllare solo la posizione finale farebbe sfuggire i tocchi di striscio.
- Portiere e palo toccati nello stesso passo: vale solo il contatto che avviene prima lungo il percorso.
- Portiere che, muovendosi, finisce sul pallone: lo sposta solo lungo z, dal lato della linea in cui si trova il centro del pallone. Portiere e pali stanno nel piano della porta, quindi così il pallone non entra in un palo o nel terreno e non guadagna quota. Se il pallone si sta già allontanando, velocità ed effetto non cambiano, ma il tocco conta per l'esito; se però nello stesso passo tocca anche un palo, vale il palo.

- **Barriera.** Tra i giocatori vale il primo toccato lungo il percorso, saltando quelli da cui il pallone si sta già allontanando. Se un giocatore, saltando o ricadendo, finisce sul pallone, lo sposta solo in orizzontale, lungo la perpendicolare alla barriera e dal lato in cui si trova il pallone, fuori da **tutti** i giocatori: il pallone non guadagna quota e non finisce nel vicino. Il tocco conta per l'esito.

### Passo ed esito
- `DT = 1/240 s`. Ordine: volo, terreno, portiere, barriera, pali, linea di porta, fine.
- Il ciclo di disegno accumula il tempo reale ed esegue passi interi; un fotogramma vale al massimo 0,1 s. L'interpolazione serve solo al disegno.
- Il tiro finisce quando `z ≤ −0,11`: è gol se `|x| < 3,66` e `y < 2,44`. Gol e punto di arrivo si valutano nel punto interpolato in cui il percorso attraversa `z = −0,11`, non a fine passo.
- Finisce anche, senza gol, se il pallone torna indietro oltre `z = 2`, se è fermo o dopo 5 s simulati.
- Il pallone è fermo se a fine passo la sua velocità è sotto 0,3 m/s e in quel passo è a terra o ha toccato portiere, barriera, palo o traversa. Un pallone che si appoggia sul portiere è quindi trattenuto: `Parata`, subito. In aria e senza contatti la soglia non vale: un pallone quasi fermo può ancora cadere in porta. Il controllo del gol viene prima.
- Se non è gol, l'esito è l'ultimo contatto con portiere, palo o barriera; altrimenti `Fuori`.
- **Lato di uscita (S7.8).** `uscita` si decide insieme all'esito, in `simulazione`, dal punto di arrivo. Vale `null` se l'esito non è `Fuori`. Se il pallone non ha superato `z = −0,11`: `non-arrivato`. Altrimenti `sinistra` con `x ≤ −3,66`, `destra` con `x ≥ 3,66`, `sopra` negli altri casi: il lato vince quindi sull'altezza. `gioco` conserva il dato nello stato e `rendering/esito.ts` sceglie la frase; il testo è del designer. Nessun altro modulo ricalcola il lato.
- I contatti con portiere, pali e traversa si calcolano solo se a fine passo il pallone è a meno di 0,6 m dalla linea, da entrambi i lati (`DISTANZA_CONTATTI_PORTA`). Più lontano non possono esserci: il contatto avviene al massimo a 0,41 m e un passo a 30 m/s è lungo 0,125 m. Sulla griglia i risultati sono identici con e senza limite (`limite-contatti.test.ts`). Il limite **non** vale per la barriera, che sta a 9,15 m dal pallone.
- La barriera ha un limite proprio, `DISTANZA_CONTATTI_BARRIERA = 0,6 m`, misurato a fine passo dal **piano verticale** che contiene i giocatori: un prodotto scalare per passo. Il contatto avviene al massimo a 0,36 m dal piano e un passo a 32 m/s è lungo 0,133 m, quindi oltre 0,5 m non può esserci. Le capsule si costruiscono solo entro il limite. **[P29]** Su 9.240 tiri il risultato è identico con e senza limite; la barriera costa circa 0,05 ms per tiro, un terzo in più di un tiro con il solo portiere.
- `simulaTiro` avanza finché `finito()` non diventa vero e costruisce l'istantanea una volta sola, alla fine: farlo a ogni passo ricalcolerebbe il portiere anche lontano dalla porta.

## 5. Avversari

### Portiere
"Corpo" in S5.2 e S5.4 significa il suo **centro**, a 0,95 m di altezza da fermo; mani e braccia possono essere più veloci.

1. Rigori: parte da `x = 0`. Punizioni: distanza uniforme tra 0,3 e 1,0 m dal centro, dal lato opposto al palo coperto. `estraiPortiere(casuale, x = 0)` riceve la posizione già estratta: le sue cinque estrazioni restano uguali nelle due modalità.
2. Alla partenza la simulazione calcola punto e tempo di arrivo del pallone alla linea `z = 0`, con il terreno ma senza ostacoli. Se non ci arriva, usa la posizione finale entro 5 s. Zona: centro se `|x| ≤ 1,0`, altrimenti sinistra o destra.
3. Con probabilità `L` legge la zona giusta, altrimenti sceglie a caso una delle tre. Rigori: `L` sale da 0 a 0,55 quando il tempo di volo va da 0,42 a 0,72 s. Punizioni: `L = 0,40` a ogni tempo di volo. Forma dei parametri, con la crescita solo dove serve:
   ```ts
   type Lettura = { massima: number; crescita?: { tempoMinimo: number; tempoMassimo: number } }
   const LETTURA: Record<Modalita, Lettura> = {
     rigori: { massima: 0.55, crescita: { tempoMinimo: 0.42, tempoMassimo: 0.72 } },
     punizioni: { massima: 0.4 },   // senza crescita la probabilità è sempre la massima
   }
   ```
4. Zona giusta: mira al punto di arrivo con errore gaussiano di 0,15 m per asse, limitato a `|x| ≤ 3,8` e `0,15 ≤ y ≤ 2,5`. Zona sbagliata: `(±2,0; 0,9)` o il centro.
5. Ritardo uniforme 0,02-0,06 s, poi il centro va in linea retta alla posizione finale, con accelerazione 80 m/s² fino a 6 m/s, e lì si ferma. Fino al prototipo erano 0,05-0,15 s e 40 m/s². Con quei valori il portiere che indovina il lato non arriva in tempo sui tiri forti vicino al palo, e poiché ora quei tiri esistono segnerebbero fino al 100%. Probabilità di lettura, errore di mira e velocità massima restano invariati.
6. Tuffo laterale: il centro va verso il bersaglio e si ferma a 1,26 m **dal bersaglio**, che le mani raggiungono. Se il bersaglio è già a portata di mani, il centro si sposta comunque di 0,3 m verso di esso, così il movimento richiesto da S5.2 c'è sempre. Capsula di raggio 0,20 m che in 0,2 s ruota da verticale verso il bersaglio: 0,8 m dietro il centro, da 0,95 a 1,40 m davanti. Centro mai sotto 0,20 m, estremi mai sotto 0,15 m.
7. Centro: il corpo si sposta di lato fino alla `x` del bersaglio e sale da 0,95 a 1,20 m, metà della capsula a braccia alzate. La salita fa muovere anche chi non deve spostarsi di lato (S5.2). La capsula resta verticale e in 0,2 s passa da quella in piedi (raggio 0,20 m, da 0,15 a 1,90 m) a quella finale (raggio 0,30 m, da 0,10 a 2,30 m).

### Barriera
- Centro a 9,15 m dal pallone verso il palo più vicino; giocatori a 0,50 m l'uno dall'altro, perpendicolari a quella direzione. Zona centrale: palo scelto dal seed. La normale alla barriera è la direzione orizzontale pallone-palo.
- Giocatore: capsula verticale alta 1,80 m, raggio 0,25 m.
- Salto unico per tutti: ritardo uniforme 0-0,3 s, altezza `h` uniforme 0,3-0,5 m, moto balistico con velocità iniziale `√(2gh)`. Dopo la ricaduta i giocatori restano a terra.

### Partenza delle punizioni
Zona con probabilità 1/3 ciascuna; distanza uniforme 18-25 m; `x` uniforme in ±3 m al centro, 6-12 m ai lati.

## 6. Seed

- Generatore `mulberry32` in `comune/casuale.ts`, con rimescolamento del seed, perché i test usano seed consecutivi.
- `?seed=<intero 0-4294967295>` fissa il seed della serie. Se manca o non è valido si usa `crypto.getRandomValues`.
- Seed di ogni tiro = `mescola(seedSerie, indice)`, dove `indice` conta i tiri preparati da quando si è aperta la pagina, serie precedenti comprese: cresce a ogni nuovo tiro, con "Rigioca" e, dalla #16, con "Cambia modalità". Così una serie nuova non ripete la precedente. Un tiro annullato non lo fa crescere.
- `creaScenario` estrae **subito** tutti i valori casuali, comprese le scelte del portiere, in ordine fisso e in numero costante. La potenza e il punto non cambiano quindi le estrazioni. Il portiere ne usa cinque: lettura, zona casuale, due per l'errore di mira, ritardo.
- Ordine delle estrazioni. Rigori: le cinque del portiere. Punizioni, sempre 12:

  | Estrazioni | Valori | Card |
  |---|---|---|
  | 1-3 | zona, distanza, `x` della partenza | #12 |
  | 4-6 | palo della zona centrale, ritardo del salto, altezza del salto | #13 |
  | 7 | distanza del portiere dal centro | #14 |
  | 8-12 | le cinque del portiere | #14 |

  Partenza e palo si estraggono **sempre**, anche se la partenza è fissa o la zona è laterale, e in quel caso si scartano. Ogni card aggiunge estrazioni solo in coda, quindi ciò che era già estratto non cambia.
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
`<main id="gioco">` espone attributi di sola lettura, sempre presenti anche in produzione: `data-fase`, `data-modalita`, `data-seed`, `data-tiro`, `data-gol`, `data-esito`, `data-uscita` (vuoto se non è `Fuori`), `data-potenza` (0-100), `data-u`, `data-v`. Non esistono comandi nascosti per i test.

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

**S8.5** è la stessa misura per le punizioni, dalle tre posizioni di S8.2 e con le stesse 1000 combinazioni (seed 99), ma **a richiesta**, fuori da `npm test` (D24).
- File: `tests/a-richiesta/punizioni-fuori-griglia.test.ts`, un test per posizione, limite 120 s, con `miglioreConAbbandono`, `percentualeGol` e `comandiFuoriGriglia`. Soglia: al massimo 85%. Ogni test scrive con `console.log` combinazione e percentuale, da riportare nella card.
- Comando: `npm run test:difficolta`, cioè `vitest run --mode difficolta --reporter=verbose`. In `vite.config.ts` la configurazione diventa una funzione di `mode`: con `difficolta` include solo `tests/a-richiesta/**/*.test.ts`, altrimenti solo `tests/unit/**/*.test.ts`. **[V]** La scelta per `mode` funziona con Vitest 5.1.2, e `verbose` mostra il testo scritto. `tsc` controlla già tutta la cartella `tests`.
- Quando: se cambiano lancio, contatti, barriera o portiere delle punizioni. La CI non lo esegue.
- Lo realizza la **#17**. Se prima una card cambia la difficoltà delle punizioni, lo realizza quella.

Tempi di `npm test`, solo Vitest. La CI ha 4 processori e quindi 3 worker **[S]**; il locale ne ha 10.

| Suite | Locale | Locale con 3 worker | CI |
|---|---|---|---|
| Con S8.4 (#35, #36) | - | - | 39-67 s, 447 test |
| Con le partenze (#12) | 17,6 s | - | 68,5 s, 499 test, una sola corsa |
| Stesso codice, copia **[P29]** | 15,9 s | 28,5 s | |
| Con barriera, portiere e S8.2 per tre zone **[P29]** | 23,4 s | 47,8 s | - |
| Codice della #14 (PR #45) | 24,9-29,0 s | - | 84-107 s |
| Con la serie, 571 test (PR #46) **[CI29]** | - | - | 83-159 s |

- In CI conta soprattutto la macchina assegnata: gli stessi 447 test sono durati da 39 a 67 s. I 47 test di `s6-punizioni` pesano 1,6 s: i 68,5 s non sono un peggioramento dovuto alla card.
- **[CI29]** In CI S8.1 dura 11-27 s, S8.4 13-32 s, S8.2 16-44 s per zona: la più lenta è la sinistra.
- **S8.2 [P29]:** 73.000-85.000 tiri per zona, 8-11 s per zona in locale, circa 27 s di calcolo in tutto.
- **`npm test` non va diviso in più job.** Nelle tre corse della #37 il job `unit` è durato 105-168 s, il job WebKit più lento 191-236 s: è ancora WebKit a decidere l'attesa. Si divide, con `vitest run --shard` in una matrice come per gli E2E, solo se `unit` diventa il job più lento o se un test di difficoltà supera in CI i 60 s. `npm test` completo in locale resta un comando solo.

### E2E (Playwright)
- Progetti: `chromium` (da `Pixel 7`) e `webkit` (da `iPhone 13`), entrambi a 360 × 640. S9.4 si ripete a 390 × 844.
- Impostare **sia `viewport` sia `screen`**: **[V]** cambiando solo `viewport`, `screen` resta quello del dispositivo di partenza e falsa S9.1.
- `webServer` esegue `npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort`, con `reuseExistingServer: false`. I test provano quindi la build vera sotto `/calcio/` e non ne presuppongono una già fatta.
- `fullyParallel: true`: **[P27]** i test sono indipendenti e la suite Chromium passa divisa in due parti.
- Tempo: `page.clock.install()` prima di `goto`, poi `pauseAt` e `runFor`. **[V]** In entrambi i motori controlla `performance.now()` e `requestAnimationFrame`: 600 ms simulati danno esattamente 600 ms.
- Pressione prolungata: `dispatchEvent` con `pointerdown` e `pointerup`, `pointerType: 'touch'`, `isPrimary: true` e coordinate `clientX`/`clientY`. Per i tocchi brevi, `tap()`.
- Apertura: dalla #37 ogni test del gioco arriva al primo tiro con una sola funzione, `apriTiro(page, { seed, modalita })` in `tests/supporto/apertura.ts`. Oggi apre la pagina e controlla `mira`; con la #16 in mezzo attiva la scelta, con un `click` senza puntatore, che non attiva la protezione dai doppi tocchi. Richiede il telefono in verticale. Usano `goto` solo i test sull'apertura della pagina: `s9-dispositivo*` e, dalla #16, quelli di S1, con tocchi veri, e l'apertura in orizzontale di `s9-ruota-telefono` (§2).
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
| `npm run test:difficolta` (dalla #17) | `vitest run --mode difficolta --reporter=verbose`, solo S8.5, a richiesta |

- `base: '/calcio/'` in `vite.config.ts`, minuscolo come il repository. Le risorse si importano dal codice o usano `import.meta.env.BASE_URL`, mai percorsi che iniziano con `/`.
- Con `npm test` Vitest include solo `tests/unit/**/*.test.ts`, Playwright solo `tests/e2e`.

### CI
Il workflow è `.github/workflows/deploy.yml`: job in parallelo dalla #33, sette job E2E dalla #37. Prima della #33 un job unico durava circa 13 minuti.

1. Job `unit`: `npm ci`, `npm test`, `npm run build` e, su `main`, caricamento di `dist` per Pages.
2. Sette job `e2e`: Chromium in 2 parti, WebKit in 5. WebKit su Linux disegna senza scheda grafica ed è più lento. Ognuno installa solo il proprio browser ed esegue `npm run test:e2e -- --project=<browser> --shard=<parte>/<parti>`. Nella matrice devono esserci tutte le parti di ogni browser, altrimenti dei test non girano. `fail-fast: false`, così un errore non nasconde gli altri.
3. `deploy` richiede `unit` ed `e2e` insieme: nulla si pubblica se manca un pezzo.
4. `paths-ignore` su `push` e `pull_request` per `docs/**`, `**/*.md` e `.claude/**`: nessun test legge quei file.
5. `concurrency` per ramo, con `cancel-in-progress` solo sulle PR.

**Divisione di WebKit (#37).** Obiettivo: nessun job oltre 5 minuti; il limite accettato è 6. Con 3 parti il job più lento era arrivato a 376 s.

Playwright divide per **numero** di test, non per durata, e quelli lunghi sono vicini (`s3-tiro-limiti`, `s7-*`). Aggiungere parti uguali rende quindi poco. Secondi previsti nella parte più lenta, con due worker, calcolati prima della #37 dalle durate dei test in tre corse della PR #46 **[CI29]**; la prima è precedente ai fotogrammi radi:

| Divisione di WebKit | Parte più lenta, nelle tre corse |
|---|---|
| 3 parti uguali (prima della #37) | 274, 282, 230 |
| 5 parti uguali | 262, 189, 211 |
| 6 parti uguali | 234, 187, 205 |
| **5 parti con pesi 46:80:28:41:55** | **152, 154, 142** |

- Un solo punto, nel passo che lancia i test, dà i pesi a tutte le parti:
  ```yaml
  env:
    PWTEST_SHARD_WEIGHTS: ${{ matrix.browser == 'webkit' && '46:80:28:41:55' || '1:1' }}
  ```
- **[V]** Durata dei job in tre corse dello stesso commit (PR #48, 2026-12-30), in secondi, installazione compresa:

  | Corsa | WebKit 1/5 | 2/5 | 3/5 | 4/5 | 5/5 | Più lento |
  |---|---|---|---|---|---|---|
  | 1 | 127 | 191 | 179 | 137 | 172 | 191 |
  | 2 | 126 | 236 | 198 | 209 | 182 | 236 |
  | 3 | 199 | 133 | 163 | 179 | 164 | 199 |

  Obiettivo raggiunto con 64 s di margine. La stessa parte varia fino a 103 s da una corsa all'altra: dipende dalla macchina, quindi i pesi non si ritoccano per una corsa sola.
- **[V]** Con Playwright 1.66.1 i cinque gruppi contengono tutti i test, senza doppioni: 250 quando i pesi sono stati scelti, 259 nella PR #48. I pesi spostano solo i confini, quindi pesi superati rendono la divisione meno equa ma non fanno saltare test. Se il loro numero non è quello delle parti, Playwright si ferma con un errore.
- `PWTEST_SHARD_WEIGHTS` non è documentata: va ricontrollata quando si aggiorna Playwright. Se sparisse, si torna a parti uguali. Scartato l'elenco dei file per job: un file nuovo dimenticato non girerebbe.
- **Quando ricalcolare i pesi:** nella #47, dopo la divisione di "sei tiri di seguito", e ogni volta che un job supera 4 min 30 s. Si prendono dai log le durate dei test nell'ordine dell'elenco (`--list`) e si scelgono i confini che danno somme simili; ogni peso è il numero di test della parte. Se nemmeno così si resta sotto 5 minuti, si aggiunge una parte.

Storico. **[V]** Il 2026-12-29, in tre esecuzioni dello stesso commit, il job più lento è durato da 2 min 48 s a 3 min 33 s; in quattro corse successive, #36 e #12, da 2 min 56 s a 4 min 9 s. I job in più non costano: il repository è pubblico. Restano validi `npm test` e `npm run test:e2e` completi in locale.

### Durata degli E2E lunghi
**[V]** Misure in CI su WebKit, 2026-12-29:
- **Worker.** Playwright ne usa due per job. La durata di un singolo test quasi raddoppia rispetto a un worker solo: 24 tiri a 60 fotogrammi al secondo passano da 49 a 90 s.
- **Macchina assegnata.** Lo stesso test, non modificato, è durato da 41,6 a 72 s; un altro da 14,2 a 30,4 s.
- **Effetto.** I 24 tiri in un test solo hanno superato tre volte il limite di 120 s. Divisi in quattro test da sei durano 16-32 s ciascuno.

Regola per le prossime card:
1. Una serie di tiri si divide in test indipendenti, al massimo sei tiri ciascuno, con seed e comandi propri. I controlli sull'insieme, come "almeno tre esiti diversi", devono valere in ogni gruppo.
2. In CI un test non supera un terzo del proprio limite di tempo. La durata si legge nel log, dove il reporter `list` la mostra per ogni test: quella in locale non basta.
3. Se la serie non si può dividere, perché ogni tiro parte da ciò che lascia il precedente, il limite è circa il doppio, o più, della durata peggiore vista in CI e un commento spiega il motivo.
4. Se un test supera il limite, prima si divide; alzare il limite è l'ultima scelta. Seed, comandi e tolleranze non si riducono per farlo passare.

**"Sei tiri di seguito" di `s7-esito`: si divide nella #47.** Con il seed 42 dura 34,1, 36,9 e 26,0 s nelle tre corse della #37, con il seed 43 fino a 31,5: oltre un terzo del limite di 90 s (regola 2). Non è urgente, perché resta più del doppio del tempo, e la #47 ricalcola comunque i pesi. Gli altri test sopra i 30 s, in `s7-esito-limiti` e `s3-tiro-limiti`, hanno un limite di 120 s e arrivano a 34,6: rispettano la regola.
- Quattro test da tre tiri, seed 42, 44, 45 e 43 in quest'ordine, tutti dentro la prima serie. Il comando resta `(gruppo * 3 + indice) % 4`, l'annullo resta quando `(gruppo * 3 + indice) % 3 === 1`: i dodici tiri coprono gli stessi comandi e ogni gruppo ha un annullo e almeno due esiti diversi, verificato con `simulaTiro`. Durata attesa circa 18 s **[S]**; il limite scende a 60 s.
- Il passaggio da "Rigioca" esce da questi test. Scena, seed e cicli di disegno dopo "Rigioca" sono già provati in `s7-serie`; al test "a serie finita e dopo "Rigioca" non resta acceso nulla" si aggiunge il conteggio di ascoltatori ed elementi, l'unico controllo che andrebbe perso.

### E2E di serie intere
Una serie sono cinque tiri che non si possono dividere (regola 3). A 60 fotogrammi al secondo su WebKit ha superato i 30 s in CI. Regole:
1. Un fotogramma ogni 50 ms, con `fotogrammiRadi` di `tests/supporto/serie.ts`, e `test.setTimeout(60_000)`. L'esito non cambia (S4.8). `finoAllUltimoEsito` e `finoAllaFine` fanno già entrambe le cose.
2. Una serie intera per test. In CI non deve superare 30 s, metà del limite: la più lenta nelle corse della #37 ne dura 25. Oltre, si tolgono controlli dal test, non si alza il limite.
3. Si gioca una serie intera solo se serve la fine, il punteggio finale o il passaggio a un'altra serie. Per il resto bastano uno o due tiri.
4. Una serie intera non si ripete per ogni formato e ogni modalità: per le punizioni ne basta una completa, a 360 × 640. Le altre combinazioni si coprono con la scelta e un tiro.
5. I tempi a 60 fotogrammi al secondo (attesa di 2 s, movimento finale) si provano su un tiro solo, in `s7-esito` e `s7-fine-tiro`, senza `fotogrammiRadi`.

## 10. Verifica delle soglie

**[V]** Le soglie provate sono rispettate. "P27" è spiegato in testa al documento e vale con le regole nuove. "Codice" indica una misura su `src/`, con i parametri delle sezioni 4 e 5; "prototipo" una prova usa e getta con le stesse formule, non ripetuta sul codice. Il prototipo azzerava l'effetto nel rotolamento ed estraeva i valori casuali in un altro ordine: le sue percentuali possono spostarsi di qualche punto. I coefficienti sono valori plausibili, non misure reali.

| Criterio | Soglia | Ottenuto | Fonte |
|---|---|---|---|
| S4.2 | entro 1% | errore trascurabile (circa 10⁻¹³ m) | prototipo |
| S4.3 | più lento con aria | 19,8 contro 23,0 m/s | prototipo |
| S4.4 | mai decrescente | 0; 1,3; 2,5; 3,8; 5; 11,3; 17,5; 23,8; 30° | prototipo |
| S4.5 | speculare entro 1 cm | differenza 0 | prototipo |
| S4.6 | ≥ 0,5 m; ≤ 0,05 m | 1,91 m; 0 m | codice, PR #43 |
| S6.1 | 25-42% per zona | sinistra 37,0%, centro 30,7%, destra 32,3% | codice, PR #43 |
| S5.2 | si muove entro 0,3 s | a 0,3 s il centro si è spostato di almeno 0,25 m | codice |
| S5.3 | ≥ 10% ciascuna | 12,3% sui seed 0-299 del test; più basso su altri blocchi, vedi sotto | codice e P27, uguali |
| S4.10 | mai decrescente | vero a ogni potenza | P27 |
| S5.5 | almeno una per angolo e una fuori | angoli bassi 66 per lato, alti 7 per lato (prima 37 e 2); fuori 64 di lato e 132 sopra | P27 |
| S5.6 | fuori senza palo, 10-60% | fuori su entrambi i lati a **tutte** le potenze, 10-100%; `\|x\|` 4,13-4,34 m, serve più di 3,89 | P27 |
| S5.7 | gol, 10-100% | gol a tutte le potenze; `\|x\|` 1,12-1,74 m, come oggi | P27 |
| S5.8 | ≤ 0,8 m oltre il palo | 0,68 m | P27 |
| S5.9 | fuori ≥ 40%, gol ≤ 5% | fuori 100%, gol 0%, su entrambi i lati | P27 |
| S6.8 | almeno una per zona | seed 0: 224, 272 e 224 (sinistra, centro, destra) senza toccare la barriera; in ogni zona almeno una le passa sopra sui seed 0-9 | P29 |
| S6.9 | almeno una a sinistra e una a destra | sinistra/destra: 194/229 da −9 m, 165/165 dal centro, 229/194 da +9 m | codice, PR #43, e P29 |
| S7.3 | entro 6 s | massimo 5 s, il limite del §4; ci arrivano 64 tiri su 40.040 | codice |
| S8.1 | 65-85% | 69,6% (prima 69,5%) | P27 |
| S8.2 | 40-70% | sinistra 54,8%, centro 55,9%, destra 56,1% | codice, PR #45, uguale a P29 |
| S8.3 | ≤ 40% | 33,2% (invariato) | P27 |
| S8.4 | ≤ 85% | 68,4%; 69,1% su altre 10.000 combinazioni | P27 |
| S8.5 | ≤ 85% | sinistra 76,3%, centro 59,3%, destra 75,7% | codice della #14, misura a parte (D24) |

S8.3 si misura sui seed 1000-1999, come la seconda misura di S8.1.

**S5.3 è un criterio al limite.** Sui tiri lenti la lettura arriva a 0,55 e ogni zona non letta esce in media il 15% delle volte. Su 300 seed il minimo oscilla: 12,3% sui seed 0-299 del test, 10,3% nella misura indipendente su molti blocchi riportata in `docs/state.md`. Su 1000 blocchi disgiunti **[P27]** la mediana è 13,0%, il minimo 9,0% e 10 blocchi stanno sotto il 10%. Il test a seed fisso è quindi valido, ma non c'è margine: `L` non va alzata, e cambiare i seed o l'ordine delle estrazioni può farlo fallire. Le regole nuove danno gli stessi numeri.

**Sopra il 60% di potenza [P27].** L'uscita di lato funziona allo stesso modo fino al 100%. Il ritocco al portiere (§5) serve a questo: con il portiere del prototipo, S8.4 darebbe 99,1%. I tiri dell'80, 90 e 100% che arrivano a 3,45 m dal centro segnerebbero il 77, 94 e 100% delle volte. Lasciando invariato il portiere, l'uscita di lato andrebbe limitata a circa il 75% di potenza. Con il ritocco, la media dei gol sulle combinazioni con `|u| ≤ 0,4` resta 36,98%, identica a prima. Su 20.000 tiri a caso i gol passano dal 39,6 al 37,2%, i pali dall'1,4 al 2,6% e i fuori di lato da 0 all'1,2%.

**Punizioni e S6.9 [P27].** La formula del §4 senza aggiunta basta: da ogni partenza oltre 160 combinazioni escono da ciascun lato, e S4.10 vale. Le card #12-#14 non cambiano progetto. Provata con i 18,5° dei rigori, S8.2 resta uguale ma i tiri larghi finiscono fino a 13,4 m oltre il palo invece di 8,5.

**S8.2 è rispettato** con il portiere della #35 e `L = 0,40`, senza ritocchi. S8.2 e "altri seed" (4000 seed diversi da quelli del test, stessa combinazione) sono misurati sul codice, PR #45; le colonne con altri valori di `L` sono P29.

| Zona | Migliore `(u; v; potenza)` | S8.2 | Altri seed | `L = 0,20` | `L = 0,30` | `L = 0,50` |
|---|---|---|---|---|---|---|
| sinistra | (−0,2; 0,6; 100%) | 54,8% | 56,1% | 65,6% | 60,3% | 49,9% |
| centro | (−0,2; 0,6; 100%) | 55,9% | 58,4% | 66,5% | 61,8% | 51,3% |
| destra | (0,2; 0,6; 100%) | 56,1% | 55,8% | 66,7% | 61,8% | 51,9% |

- **Fuori griglia** dai lati si segna di più: 4 e 6 combinazioni su 1000 superano il 70%, nessuna dal centro. È accettato fino alla prova dell'utente (D24). Causa probabile, non verificata: il confine a 1,0 m tra le zone del portiere, comune ai rigori. Se l'utente trova le punizioni troppo facili si parte da lì, rimisurando S8.1-S8.5.
- `L` è un comando prevedibile: 0,1 in più toglie circa 5 punti, e tra 0,20 e 0,50 S8.2 resta nella soglia.
- Dai lati la combinazione migliore passa **di fianco** alla barriera, verso la metà del portiere: a regolare la difficoltà lì è il portiere, non la barriera. Dal centro passa di fianco o sotto, secondo il palo coperto.
- Con barriera e portiere, sulla griglia dalle tre partenze con seed 0-9 (23.100 tiri): durata massima 5 s, pallone sospeso al massimo 0,063 s, mai più di un passo immobile, energia mai in aumento. Gol dopo un tocco della barriera: 7 dal centro, nessuno dai lati; il test di S7.1 parte quindi dal centro o da un pallone preparato.
- I rigori non cambiano: 0 differenze su 27.700 tiri rispetto al ramo `card/12`.

**Pallone bloccato sulla traversa: risolto nella #34.** Prima, su un comando noto (seed 64, in `s7-traversa.test.ts`), il pallone restava immobile sulla traversa da 1,48 s a 5 s, poi "Palo". La velocità restava 1,85 m/s, ma la **posizione** non cambiava: `urtaPorta` riportava il pallone al punto del tocco, all'inizio del passo, e il passo si ripeteva identico. Con le regole "Appoggio" e "Incrocio" del §4 il caso noto scivola giù e finisce "Palo" a 4,15 s.

| Prova (PR #40 e card #34) | Palloni | Bloccati prima | Bloccati dopo |
|---|---|---|---|
| Messi a mano sull'incrocio | 723.575 | 80 | 0 |
| Tiri veri verso la parte alta della porta, con la sola regola "Appoggio" | 5.802.590 | 38 su 1.203.780 | 0 |

- L'energia non aumenta in nessuna di queste prove sull'incrocio.
- Sulla griglia di S8, seed 0-29, esito, tempo, arrivo e ultimo contatto sono identici a prima. Fuori griglia cambiano 25 tiri su 2.400.000, uno da "Palo" a "Parata": il pallone, liberato, arriva al portiere.
- `s7-traversa.test.ts` controlla lo spostamento, non la velocità: nessun pallone in aria può spostarsi meno di 10⁻⁶ m per più di 5 passi di seguito.

Altre prove **[V]**, fatte prima delle regole nuove:
- Velocità del pallone, codice: su 231.000 rigori della griglia (300 seed) e 320.000 fuori griglia, il pallone non resta mai in aria sotto 0,3 m/s per più di 0,08 s. Lo stesso vale per 320.000 tiri dalle partenze delle punizioni, con il portiere spostato di 0,3-1,0 m e senza barriera; velocità di tiro e lettura erano quelle dei rigori.
- Punizioni da sinistra e dal centro, prototipo: stessa prova, massimi 59% e 52%.
- Effetto nel rotolamento, codice: conservarlo o azzerarlo non cambia S8.1 e S8.3; gli angoli bassi passano da 37 a 33 combinazioni per lato.
- Passo, codice: tra 240 e 960 Hz, a porta vuota e senza tocchi di palo, il punto di arrivo cambia in mediana di 0,02 mm. Dopo i rimbalzi può cambiare di più: 36 mm al 99° percentile, 89 mm al massimo. Nessun esito cambia. `DT` è fisso e non dipende dai fotogrammi, quindi S4.8 non ne risente; cambiarlo richiede di rimisurare S8.

Non provati: punizioni a schermo, prestazioni su telefono, nuova divisione della CI in una corsa vera, aspetto a schermo del portiere più rapido.

### Regolare la difficoltà
Lo sviluppatore verifica S8 appena portiere o barriera cambiano, S8.5 compreso (§8). Ordine di intervento:
1. probabilità di lettura `L`, separata per rigori e punizioni;
2. errore di mira del portiere;
3. ritardo, entro S5.2 e S8.4.

Non toccare le velocità di S3.5 né aggiungere errore al tiro. Margini stretti: S5.3 (nessuno in pratica), S8.1 verso il basso (4,6 punti), S8.3 (7 punti), S5.8 (0,12 m), S5.6 (0,24 m). Alzare `L` abbassa S5.3 e S8.1.

Ritardo e accelerazione del portiere proteggono S8.4: con ritardo 0,02-0,08 s la migliore fuori griglia sale al 78%, e con accelerazione 60 m/s² all'85,5%. Non rallentarlo senza rimisurare S8.4.

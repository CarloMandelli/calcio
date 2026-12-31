# Architettura

Fonte: `docs/spec.md`. Etichette: **[V]** verificato il 2026-12-26 con prove usa e getta, **[S]** stima o scelta da confermare durante lo sviluppo. **[P27]**: misurato il 2026-12-27 su una copia usa e getta di `src/` con le regole nuove dei §4 e §5. Sono nel codice dalle card #34, #35 e #12. **[P29]**: misurato il 2026-12-29 su una copia usa e getta del ramo `card/12`, con barriera e portiere delle punizioni scritti secondo i §4-§6; nel codice dalle card #13 e #14. **[P30]**: misurato il 2026-12-30 su una copia usa e getta di `src/` con il tuffo a tempo del §5 (D26); nel codice dalla card #53, che conferma i valori. **[CI29]**: letto il 2026-12-29 nei log della CI, PR #45 e #46. **[CI30]**: letto il 2026-12-30 nei log della CI, sette corse della #53, della #17 e di `main`. **[E30]**: misurato il 2026-12-30 su una copia usa e getta della versione 1.0.1 con l'erba della #60. Nel codice dalla PR #64, versione 1.0.3, con gli stessi valori. **[E31]**: misurato il 2026-12-30 su una copia usa e getta della 1.0.3 con la porta della #62; nel codice dalla PR #65, versione 1.0.7, con le differenze indicate. **[E32]**: misurato il 2026-12-30 su una copia usa e getta della 1.0.7 con il pubblico della #58; nel codice dalla PR #68, versione 1.0.12, con le differenze indicate. **[E33]**: misurato il 2026-12-31 su una copia usa e getta della 1.0.12 con il tuffo della #66; nel codice dalla PR #70, versione 1.0.14, con le differenze indicate. **[CI31]**: letto nei log della CI, PR #65. **[CI32]**: lo stesso, PR #68. **[CI33]**: PR #70 e pubblicazione della 1.0.14. **[E34]**: misurato il 2026-12-31 su una copia usa e getta della 1.0.14 con le figure della #59; da confermare nel codice con quella card.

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
- Obiettivo di peso: JavaScript entro 50 kB gzip. **[V]** Con la #47 sono 15,6 kB, più 2,7 kB di CSS.

## 2. Cartelle e moduli

```
index.html
vite.config.ts  playwright.config.ts  tsconfig.json  .npmrc
.githooks/pre-commit         aumenta la versione (S11, §9)
src/
  main.ts                    avvio: collega i moduli, legge ?seed
  stile.css
  comune/                    tipi.ts, vettori.ts, casuale.ts, versione.ts (S11)
  fisica/                    costanti.ts, lancio.ts, pallone.ts, contatti.ts
  avversari/                 parametri.ts, portiere.ts, barriera.ts
  simulazione/               scenario.ts, tiro.ts, svolgimento.ts
  gioco/                     stato.ts, potenza.ts
  input/                     mira.ts, pulsante-tira.ts, pulsanti.ts
  rendering/                 proiezione.ts, scena.ts, strato.ts, interfaccia.ts, esito.ts, effetto.ts, pallone.ts,
                             prato.ts, linea-campo.ts, porta.ts, rete.ts, pubblico.ts, figura-pubblico.ts,
                             figura-portiere.ts, figura-barriera.ts, movimento-portiere.ts, fine-tiro.ts,
                             scia.ts, nastro-scia.ts;
                             con la #59 figura-umana.ts, aspetto-figure.ts, disegno-figure.ts
  piattaforma/               dispositivo.ts
tests/
  unit/                      *.test.ts
  unit/difficolta/           rigori, rigori-fuori-griglia, punizioni-sinistra, punizioni-centro, punizioni-destra;
                             prove del metodo e dei limiti sui contatti
  e2e/                       *.spec.ts
  a-richiesta/               punizioni-fuori-griglia.test.ts: S8.5, fuori da npm test (dalla #53, §8);
                             prese.test.ts: S16.9 e S16.13 (dalla #66, §8);
                             fluidita.spec.ts: S12.7, S15.17, S15.19, S16.23
  supporto/                  griglia, misura della difficoltà, stato pronto, canvas finto, gesti e serie Playwright
```

| Modulo | Responsabilità | Può importare |
|---|---|---|
| `comune` | Tipi, vettori, generatore casuale, numero di versione | niente |
| `fisica` | Lancio, volo, rimbalzi, contatti geometrici | `comune` |
| `avversari` | Posizione iniziale, scelte e movimento di portiere e barriera | `comune`, `fisica` |
| `simulazione` | Crea lo scenario, avanza il tiro, decide l'esito | `comune`, `fisica`, `avversari` |
| `gioco` | Fasi, serie, punteggio, curva di potenza | `comune`, `simulazione` |
| `input` | Trasforma i gesti in comandi | `comune`, `gioco/potenza` |
| `rendering` | Disegna scena e interfaccia, sola lettura | `comune`, tipi di `gioco` e `simulazione`. Solo `movimento-portiere` e `figura-portiere` anche costanti e funzioni pure di `avversari` e `fisica`: devono dare la stessa capsula della simulazione, e copiarne i numeri li farebbe divergere |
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
creaScenario(modalita: Modalita, seed: number, partenza?: Vec3): Scenario
type OpzioniTiro = {
  portiere?: boolean               // predefinito true
  barriera?: boolean               // predefinito true; nei rigori non ha effetto
  arrivoPrevisto?: ArrivoPrevisto  // già calcolato per la stessa partenza e lo stesso comando
}
creaTiro(s: Scenario, c: Comando, opzioni?: OpzioniTiro): Tiro
tiro.passo(): void                 // avanza di DT
tiro.finito(): boolean             // senza costruire l'istantanea
tiro.istantanea(): Istantanea      // tempo, pallone, portiere, giocatori della barriera, esito | null, uscita | null
tiro.contatti(); tiro.pallone(); tiro.piano   // solo letture per il disegno (#66)
svolgi(s: Scenario, c: Comando, opzioni?: OpzioniTiro): Svolgimento   // il tiro intero, prima di mostrarlo (#66)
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

Fasi: `mira` → `carica` → `volo` → `esito` → `mira` (tiro successivo) oppure `fine`. All'apertura e dopo "Cambia modalità" la fase è `scelta`.

| Evento | Vale in | Effetto |
|---|---|---|
| `scegli` | `scelta` | tiro 1 della modalità, con lo stesso `indice` |
| `punto`, `premi` | `mira` | sposta il punto; passa a `carica` |
| `potenza`, `rilascia`, `interrompi` | `carica` | aggiorna la potenza; passa a `volo` o torna a `mira` |
| `concludi` | `volo` | passa a `esito`; solo qui si conta il gol |
| `prosegui` | `esito` | tiri 1-4: prepara il successivo; tiro 5: passa a `fine` |
| `rigioca` | `fine` | tiro 1 della stessa modalità, gol a zero |
| `cambia-modalita` | `fine` | `scelta`, con `indice + 1` |

In ogni altra fase l'evento non cambia lo stato.

- `carica` torna a `mira` se si rilascia sotto il 10% o fuori dal pulsante, con `pointercancel`, pagina nascosta o rotazione. Il tiro non conta.
- "Ruota il telefono" è un velo sopra la fase corrente, non una fase: lo stato non cambia. Un tiro già in volo prosegue.
- "Apri dal telefono" si decide all'avvio, quando il gioco non viene creato.
- **Attesa dopo l'esito (S7.6, D25).** I 2 s si contano sommando i fotogrammi in cui l'esito è visibile, non con un timer: si fermano da soli con la pagina nascosta e, per scelta, sotto "Ruota il telefono". `main.ts` tiene il conto e invia `prosegui`. A fine serie non resta nulla di acceso.
- **Scambio di schermata.** Comandi di schermate diverse occupano gli stessi punti. `osservaScambio` (`input/pulsanti.ts`) registra in quale schermata comincia ogni gesto e fa ignorare quelli iniziati altrove e il secondo tocco entro 300 ms. I tocchi a raffica sono in "Rifiniture (#51)". Un tocco isolato vale subito; tastiera e tecnologie assistive non passano da qui.

### Focus e "Tira" (#37)
- Il focus si sposta solo al cambio di schermata, verso il titolo (design §9). `main.ts` chiama `portaFocusAlTitolo` quando cambia la schermata visibile, non a ogni tiro.
- In `volo` ed `esito` "Tira" usa `aria-disabled="true"` al posto di `disabled`, così non perde il focus. Il browser quindi non blocca più i tocchi: li ignora `collegaTira` con la funzione `ignora` passata da `main.ts`, che comprende `stato.fase !== 'mira'`. Senza, una pressione in `esito` aprirebbe un gesto che finisce nel tiro successivo.
- **Un tocco ignorato non sposta il focus.** Servono due cose insieme:
  - "Tira" disattivato riceve i tocchi: non ha `pointer-events: none`. Con quella regola, in Chromium il tocco finiva sull'elemento sotto, che non può avere il focus, e "Tira" lo perdeva. In `stile.css` resta un solo selettore per l'aspetto, `#tira[aria-disabled='true'] .faccia`. I doppi tocchi si riconoscono comunque, perché `osservaScambio` ascolta su `#gioco` in cattura.
  - Se `ignora()` è vero, `collegaTira` annulla anche `mousedown`: WebKit altrimenti toglierebbe il focus al pulsante toccato.

### Modalità e punizioni a schermo (#16, #47)

**Stato.** In `scelta` non esistono tiro né scenario: `StatoGioco` è l'unione `StatoScelta | StatoPartita` e il compilatore indica chi usa lo scenario senza controllare. `statoIniziale(seed)` dà `scelta` con indice 0, quindi il primo tiro usa `mescola(seed, 0)`. Gli unit test che partono da un tiro pronto usano `primoTiro` di `tests/supporto/stato.ts`. In `scelta` gli attributi `data-*` del §7 sono vuoti tranne `data-fase` e `data-seed`.

**Schermate.** `#scelta` e `#fine` sono sezioni dentro `#gioco`: velo, `inert` e `osservaScambio` le coprono senza altro codice. La schermata di tiro si crea una volta sola e fuori dal tiro è nascosta con `visibility: hidden`, non con `display: none`: conserva le misure e il primo disegno trova il canvas già largo. Ogni schermata ha il proprio `h1`; `#gioco > h1` è quello nascosto del tiro.

**Focus.** `schermataAperta()` in `main.ts` è l'unico punto che ricava la `Schermata` dalla fase; `portaFocusAlTitolo(schermata, aperta)` la riceve e usa `titoli: Record<Schermata, HTMLElement>`. Con il velo aperto vince il titolo del velo. `prosegui` sposta il focus dopo `aggiorna()`, perché un titolo ancora nascosto non può riceverlo. All'avvio non si sposta.

**Pulsanti.** "Punizioni", "Rigori", "Rigioca" e "Cambia modalità" passano da `collegaPulsante` (`input/pulsanti.ts`), con `!inVerticale() || ignora(<propria schermata>)`. Se il tocco è ignorato si annulla anche `mousedown`, come per "Tira".

**Barriera.** `rendering/figura-barriera.ts` è una funzione pura: dai piedi in `Istantanea.barriera` dà le parti di ogni giocatore, in metri. La direzione di lato va dal primo all'ultimo giocatore, quindi non servono zona, palo o normale. Con esito "Barriera" il contorno `#FFC53D` nasce dalle stesse parti ed è un elemento solo, alla `z` del giocatore più lontano e inserito prima dei giocatori: resta dietro a tutti.

**Salto dopo l'esito.** `piediBarriera(scenario, tempo)` di `simulazione/tiro.ts` vale anche oltre la fine del tiro: `main.ts` passa alla scena l'istantanea finale con la sola barriera aggiornata. È la stessa legge con lo stesso tempo, quindi non c'è scatto. `scenaFerma` aspetta anche `fineSalto`, al massimo 0,94 s dalla partenza.

**Linee.** `rendering/linea-campo.ts` dà i contorni, in px, delle linee parallele alla porta con lo spessore minimo del design §4. Lo spessore si misura di traverso alla linea sullo schermo e ciò che manca va verso chi calcia. Dà di solito un contorno solo; due, riempiti insieme, se il minimo serve solo da una parte.

**Fine del tiro**, in `fine-tiro.ts`:
- Situazione D con `y > 0,11` e `z > 2`: il pallone cade in verticale e `durata` è il tempo per arrivare a terra. Negli altri casi D resta 0.
- Situazione B, rete esterna: un pallone uscito di lato che torna verso la porta si ferma a `|x| = 3,83`. Vale anche per chi supera il fianco poco più in alto della rete e le ricadrebbe dentro. La rete non ondeggia.

**Ordine di disegno: per `z`, non per profondità lungo l'asse della visuale.** Scelta confermata.
- Un elemento ne copre un altro solo lungo lo stesso raggio della visuale. Su ogni raggio che va verso la porta `z` cala mentre la profondità cresce: per due punti i due ordini coincidono dove conta.
- Con la profondità, da una partenza di lato la porta non avrebbe un valore solo: pali e portiere stanno a `z = 0`, ma il portiere spostato dal lato lontano finirebbe dietro la traversa. Con `z` resta davanti, perché l'ordinamento è stabile.
- Limite accettato: un elemento largo ordinato con un punto solo può sbagliare di poco. Il tester ha trovato 51 tiri su 12.000 con pallone e giocatore invertiti, per 21 ms al massimo, uno o due fotogrammi. Correggerlo richiederebbe di confrontare il pallone con il piano della barriera: non vale il codice in più. Si riapre solo se il difetto si nota a occhio.

**`miterLimit = 2` sulla rete.** Scelta confermata. Vista di lato la rete piega ad angolo acuto e con il valore normale, 10, gli spigoli diventano punte lunghe fino a 10 volte la linea. Con 2 si smussano gli angoli sotto i 60°, gli altri restano uguali. Sta tra `save` e `restore`, quindi non tocca gli altri tratti. `lineJoin = 'round'` darebbe un risultato simile arrotondando tutti gli angoli, anche nei rigori, che devono restare identici.

### Rifiniture (#51)
Tre correzioni decise in design §2, §4 e §9, nel codice dalla #51. "Oggi" e "ora" in questa parte indicano il codice precedente. Fisica, simulazione e `gioco` non cambiano.

**Tocchi a raffica.** In `osservaScambio` cambia solo la condizione al `pointerdown`:
```ts
const valido = gesto === null || !appenaFinito() || (gesto.valido && gesto.schermata === schermata)
```
- Oggi manca `gesto.valido`: il secondo tocco è ignorato, ma il terzo trova come precedente un gesto nella stessa schermata e vale. Così invece l'esclusione passa da un tocco al successivo finché non c'è una pausa di 300 ms, dalla fine di un tocco all'inizio del seguente.
- Riguarda solo i tocchi ignorati per un cambio di schermata. Quelli su "Tira" o sul pallone in `volo` ed `esito` li ferma la fase, non questa funzione: non devono bloccare il primo tocco del tiro successivo.
- Test: in `s1-scelta`, il test di "Cambia modalità" gioca già una serie e fa il secondo tocco. Si prosegue la stessa raffica fino al quinto, a 120 ms, controllando la scelta e il focus dopo ognuno: il caso da tre è compreso e non serve un'altra serie.

**Focus.** Una funzione in `input/pulsanti.ts`, chiamata una volta da `avviaGioco` su `radice`, che contiene `#gioco` e il velo:
```ts
/** Un tocco fuori dai pulsanti non toglie il focus (design §9). */
export function conservaFocus(contenitore: HTMLElement): void {
  contenitore.addEventListener('mousedown', (e) => {
    if (!(e.target as Element).closest('button')) e.preventDefault()
  })
}
```
- `closest`, perché il bersaglio può essere uno `span` dentro il pulsante. I pulsanti che ignorano il tocco si occupano già da soli di `mousedown`.
- Non va in `mostraInvitoTelefono`: lì l'indirizzo deve restare selezionabile. Pointer Events e `click` non cambiano.
- **[V]** 2026-12-30, provato sul sito pubblicato aggiungendo l'ascoltatore a mano. In Chromium oggi un tocco su sfondo, pallone, scena, barra o velo toglie il focus; con la correzione resta, e il pallone risponde. Quel giorno il WebKit di Playwright non sembrava perderlo, ma la prova non copriva tutti i punti: su `main`, prima della #51, lo perdeva toccando lo spazio tra il pallone e "Tira" (segnalato durante la #51, che lo corregge). La correzione serve quindi in entrambi i motori.
- I test usano `page.touchscreen.tap`: `dispatchEvent` non genera `mousedown`.

**Geometria della scia.** Funzione pura in `rendering/nastro-scia.ts`, in pixel, senza canvas, tempo o metri:
```ts
type PuntoNastro = Punto & { meta: number }     // mezza larghezza in quel punto
type TrattoNastro = { da: number; a: number; contorni: Punto[][] }  // indici dei punti usati
nastro(punti: readonly PuntoNastro[]): TrattoNastro[]               // dal più vecchio al più recente
```
1. Si tiene il primo punto, poi ogni punto ad almeno 1 px dall'ultimo tenuto. Con meno di due punti tenuti il risultato è vuoto.
2. `d` è la direzione unitaria di ogni tratto. Ai due capi del nastro i vertici sono `P ± meta · n(d)`, con `n(d) = (−d.y; d.x)`.
3. In un punto interno, con `d1` e `d2` prima e dopo: se `d1 · d2 ≥ 0,5` (60°) i due tratti usano gli stessi vertici, `P ± meta · n(d)` con `d` = `d1 + d2` resa unitaria. La divisione è sicura, perché la somma è lunga almeno 1,73.
4. Altrimenti ogni tratto usa la propria `n` e il più recente ha un secondo contorno, il cuneo: `P`, `P + e · meta · n(d1)`, `P + e · meta · n(d2)`. Il lato esterno è `e = −1` se `d1.x · d2.y − d1.y · d2.x > 0`, altrimenti `e = 1`. Se il pallone torna esattamente indietro il cuneo ha area nulla: va bene.

In `scena.ts`:
- I punti si dividono in gruppi a ogni punto in cui il pallone non era disegnato (`siVede`) e `nastro` si chiama una volta per gruppo. Così i tratti ai lati dell'interruzione non si uniscono.
- `meta` è quella di oggi, `(1 − eta / DURATA_SCIA) · raggio · scala`. Opacità e `z` si leggono dai punti `da` e `a`, come ora.
- I contorni di un tratto stanno in **un solo tracciato con un solo `fill`**: niente fessura tra cuneo e tratto, e `apriRegistrando` conta ancora un riempimento per tratto. Ritaglio attorno al pallone invariato.
- `scia.ts` non cambia: conserva i punti in metri, tutti.

**[V]** Provato su una copia, 400 tiri per modalità a 60 fotogrammi al secondo, 132.000 fotogrammi e 1,6 milioni di tratti: nessun tratto sotto 1 px, vertici sempre condivisi fino a 60°. In curve più strette della mezza larghezza un lato del tratto può invertirsi, fuori dal pallone nell'1,6% dei fotogrammi dei rigori e nello 0,7% delle punizioni, per 3,3 px al massimo: si accetta.

Test: unit su `nastro` con punti scelti a mano (dritto, 60° da entrambe le parti, oltre 60° da entrambe le parti, inversione, punti vicini) e con i punti di tre tiri veri, uno per rimbalzo a terra, sul palo e sulla barriera. "Almeno 1 px" si misura tra i punti centrali dei capi, non sui lati, che all'interno di una curva possono essere più corti. `disegnaPerFinta` riceve la scia come parametro, oggi è vuota, per provare interruzioni e collegamento. `s7-fine-tiro` conta i tratti alla fine del movimento: va rilanciato, perché ora sono meno.

### Erba (#60) [E30]
Copre S12 e S13. Cambia solo `rendering`: fisica, avversari, simulazione, `gioco` e scenario restano uguali.

**Visuale.** Resta ferma da `mira` a `esito` (design §4): nel codice dipende solo da modalità, partenza e misura della scena, mai dal tiro. Durante il tiro può cambiare solo la misura, se si ruota il telefono. Il prato si prepara quindi una volta e poi si copia.

**Tecnica.** Quattro passaggi, nell'ordine:
1. le strisce piatte della 1.0.1, con i bordi netti;
2. sopra, i fili: triangoli semitrasparenti in quattro verdi, due più chiari e due più scuri del prato, **uguali per tutte le strisce**. Le strisce restano perché cambia solo ciò che sta sotto;
3. le linee e il dischetto, sopra i fili: bordi e spessori minimi non cambiano;
4. con la #62, le ombre dei pali (S14.2), ferme anch'esse, tra i fili e le linee.

Regole dei fili:
- Si procede per righe dello schermo, dall'orizzonte in giù. Altezza, larghezza e distanza tra i fili sono in metri per `s = p.scalaSuolo(y)`, i pixel per metro del suolo a quella riga: `(y − yOrizzonte) / altezzaVisuale`. La funzione sta in `Proiezione`.
- L'opacità si moltiplica per `forza = min(1; (s / scala al pallone) ^ sfumatura)`: piena dal pallone in giù, sempre minore verso la porta. Sotto 0,05 i fili non si disegnano.
- A ogni gruppo di quattro fili vicini si dà un filo per colore, in ordine casuale. Con un ordine fisso si vedevano diagonali; con colori del tutto casuali nascerebbero macchie chiare, che peggiorano S12.3.
- Fili della stessa fascia (6 px o una riga) e dello stesso colore stanno in un solo tracciato con un solo `fill`.
- Casualità: `creaCasuale` di `comune` con un seme **costante** scritto in `prato.ts`, creato a ogni preparazione. È un generatore separato: non legge il seed del tiro e non consuma estrazioni della simulazione. Stesso scenario e stesso formato danno quindi lo stesso prato.

Scartati: fili disegnati a ogni fotogramma (30-60 ms ciascuno); una trama a immagine ripetuta (è una risorsa in più e in prospettiva sfarfalla); rumore per pixel (non dà fili riconoscibili).

**Moduli.**

| File | Che cosa fa |
|---|---|
| `rendering/prato.ts`, nuovo | `disegnaPrato`: strisce, e fili, con i loro colori e misure (design §4, "Erba") |
| `rendering/strato.ts` | Conserva l'immagine di prato e linee e la rifà quando serve. Dalla #62 vale per un rettangolo qualunque: vedi "Porta" |
| `rendering/scena.ts` | Cielo e tribuna, poi la copia del terreno, poi il resto. Disegna le linee sul terreno e compone la chiave. `OPACITA_OMBRA` vale per pallone e giocatori |
| `rendering/proiezione.ts` | `scalaSuolo(y)` |
| `main.ts` | Crea gli strati in `avviaGioco` e li passa a ogni disegno |

- L'immagine ha la densità della scena, al massimo 2, e contiene solo le righe da `floor(yOrizzonte · densità)` in giù; sopra è trasparente. Si copia a coordinate intere e scala 1, con `setTransform(1, 0, 0, 1, 0, 0)`: nessuna sfocatura.
- `copia` prende le misure del canvas nascosto dall'area e gli dà la stessa trasformazione della scena, spostata di altrettanto: `disegna` usa le coordinate di sempre.
- Se il canvas nascosto non dà un contesto, `disegna` lavora direttamente sulla scena, a ogni fotogramma.
- Vincoli dei test esistenti, che osservano il canvas: il cielo resta la **prima** cosa disegnata, con un solo `createLinearGradient` per fotogramma; la preparazione viene dopo e non usa `createLinearGradient` né `translate`, né i colori `#F4F6F8`, `#0B2A16`, `#FFC53D` nei riempimenti.

**Quando si rifà.** La chiave è: modalità, `x` e `z` della partenza, larghezza e altezza della scena in px CSS, larghezza e altezza del canvas in pixel (cioè la densità). Si conserva una sola immagine.

| Evento | Preparazioni |
|---|---|
| Scelta della modalità | 1 |
| Nuovo rigore, "Rigioca" nei rigori | 0: la partenza è la stessa |
| Nuova punizione | 1, all'inizio della dissolvenza |
| Carica, volo, esito, movimento ridotto | 0 |
| Rotazione e ritorno | 2, una sotto il velo; l'immagine finale è identica |

**Costo [E30]**, su un Mac M1 Max; **non misurato su iPhone**.

| Preparazione | 320 × 568 | 390 × 844 | 430 × 932 |
|---|---|---|---|
| Chromium, senza scheda grafica | 21-25 ms | 33-46 ms | 42-58 ms |
| WebKit, dopo la prima | 15-18 ms | 14-23 ms | 17-25 ms |

- La primissima preparazione in WebKit dura 140-170 ms, motore da avviare compreso: cade sul tocco della modalità.
- In Chromium rallentato 4 volte sono 120-230 ms. Sull'iPhone la stima è di pochi fotogrammi **[S]**, durante la dissolvenza, quando non si muove altro. Se l'utente vede uno scatto tra una punizione e l'altra, il rimedio è preparare il terreno successivo durante l'attesa dell'esito, con una seconda immagine.
- Memoria: al massimo circa 3 MB, a 430 × 932.
- JavaScript: da 16,9 a 17,6 kB gzip.
- Per fotogramma una copia sostituisce il disegno di strisce e linee: vedi la fluidità al §8.

**Card successive.** L'ordine degli strati è: cielo, tribuna, **terreno (fermo)**, rete, ombre, poi figure e pallone per `z`.
- Pubblico (#58): si disegna tra cielo e terreno, vedi "Pubblico". Il terreno è trasparente sopra l'orizzonte e non va rifatto.
- Porta (#62, S14): vedi "Porta". Le ombre dei pali entrano nel terreno, prima delle linee; rete e pali restano dopo.
- Figure e pallone (#59, #61): non toccano il terreno. Le loro ombre restano fuori, perché si muovono.
- Ciò che si anima non deve entrare nella chiave: rifarebbe il prato a ogni fotogramma.

**Valori e limiti.** Il designer ha confermato quelli del prototipo (design §4, "Erba") e sono nel codice. Se ne cambia uno si rimisurano S12.3, S12.4 e S13.1-S13.3. Gli altri valori "provati" lo sono solo a 390 × 844 in Chromium, uno alla volta o quasi.

| Valore | Nel codice | Limiti tecnici |
|---|---|---|
| Strisce | `#2E7D46`, `#2A7341` | Come nella 1.0.1 |
| Fili chiari, opacità | `#6FB95A`, `#57A352`; 0,42 | fino a 0,60 provato |
| Fili scuri, opacità | `#0F4526`, `#17522D`; 0,55 | fino a 0,80 provato. Chiari e scuri devono compensarsi: la media delle strisce resta quella del colore sotto |
| Altezza, larghezza | 0,055 m, 0,011 m | altezza fino a 0,075 provata |
| Distanza tra i fili | 0,021 m, minimo 2 px | dimezzarla quadruplica i fili; con 0,030 m e 2,5 px la preparazione cala del 40% |
| Variazione dell'altezza, inclinazione | da 0,6 a 1,2 volte; ±0,45 volte l'altezza | liberi |
| `sfumatura` | 1 | da 0,7 a 1,5 provati; S13.2 chiede un rapporto di almeno 2 e con 0,7 è 3,9 a 390 × 844 |
| Opacità dell'ombra | 0,50; nella 1.0.1 era 0,45 | vedi sotto |

- **Luminosità massima.** Luminanza relativa media di ogni riquadro di 8 × 8 px: al massimo **0,171** dove può stare dietro o accanto al portiere (`z < 3 m`), per i 3:1 della maglia; 0,273 altrove, per pallone e bordo della barriera; 0,300 per le linee. Il verde chiaro delle strisce vale 0,157 e lo scuro 0,131: vicino alla porta il margine è del 9%, quindi lì i fili devono restare tenui.
- **Luminosità minima.** Scurire il prato abbassa il contrasto dell'ombra (S12.4).
- **Ombra.** Con opacità 0,45 il contrasto medio resta quello della 1.0.1, ma nei punti peggiori scende al 96%. Con 0,50 è in media il 106% e mai sotto il 102%. Vale anche per le ombre dei giocatori, che usano la stessa funzione.

**Misure del prototipo [E30]**: quattro formati, rigori e punizioni da sinistra, centro e destra, Chromium e WebKit, 32 scene.

| Criterio | Soglia | Ottenuto |
|---|---|---|
| S12.3 maglia, `z < 3 m` | ≥ 3 | 3,19-3,22 |
| S12.3 linee, su tutto il prato | ≥ 3 | 4,28-4,83 |
| S12.3 pallone e bordo della barriera, su tutto il prato | ≥ 3 | 3,95-4,46 |
| S12.4 ombra, rapporto con la 1.0.1, punto peggiore | ≥ 1 | 1,02 |
| S13.1 scarto tipo della luminanza vicino al pallone | > 0 | 0,033-0,041 |
| S13.2 variazione al pallone, a metà, in porta | mai crescente | sempre calante, per esempio 27,4; 8,3; 5,2 millesimi |
| S13.2 rapporto pallone / porta | ≥ 2 | 4,5-11,5 |
| S13.3 striscia chiara / scura, coppia peggiore | > 1 | 1,13 |
| S13.4, S13.5, S13.6 | identico | identico dopo 1 s, dopo la rotazione e con movimento ridotto |

### Porta (#62) [E31]
Copre S14 e S12. Cambia solo `rendering`: il movimento del pallone dopo l'esito era già solo disegno (design §4, "Fine del tiro"), quindi esito, istante dell'esito e posizioni simulate restano quelli della 1.0.1.

**Moduli.**

| File | Che cosa fa |
|---|---|
| `rendering/porta.ts`, nuovo | Misure della porta (`MisureCampo`, `assiPorta`, `PROFONDITA_RETE`, oggi in `fine-tiro.ts`), pali, traversa e ombre dei pali |
| `rendering/rete.ts`, nuovo | Funzioni pure: forma a riposo, dove sta la rete in un punto, spinta e spostamento. Nessun canvas |
| `rendering/fine-tiro.ts` | La situazione A segue la rete morbida e registra i tocchi. B, C e D non cambiano |
| `rendering/strato.ts` | Copia un rettangolo qualunque da un'immagine pronta |
| `rendering/scena.ts` | Disegna la rete: copia a riposo, linee mentre si gonfia |

```ts
// rete.ts
type Tocco = { tempo: number; punto: Vec3; verso: Vec3; velocita: number; gia: number }
creaRete(misure: MisureCampo): {
  riposo(q: Vec3): Vec3                          // dalla scatola diritta alla rete a riposo
  fondo(x: number, y: number): number            // z del fondo a riposo; tetto(x, z) dà y, fianco(y, z) dà |x|
  spinta(tocco: Tocco, t: number): number        // metri, al centro del tocco
  spostamento(q: Vec3, tocchi: readonly Tocco[], t: number): Vec3   // di un punto a riposo
}
// fine-tiro.ts: `tocchi` è vuoto se la rete non si muove
creaFineTiro(istantanea: Istantanea, misure: MisureCampo, gonfia?: boolean): FineTiro   // … tocchi: readonly Tocco[]
// strato.ts
type Area = { x: number; y: number; larghezza: number; altezza: number }    // pixel interi
strato.copia(ctx, area: Area, chiave: string, disegna): void
```
`main.ts` passa `!movimentoRidotto()` a `creaFineTiro`. Pallone e rete devono decidere insieme: se la rete non si gonfia, il pallone si ferma alla rete a riposo.

**Pali e traversa.** Restano un tratto unico, largo come oggi (spessore vero, minimo 3 px) e centrato sull'asse, quindi i bordi interni non si spostano. Sopra si disegnano due tratti più stretti, passaggio e ombra, sul lato destro dei due pali e sotto la traversa: la luce viene da sinistra, dall'alto e da davanti.
- Niente `createLinearGradient`: i test contano i fotogrammi da quella del cielo. Con 3-5 px di spessore tre fasce bastano.
- Si usano tratti e non riempimenti: con "Palo" un riempimento `#FFC53D` sarebbe scambiato per il portiere da `apriRegistrando`.
- Con "Palo" cambiano tutte e tre le tinte, con la luce `#FFC53D` di oggi.

**Ombre dei pali.** Due strisce larghe quanto il palo, sullo schermo almeno 1,5 px, dalla base in una sola direzione a terra: 1,4 m a destra e 1,4 m **dietro** la porta, opacità 0,50 (design §4). Il minimo si misura in perpendicolare alla striscia, metà per lato dell'asse. Stanno nel terreno, sopra i fili d'erba e **sotto le linee**: la linea di porta resta bianca e S12.3 non ne risente. In avanti finirebbero dove si legge l'ombra del pallone. La traversa non ha ombra: sarebbe una riga parallela alla linea di porta. Il colore non deve essere `#0B2A16`, con cui i test riconoscono l'ombra del pallone.

**Rete a riposo.** Una formula fissa sposta i punti della scatola diritta di oggi, profonda 1,5 m. Con `X = 3,72`, `Y = 2,50`, `P = 1,5`, `p = −z / P`, `h = y / Y`, `c = 1 − (x / X)²`, `b(t) = 4t(1 − t)`:
```
x' = x · (1 − fianchi / X · b(p) · b(h))                    i fianchi rientrano
y' = y − h · (caloDietro · c · p + caloTetto · b(p))        il tetto cala al centro e verso il fondo
z' = z + p · c · (pancia · b(h) + avanti · h)               il fondo pende in avanti
```
- È fissata a pali, traversa e terra, e ai due spigoli alti dietro; tra questi punti pende. Nessun sostegno disegnato (D39).
- La formula è continua sugli spigoli e si inverte a mano: `fondo`, `tetto` e `fianco` non cercano nulla per tentativi.
- **Rientra soltanto.** La vecchia scatola resta l'involucro della rete: le regole della rete esterna (design §4: `|x| = 3,83`, `z ≥ −1,5`, 2,50 m) valgono senza modifiche e nessun pallone da fuori può attraversarla. Tra pallone e fianco resta al massimo il rientro, 0,10 m, circa 4 px.
- Le maglie restano da 0,3 m, con un vertice per maglia.

**Rigonfiamento.** Basta una formula chiusa nel tempo. Una simulazione di tessuto costerebbe di più per fotogramma, dipenderebbe dal passo e non garantirebbe da sola S14.9, S14.11 e S14.12. Per un tocco in `c`, verso l'esterno `n`, a velocità `v`, dopo `τ` secondi:
```
spinta        s(τ) = (gia · (1 + n · τ / D) + v · τ) · (1 − τ / D)ⁿ
durata        D = min(durata; 1,5 − istante del tocco)
massimo       A = massimo · (1 − e^(−v / velocità))
esponente     n = max(2; v · D / (e · A) − 1)
spostamento   s · e^(−|q − c|² / 2·larghezza²) · min(1; −z / fissaggio) · [ n − richiamo · (q − c)piano / larghezza ]
```
- Parte alla velocità del pallone, quindi il pallone non ha scatti; finisce esattamente a zero, con velocità zero, entro 1,5 s dall'esito.
- **Il richiamo serve.** Un rigonfiamento solo verso il fondo, visto da dietro il pallone, quasi non si vede. Le maglie vicine si stringono verso il punto toccato: è ciò che dà i 4 px. Per tenere il massimo al centro, `richiamo` dev'essere minore di 1.
- Il richiamo si annulla sugli spigoli per la parte che farebbe rientrare un altro lato della rete addosso al pallone, e vicino a terra in verticale: il bordo resta a terra ma può scorrere indietro.
- `gia` è quanto il pallone, all'esito, è già oltre la rete a riposo: succede vicino a palo e traversa.
- Più tocchi (fianco e poi fondo, tetto e poi fondo) si sommano. Sono il 6% dei gol.
- Sotto 4 mm di spinta la rete si considera a riposo e si torna alla copia.

**Fine del tiro, situazione A.** Il moto libero è quello di oggi. Cambia dove si ferma:
1. si cerca una volta sola, alla creazione, l'istante in cui il pallone tocca fondo, fianco o tetto **a riposo**: passi di 1/480 s e bisezione. `velocita` è quella con cui si avvicina alla superficie;
2. dopo il tocco la coordinata frenata è `rete a riposo ∓ raggio + spostamento della rete davanti al pallone`: il pallone affonda con la rete, torna con lei e resta appoggiato;
3. come oggi al fondo si ferma anche x, a un fianco z continua, al tetto la velocità verticale si annulla e il pallone ricade. A 1,5 s è a terra dentro la porta;
4. con due lati toccati, fianco, fondo e tetto si risolvono **insieme**: ogni lato frena il pallone dove gli altri lo hanno portato e il calcolo si ripete quattro volte. Davanti al pallone si cerca il punto della rete che, spostato, arriva lì, perché le maglie scorrono. Di lato si usa il 90% del cedimento. Nel prototipo ogni lato era calcolato da solo e nell'angolo il centro usciva fino a 4,4 cm (difetto trovato dal tester). Resta l'uscita rara ammessa da D44.

`posizione` resta una funzione di `t`: stesso risultato a ogni frequenza di fotogrammi. `durata` torna sempre 1,5 s: la scena è ferma prima di 1,9 s.

**Costo per fotogramma.** A riposo la rete è una seconda immagine nascosta, grande quanto il rettangolo della porta, con la stessa chiave del terreno; mentre si gonfia, al massimo 0,8 s, si ridisegnano le linee dai punti a riposo calcolati una volta sola.
- La copia non è facoltativa. Ridisegnando la rete a ogni fotogramma la prova di S12.7 dava 89-92% nei rigori, sotto il 95%.
- Memoria: meno di 1 MB in più. JavaScript: 19,1 kB gzip in tutto.
- Pubblico (#58): vedi "Pubblico". L'immagine della rete è trasparente tra i fili, quindi il pubblico si vede attraverso e non la fa rifare.
- Come oggi, il pallone si disegna sempre davanti alla rete, anche visto attraverso il tetto o il fianco: resta leggibile.

**Valori.** Nel codice sono quelli di design §4, "Porta". Le misure del §8 segnate "prototipo" valgono con le differenze indicate.

| Valore | Nel codice | Limiti tecnici |
|---|---|---|
| Pali: luce, passaggio, ombra | `#FFFFFF`, `#B9C6D3`, `#7F8FA1` | Solo la luce arriva a 3:1 sul prato: passaggio 2,7, ombra 1,4 |
| Dove cominciano le fasce scure | 0,68 e 0,80 dello spessore (prototipo 0,84) | Luce almeno 0,65: con 0,62 la traversa era esattamente al 50% di S14.4. Fascia scura almeno 0,15, o a 3 px sparisce |
| Con "Palo" | `#FFC53D`, `#D99A1E`, `#A87212` | La luce resta `#FFC53D` |
| Ombra dei pali | `#0A2815`, opacità 0,50; 1,4 m a destra e 1,4 m indietro; almeno 1,5 px (prototipo 0,40; 0,9 e 1,3 m; nessun minimo) | Opacità 0,30-0,50: contrasto con il prato 1,4-1,8. Direzione non parallela alle linee; non in avanti |
| `caloDietro`, `caloTetto` | 0,30 e 0,07 m | Sono i 2 px di S14.5, qui almeno 6,8. Oltre circa 0,4 m molti gol alti toccano prima il tetto |
| `pancia`, `avanti`, `fianchi` | 0,12; 0,15; 0,10 m | Mai negativi. `fianchi` è anche lo spazio tra rete e pallone finito all'esterno |
| Rete, colore e opacità | `#AFC1D4`, 0,60, 1 px | Invariati; il colore serve anche ai test |
| `massimo` | 0,65 m | Meno abbassa i px di S14.10 |
| `velocità` | 3 m/s | Con 8 le punizioni scendevano a 2,8 px |
| `larghezza`, `richiamo` | 0,8 m; 0,62 | `richiamo` sotto 0,8; da lui dipendono S14.9 e S14.10 |
| `durata` | 0,8 s | Al massimo 0,8 per la fluidità |
| `fissaggio` | 0,25 m | Di più allontana il massimo dal punto toccato vicino ai pali |

Se cambia un valore della rete si rimisurano S14.5 e S14.9-S14.12; se cambia un colore, S14.1, S14.2 e S14.4.

### Pubblico (#58) [E32]
Copre S15 e S12. Cambiano `rendering` e il ciclo dei fotogrammi in `main.ts`; fisica, avversari, simulazione e `gioco` no.

**Figure preparate una volta.** Un canvas nascosto contiene 48 spettatori in 6 posizioni delle braccia, da abbassate ad alzate. Ogni posto della tribuna copia una di queste figure, spostata di pixel interi: niente sfocature né forme ridisegnate. Nella scena ci sono 390-420 posti, di cui circa 330 copiati nei rigori.
- **Tribuna.** Resta alta 5 m e 12 m dietro la porta, parallela allo schermo. File ogni 0,50 m in altezza e 0,80 m in profondità, posti ogni 0,56 m, sfalsati di mezzo posto tra una fila e l'altra e spostati a caso fino a 0,08 m di lato e 0,07 in altezza: senza, le teste formano una griglia. Si disegna dalla fila più lontana.
- Una sola misura per tutte le file: la differenza è di circa un decimo e non si nota. Rifare le figure per ogni fila moltiplicherebbe la memoria.
- Il busto scende fino a 0,62 m sotto il collo, più di un gradino: tra una fila e l'altra non resta fondo scoperto.
- A figura ferma si copia solo la parte occupata, meno di metà della cella.
- **Parapetto (D48, design §4).** Una fascia liscia ai piedi della tribuna, alta 0,44 m nei rigori e 0,26 m nelle punizioni sopra l'orizzonte, con il bordo superiore da 1 px su un pixel intero. Si disegna nello strato del pubblico, dopo persone e buio, quindi sta dietro a porta, rete e figure e i suoi colori restano esatti. È il motivo per cui il disegno riceve la modalità.
- Le file alte sono più scure: una sola passata di fasce sottili con `source-atop`, che tocca solo ciò che è già disegnato. Una passata per fila costava quanto le figure.
- **Casualità.** `creaCasuale` con semi costanti scritti nel codice, un generatore per fila e uno per figura, come per l'erba: nessuna estrazione della simulazione. I posti si numerano dal centro verso i lati, quindi formato, modalità e rotazione non cambiano chi siede dove.

Scartati: ridisegnare ogni persona a ogni fotogramma; file intere che scorrono insieme (più pixel copiati e movimento a blocchi).

**Moduli.**

| File | Che cosa fa |
|---|---|
| `rendering/pubblico.ts`, nuovo | Funzioni pure, senza canvas: posti, movimento, tempo a scatti |
| `rendering/figura-pubblico.ts`, nuovo | Colori, figure preparate e disegno della tribuna |
| `rendering/strato.ts` | A parità di misure svuota il canvas invece di ricrearlo: ora uno strato cambia più volte al secondo |
| `rendering/scena.ts` | Copia lo strato del pubblico; può ridisegnare solo la sua fascia |
| `main.ts` | Tempo del pubblico e ciclo in mira |

```ts
// pubblico.ts
type TempoPubblico = { tempo: number; esultanza: number | null }  // s animati; s di esito visibile dopo un gol, altrimenti null
spettatori(file: number, perFila: number): Spettatore[]
posa(s: Spettatore, t: TempoPubblico, scala: number): { dx: number; dy: number; braccia: number }  // px CSS; 0-1
tacca(t: TempoPubblico): string                 // cambia solo quando c'è qualcosa di nuovo da disegnare
fermaTempo(t: TempoPubblico): TempoPubblico     // l'istante della tacca: stessa tacca, stessa immagine
finoAllaTacca(tempo: number): number            // s fino alla prossima tacca di chi ondeggia: attesa del ciclo in mira
// figura-pubblico.ts
type Pubblico = {
  cima(p: Proiezione): number   // riga più alta, in px CSS, che uno spettatore può raggiungere: da qui comincia lo strato
  disegna(ctx, p: Proiezione, modalita: Modalita, larghezza: number, tempo: TempoPubblico): void
}
creaPubblico(creaCanvas: () => HTMLCanvasElement): Pubblico
// scena.ts
type Vista = { …; pubblico: TempoPubblico }
type Strati = { terreno: Strato; rete: Strato; tribuna: Strato; pubblico: Pubblico }
disegnaScena(canvas, misure, vista, strati, soloPubblico?: boolean): void
```
Lo strato del pubblico usa la chiave del terreno più la tacca. **Nessun indizio (S15.6):** `posa` riceve solo tempo ed esultanza, quindi non può dipendere da punto, potenza, traiettoria o portiere.

**Ordine degli strati.** Cielo, **pubblico**, terreno, rete, ombre, poi figure, pallone e scia per `z`. La rete resta l'immagine preparata una volta: i suoi vuoti sono trasparenti. Lo strato finisce alla riga dell'orizzonte: solo quella riga di pixel, coperta in parte dal prato, si mescola con il pubblico, come oggi con la tribuna.

**Ciclo.**

| Fase | Fotogrammi | Che cosa si ridisegna |
|---|---|---|
| Mira | 12 al secondo: un `setTimeout` fino alla tacca successiva, poi un `requestAnimationFrame` | Solo la fascia del pubblico |
| Carica | Tutti, come oggi, per la potenza | La fascia, quando cambia la tacca |
| Volo, esito con qualcosa in movimento | Tutti, come oggi | Tutta la scena; il pubblico si rifà a ogni tacca |
| Esito a scena ferma | Tutti, per il conto di S7.6 | La fascia, quando cambia la tacca |
| Scelta, fine serie, velo in mira, movimento ridotto in mira | Nessuno | Niente |

- **12 al secondo bastano per ondeggiare:** a pixel interi ogni spettatore cambia posizione al massimo 5 volte al secondo. L'esultanza va a 20 al secondo; a 30, con una prima versione del disegno, i rigori scendevano al 94,6%.
- **Fascia.** Si imposta un ritaglio su righe intere, da sopra le braccia alzate all'orizzonte, e si ripete il disegno normale: porta, rete e figure tornano sopra al pubblico nell'ordine giusto e il resto del canvas non viene toccato.
- **Da fermi si finisce sempre con la fascia.** Un tracciato che attraversa il ritaglio cambia di pochissimo rispetto al disegno intero: 9 valori di colore, al massimo 3 livelli su 255, in Chromium. Dopo ogni disegno intero a scena ferma (tiro nuovo, ridimensionamento, ultimo fotogramma del movimento) si ridisegna quindi subito anche la fascia. Così due immagini a riposo sono identiche.
- Ridisegnare tutta la scena in mira dà lo stesso risultato ma costa il doppio: 21% del processore invece di 10.
- **Tempo.** `tempo` somma gli intervalli tra fotogrammi, ognuno al massimo `FOTOGRAMMA_MASSIMO`, solo se il telefono è in verticale e il movimento non è ridotto. Al ritorno in primo piano e in verticale si azzera l'istante di partenza, non il tempo: il pubblico riprende da dov'era. Con la pagina nascosta il browser non dà fotogrammi e la catena si ferma da sola.
- **Esultanza.** `esultanza` è lo stesso `esitoVisto` che conta i 2 s di S7.6: si fermano e riprendono insieme, e il pubblico non può allungare l'attesa.
- `cancelAnimationFrame` e `clearTimeout` della mira si chiamano a ogni cambio di fase. Alla fine della serie non resta nulla di acceso.

**Passaggi.**
- Mira, carica, tiro ed esiti diversi dal gol: stessa funzione e stesso tempo, quindi nessuno scatto.
- Gol: all'istante zero spostamento in alto e braccia valgono 0. Ognuno comincia dopo 0,02-0,22 s, alza le braccia in 0,25 s e saltella da 0 a 0,35 s più tardi, con il proprio ritmo. L'ondeggiamento continua sotto.
- Tiro successivo: `esultanza` torna null. Il pubblico passa dalle braccia alzate a quelle abbassate dentro la dissolvenza di 200 ms che c'è già.
- Quinto tiro: uguale, poi la fine serie copre la scena e il ciclo si ferma.
- Movimento ridotto: `tempo` resta 0 ed `esultanza` null. Stesse persone, nessun ciclo in mira.

**Costo [E32]**, su un Mac M1 Max; **non misurato su iPhone**.

| | Valore |
|---|---|
| Preparazione delle figure | 4-8 ms in Chromium e in WebKit; 104 ms la primissima volta in WebKit, motore da avviare compreso |
| Quando si prepara | Quando cambia la scala: scelta della modalità, rotazione; nelle punizioni anche a ogni partenza a distanza diversa |
| Memoria | Figure 2,0-3,9 MB, strato 0,1-0,8 MB. Con terreno e rete al massimo circa 7,8 MB |
| JavaScript | Da 19,2 a 21,6 kB gzip |

**Portiere e barriera (#59).** Con la #59 le figure in mira sono ferme e questo ciclo non cambia. Il movimento sul posto è della #69, che userà lo stesso ciclo, da progettare allora:
- la fascia diventa "ciò che si muove a scena ferma": un ritaglio con più rettangoli, pubblico e figure. Il terreno sotto le figure è già un'immagine pronta;
- il loro tempo di mira è `tempo`, con le stesse sospensioni. La tacca dice quando ridisegnare; se serve un ritmo più alto si alza per tutti e si rimisura S15.19;
- margine: in mira si usa il 10% del 25% ammesso.

**Valori per il designer.** Con questi il prototipo dà le misure del §8.

| Valore | Prototipo | Limiti tecnici |
|---|---|---|
| Abiti | `#2C3E5C`, `#5C2B33`, `#2E4B3E`, `#4A3A5C`, `#5E4530`, `#3A4854`, `#1E2A3A`, `#55524C`, `#264C58`, `#6A3B34` | Almeno 5. Luminanza media di ogni riquadro di 8 × 8 px al massimo **0,13**, per la rete (2:1); il prototipo arriva a 0,118. Bastano 0,165 per il pallone, 0,173 per la maglia |
| Pelli | `#A87858`, `#98694A`, `#7C5138`, `#5A3A28` | Luminanza di ogni punto al massimo **0,27** (S15.14). Quindi niente luci più chiare sui visi |
| Capelli | `#1C1714`, `#2E2018`, `#4A3322`, `#5A5650`, `#241C1A` | Come sopra |
| Fondo della tribuna | `#1A2838` | Più scuro degli abiti, o le persone si confondono |
| Buio verso l'alto | `#0A121C`, da 0,14 in basso a 0,42 in alto | Senza lo 0,14 in basso la rete scendeva a 1,90: fuori soglia |
| Luce sulle figure | Da sinistra, come sui pali; metà destra più scura | Solo ombre, non luci |
| Testa, spalle | 0,25 e 0,42-0,48 m | Sullo schermo la testa è larga 4-7 px: dettagli più piccoli di 0,03 m si perdono |
| Posto, gradino | 0,56 m; 0,50 e 0,80 m | Più fitto aumenta il costo in proporzione; gradino sotto 0,40 nasconde i busti |
| Altezza della tribuna | 5 m, come oggi | Più alta costa in proporzione e riduce il cielo; oltre 7 m va rimisurato tutto |
| Ondeggiare: quanti, ampiezza, ciclo | 78%; 1,1-1,9 px in tutto, solo di lato; 2,4-4,2 s | Tra 1,9 e 2,5 px la variazione di S15.15 va dall'8,9 al 9,4%: oltre non c'è margine |
| Braccia alzate | 92% degli spettatori, in 0,25 s | Almeno 75% entro 0,6 s dall'esito |
| Saltelli | 0,16-0,36 m, tra 3,5 e 9 px; uno ogni 0,46-0,64 s | Il limite in px serve: nelle punizioni a 320 px alcuni sarebbero sotto 3 px |
| Ritmo | 12 e 20 al secondo | Oltre 20 nell'esultanza si perde fluidità; in mira 20 costa circa due terzi in più |

### Tuffo, presa e rialzata (#66) [E33]
Copre S16, con le decisioni D49-D56 e D61 e i valori di design §4, "Caduta, presa e rialzata". Cambia solo il disegno, più l'istante in cui compare l'esito dopo una presa: `fisica` e `avversari` non sono cambiati, `simulazione/tiro.ts` aggiunge soltanto letture.

**Il tiro si conosce in anticipo.** Al rilascio di "Tira", `svolgi` simula per intero una **seconda copia** del tiro, con lo stesso scenario e lo stesso comando, e ne conserva percorso e tocchi. Da lì `creaMovimentoPortiere` ricava una volta sola stacco, presa o respinta e movimento. Il tiro mostrato resta quello di `creaVolo`. Costo nel prototipo: 0,13 ms in media, 2,6 al massimo su Mac M1 Max.
- Nessun indizio per chi gioca: fino allo stacco si disegna la simulazione, poi si vede solo ciò che il portiere ha già fatto. Riquadro, bordo bianco e `data-esito` compaiono insieme.
- Nessuna estrazione casuale: a parità di tiro il movimento è lo stesso.

**Moduli.**

| File | Che cosa fa |
|---|---|
| `simulazione/tiro.ts` | Registra i tocchi mentre avvengono; espone `contatti()`, `pallone()` e `piano`. `Volo` ha `tempo()`, l'istante mostrato |
| `simulazione/svolgimento.ts` | `svolgi` |
| `rendering/movimento-portiere.ts` | Classificazione e moto del corpo, delle mani e del pallone tenuto. Funzioni pure, senza canvas |
| `rendering/figura-portiere.ts` | Dalla postura alle parti: gambe piegate, busto chinato, un gomito per braccio, mani libere, braccia davanti al busto |
| `rendering/fine-tiro.ts` | Situazione D: un pallone in aria cade anche vicino alla porta e dalla traversa. `spinta` dopo un gol |
| `rendering/scena.ts` | Pallone tenuto, ombra del portiere, colore dei guanti |
| `rendering/esito.ts`, `interfaccia.ts` | Frase della presa |
| `main.ts` | Crea il movimento al rilascio, lo legge con `tempoMostrato()`, conclude prima il tiro dopo una presa, ferma tutto sotto il velo, dissolve la scia |

```ts
// movimento-portiere.ts; ogni tempo è in secondi dalla partenza del tiro
type PortiereMostrato = Portiere & {
  raccolta: number                   // gambe piegate di chi si rialza, 0-1
  chinato: number                    // busto piegato in avanti di chi raccoglie da terra, 0-1; mai insieme a raccolta
  mani: readonly [PuntoFigura, PuntoFigura] | null   // null: lungo il corpo, secondo posa
  gomiti: readonly [number, number]  // quanto può sporgere ogni gomito dalla retta spalla-mano, in m; 0 = braccio diritto
  bracciaDavanti: boolean            // braccia sopra al busto: con il pallone, da metà del movimento delle mani
}
type MovimentoPortiere = {
  stacco: number
  presa: { tempo: number; raccoglie: boolean; fermato: boolean } | null
  aTerra: number | null              // null se non cade
  inizioRialzata: number | null
  fine: number                       // da qui è fermo
  esito: number                      // quando compare l'esito
  spinta: number                     // da passare a creaFineTiro
  portiere(t: number): PortiereMostrato
  pallone(t: number): Vec3 | null    // null se segue la simulazione
}
creaMovimentoPortiere(sv: Svolgimento, opzioni: { ridotto: boolean }, palloneDopo: (t: number) => Vec3): MovimentoPortiere | null
```
**Per la #59.** Moto e aspetto si toccano solo in `PortiereMostrato`: centro, asse, `posa`, `preparazione`, `raccolta`, `chinato`, mani, gomiti e ordine delle braccia. La figura si ridisegna da questi dati senza cambiare `movimento-portiere.ts`, che da `figura-portiere.ts` prende solo `misuraFigura`, `maniLungoIlCorpo` e `GAMBE_RACCOLTE`: vedi "Portiere e barriera: aspetto (#59)".

**Stacco.** È il tocco; con più tocchi l'ultimo entro 0,20 s dalla fine del tuffo; in una presa quello che la decide; senza tocchi la fine del tuffo, **anche se l'esito arriva prima**: il tuffo iniziato si completa. Solo se l'esito arriva prima dell'inizio del tuffo lo stacco è l'esito, e il portiere si raddrizza.

**Non cadere sul pallone (S16.9).** Se cade senza presa si provano, nell'ordine, questi modi e per ciascuno le attese in aria di 0; 0,05; 0,10; 0,15 e fino a 0,20 s dalla fine del tuffo. Vale il primo in cui il pallone non entra oltre 1,5 cm; se nessuno basta, quello che entra meno. Ogni prova vale con la rialzata spostata di 0,35 m verso i piedi e, se non basta, **sul posto**.

| Modo | Gravità | Corsa di lato | Braccia a terra |
|---|---|---|---|
| 1, normale | 11 m/s² | intera | tese |
| 2 | 11 | 12% | tese |
| 3, 4, 5 | 11 | intera, 50%, 12% | raccolte lungo il corpo, in almeno 0,36 s |
| 6 | 7,2 | 12% | raccolte |

- Con le braccia raccolte più in fretta le mani supererebbero 0,25 m in 1/60 s (S16.2).
- Il modo 6 lascia a un pallone lento, appena oltre la linea, il tempo di allontanarsi.
- La prova comprende sempre anche il movimento ridotto, così lo stacco è lo stesso.
- Dopo un gol, se resta un ingresso oltre 9 cm, il corpo spinge il pallone fino a 0,25 m più dentro la porta: è `spinta`. Vale solo per un pallone che non arriva alla rete.
- Chi è rimasto al centro non cerca alternative: da lì vengono alcuni dei casi rari ammessi da D61.

**Presa o respinta (S16.6, D51).** I limiti stanno in una sola costante, `LIMITI`.
- **Pallone bloccato.** Si guarda il primo tocco: velocità appena prima, distanza orizzontale dal centro del corpo, angolo tra velocità e normale alla capsula, quota lungo il corpo: gambe sotto 0,43 dell'altezza, testa negli ultimi 0,29 m. Chi è al centro prende anche con le gambe: è la **raccolta**.
- **Pallone fermato.** Con "Parata", se dopo l'ultimo tocco utile il pallone tocca solo il portiere e la simulazione finisce con il pallone fermo (sotto 0,3 m/s), a non più di 0,6 m da quel punto, **in pianta** (D56), e di 0,45 m dal piano della porta.
- **0,43 e 0,29 non seguono la figura.** Sono regole di S16.6, non misure del disegno: la #59 cambia busto e testa ma non questi due numeri, o cambierebbe la quota di prese.

**Scritta dopo una presa (S16.12, D54).** L'esito si mostra a `esito = min(presa.tempo + 0,35 s; fine della simulazione)`: 84 passi interi di `DT`.
- In `avanzaScena`, dopo `volo.avanza`: se c'è una presa e `istantanea.tempo` ha raggiunto `esito`, l'istantanea diventa quella finale di `svolgi` con `tempo = esito`, poi si invia `concludi` come sempre. Il tempo mostrato prosegue senza salti.
- Se la simulazione finisce prima vale il percorso normale. Respinta e altri esiti non passano da qui.
- `gioco/stato.ts` non cambia: `esitoVisto` parte da lì, quindi 2 s di S7.6, tiro successivo e fine serie arrivano prima di altrettanto. Presa e respinta si distinguono solo dalla frase.
- Perché: la fine della simulazione arriverebbe oltre 1 s dopo il tocco nel 14-20% delle prese, fino a 4,4 s.

**Moto del corpo.** Formule chiuse nel tempo dallo stacco, indipendenti dal ritmo dei fotogrammi. Posizione, inclinazione e pose partono con il valore e la velocità dell'ultimo passo simulato.

| Fase | Legge |
|---|---|
| Salita residua | Rallentamento costante, al massimo fino a 0,08 m sopra il punto finale del tuffo |
| Caduta | `y = cima − v·t − g·t²/2`, con `g = 11 m/s²`: con 9,81 S16.1 non regge dopo "Barriera". Se così arriverebbe a terra oltre 1,24 s dall'esito, `g = 12,5` e salita residua di 0,02 m al massimo |
| Di lato | Velocità che cala a zero in 0,45 s; a terra scivola al massimo di 0,45 m. Le mani non superano il palo più che allo stacco: se ci arrivano, le braccia si piegano |
| Inclinazione e pose | Cubica con velocità iniziale data e finale zero, che non supera l'arrivo |
| A terra | Disteso, centro a 0,20 m. Un rimbalzo solo, `(0,12 · v)² / 2g`, al massimo 0,06 m |
| Pausa | 0,15 s |
| Rialzata | 0,70 s: raccoglie le gambe, appoggia una mano a terra (non nella presa) piegando solo quel gomito, si raddrizza. Se non finirebbe entro 1,8 s dall'esito si accorciano prima la pausa e poi lei, mai sotto 0,42 s |
| Ginocchia | Sporgono di lato in proporzione a `\|sin θ\|`: con il corpo verticale le gambe sono solo più corte |
| Chi non è in volo | In piedi in 0,4 s. Non cade |
| Raccolta | `chinato` va a 1 in 0,25 s e torna a 0 a 0,75 s. La cima scende a 1,08 m |

**Pallone.**
- **Presa.** Si sposta nel sistema del corpo: lungo l'asse fino al petto (0,62 dell'altezza), girando attorno all'asse e restando a contatto. Se le braccia si accorciano esce verso chi guarda, mai dentro il corpo. Le mani lo raggiungono in 0,3 s; si disegna davanti a loro. L'ombra lo segue.
- **Scia nella presa (D55).** Dal tocco non si allunga e invecchia a velocità doppia.
- **Respinta e altri esiti.** Simulazione fino all'esito, poi `creaFineTiro`. Nella situazione D cade a terra ovunque. Con "Parata" e a meno di 0,45 m dalla porta intanto si scosta in avanti di 0,75 m, per non finire sul portiere.
- **Fermo sulla traversa.** Le rotola sopra verso il campo in 0,3 s, a distanza costante dal suo asse, poi cade davanti scostandosi di altri 0,42 m.

**Confini.** Il corpo resta nel piano `z = 0`: non passa dietro la linea, non tocca la rete e l'ordine di disegno non cambia. Barriera, rete e pubblico non cambiano.

**Ombra del portiere (D53).** Un'ellisse a terra, centrata sotto il corpo disegnato, anche in mira, opacità 0,40.
- **Linea di porta sopra.** È già nel terreno: l'ombra si ritaglia attorno al suo contorno, i cui bordi restano identici.
- **Minimo di 6 px**, misurato in perpendicolare alla linea; se serve si allarga la profondità in metri.
- **Dove copre l'ombra del pallone (S12.4)** quella del pallone si ripassa con opacità **0,60**, solo dentro l'ellisse. Senza, il contrasto è 1,36 contro 1,58 richiesto e schiarire l'ombra del portiere non basta (1,43 con 0,30). I ritagli costano: si fanno solo se i rettangoli delle due ombre si incrociano.

**Movimento ridotto.** Stesso stacco, stessa caduta e stessa presa; niente rimbalzo, scivolata e rialzata.

**Sospensione.** Prima dell'esito il movimento segue il tiro, che prosegue anche sotto il velo. Dall'esito `tempoTiro` avanza solo in verticale, come `esitoVisto`: si fermano e riprendono insieme portiere, pallone, rete e barriera.

**Limiti per chi cambia un valore.** I valori sono in design §4.

| Valore | Oggi | Limite |
|---|---|---|
| Gravità della caduta | 11 m/s²; 12,5 in ritardo; 7,2 per evitare il pallone | S16.3 ammette 7-13 |
| Frenata di lato; scivolata | 0,45 s; 0,45 m | Scivolata al massimo 0,5 m |
| Pausa a terra; rialzata | 0,15 s; 0,70 s, mai sotto 0,42 | Somma al massimo circa 1 s; rialzata almeno 0,4 s |
| Gambe raccolte; ginocchia | 0,40 m; sporgenza per `\|sin θ\|` | Nessuna sporgenza a corpo verticale |
| Pallone al petto; mani | 0,62 dell'altezza; a 0,12 m dal centro, in 0,30 s | Mani più veloci superano 0,25 m in 1/60 s |
| Bordo del pallone tenuto | `#14202E`, 1,5 px | Almeno 3:1 con la maglia: 10,4 con `#FFC53D` |
| Ombra del portiere | 0,40; profonda 0,60 m, almeno 6 px | Più scura di 0,40 l'ombra del pallone non si distinguerebbe |
| Scritta | 0,35 s | Tra 0,30 e 0,40; le mani si chiudono in 0,25-0,30 |

Margini più stretti, misurati sul prototipo: S16.1 dopo "Barriera" 1,198 s su 1,25; piedi e testa 0,187 m su 0,20 nei primi 0,1 s; mani 0,219 su 0,25; in piedi 1,80 s su 1,9.

### Portiere e barriera: aspetto (#59) [E34]
Copre S17.1-S17.12, S17.24, S17.25 e S12. Cambia solo il disegno delle figure: `fisica`, `avversari`, `simulazione`, `gioco` e `movimento-portiere.ts` non si toccano; `main.ts` crea soltanto le immagini dei giocatori, come gli altri strati. Le figure in mira sono ferme; il movimento sul posto è della #69.

**Idea.** Tre passaggi separati, uguali per portiere e giocatori:
1. **postura → scheletro**: dove stanno piedi, ginocchia, anche, spalle, gomiti, mani e testa, in metri lungo il corpo;
2. **scheletro → pezzi**: contorni pieni attorno alle ossa, con un materiale ciascuno e la parte in ombra;
3. **pezzi → canvas**: un bordo unico sotto, poi i riempimenti.

Il primo passaggio è diverso per portiere e giocatori, gli altri due sono comuni. Così le otto pose di S16 hanno per costruzione la stessa corporatura, e la #69 dovrà spostare solo lo scheletro.

Scartati: immagini disegnate a mano (una per posa, con scatti tra l'una e l'altra); ritocchi alle forme attuali, che non hanno anche, ginocchia e collo; sfumature sui corpi (`createLinearGradient` conta i fotogrammi nei test e costa di più).

**Moduli.**

| File | Che cosa fa |
|---|---|
| `rendering/figura-umana.ts`, nuovo | `vesti`: dallo scheletro ai pezzi, con la parte in ombra. Funzioni pure |
| `rendering/aspetto-figure.ts`, nuovo | Dati: corporatura del portiere e dei giocatori, tinte, elenco dei quattro giocatori |
| `rendering/disegno-figure.ts`, nuovo | Bordi e riempimenti sul canvas; immagini pronte dei giocatori. Prende da `scena.ts` ciò che riguarda le figure |
| `rendering/figura-portiere.ts` | `scheletroPortiere`. Restano `misuraFigura`, `maniLungoIlCorpo` e `GAMBE_RACCOLTE`, che servono al movimento. `figuraPortiere` dà i pezzi nel piano della porta |
| `rendering/figura-barriera.ts` | `scheletroGiocatore` e i pezzi di ogni giocatore nel piano della barriera |
| `rendering/scena.ts` | Ordine e ombre a terra, come oggi; chiama `disegno-figure`. `Strati` aggiunge le immagini dei giocatori |

```ts
// figura-umana.ts; s dai piedi alla testa lungo il corpo, lato verso destra, in m
type PuntoCorpo = { s: number; lato: number }
type Scheletro = {
  piedi, ginocchia, anche, spalle, gomiti, mani: readonly [PuntoCorpo, PuntoCorpo]   // sinistra, destra di chi guarda
  testa: PuntoCorpo; collo: PuntoCorpo
  bracciaDavanti: boolean
}
type Materiale = 'pelle' | 'capelli' | 'maglia' | 'pantaloncini' | 'calzettoni' | 'scarpe' | 'guanti'
type Pezzo = { parte: string; materiale: Materiale; contorno: PuntoCorpo[]; ombra: PuntoCorpo[] | null }
vesti(k: Scheletro, c: Corporatura, luce: PuntoCorpo): Pezzo[]      // nell'ordine di disegno
// aspetto-figure.ts
type Giocatore = { altezza: number; pelle: Tinta; capelli: Tinta; taglio: number }   // Tinta = [luce, ombra]
const GIOCATORI: readonly [Giocatore, Giocatore, Giocatore, Giocatore]               // per posto, da sinistra
// disegno-figure.ts: il canvas arriva da fuori, come per gli strati
type Giocatori = { copia(ctx, posto: number, chiave: string, dove: Vec3[], p: Proiezione, contorno: boolean): void }
creaGiocatori(creaCanvas: () => HTMLCanvasElement): Giocatori
```
- `vesti` non conosce tempo, tiro, seed o modalità: S17.17 e S17.24 valgono per costruzione.
- **Giocatori sempre gli stessi (S17.5).** Il posto è l'indice in `Istantanea.barriera`; nelle barriere da tre si usano i primi tre. Nessuna estrazione, nemmeno separata.

**Forme.** Arti come segmenti con estremità arrotondate e due raggi diversi, busto come poligono con spalle e vita, testa ovale con i capelli ritagliati dallo stesso contorno. Circa 25 pezzi per figura. Bastano 5 punti per estremità: sullo schermo un braccio è largo circa 4-6 px.
- **Ombra di S17.3.** Ogni pezzo ha una fascia più scura dal lato opposto alla luce, tagliata parallela al suo asse. La luce viene da sinistra e un po' dall'alto, come sui pali. La larghezza della fascia è proporzionale a quanto l'asse è di traverso alla luce: quando il corpo ruota nel tuffo si stringe fino a zero e ricompare dall'altra parte, **senza scatti**. Una fascia a larghezza fissa cambierebbe lato di colpo.
- **Bordo unico.** Un solo tracciato con tutti i contorni, tratteggiato sotto la figura: ne resta la parte esterna. Il bordo bianco di "Parata" e quello `#FFC53D` di "Barriera" sono lo stesso tracciato più largo, dietro. Tra braccio e busto dello stesso colore serve una linea sottile interna.
- **Guanti.** L'orientamento segue l'asse del corpo, non l'avambraccio: quando le mani passano accanto alle spalle l'avambraccio si accorcia quasi a zero e si gira di colpo. Nel prototipo, che usava l'avambraccio, i guanti saltavano di 0,41 m in 1/60 s.

**Rapporto con le sagome.** Le capsule non cambiano, e con loro contatti, presa, pallone tenuto e S16.9, che si misura tra pallone e **capsula** disegnata: finché `movimento-portiere.ts` non cambia i suoi numeri restano quelli di D61.
- La figura si adatta alla sagoma, non il contrario. Il portiere in piedi resta alto 2,10 m, perché la sagoma lo è: più basso, il pallone rimbalzerebbe sopra la testa.
- Restano nei loro punti: piedi alla base, cima della testa a `H`, polsi in punta alla capsula nel tuffo, mani e gomiti dati dal movimento, 1,08 m da chinato.
- Cambiano: anche a 0,49 dell'altezza (oggi le gambe finiscono a 0,30), spalle larghe 0,50 m, testa ovale, mani lungo il corpo a 0,49 dell'altezza (oggi 0,54, sopra il bacino). Quest'ultimo numero sta in `figura-portiere.ts` e lo legge anche il movimento: con 0,49, e 0,62 da piegato come oggi, i test di S16 passano senza modifiche, con la figura di oggi.
- Le regole della presa **non** si ricavano dalla nuova figura: vedi "Presa o respinta".
- Nel tuffo i guanti si aprono oltre il polso fino in punta alla capsula: senza, la punta resta scoperta di 0,13 m.

**S17.6 e S17.7, misure.** Quota di sagoma coperta, su una griglia di 5 mm. "Pallone intero": posizioni in cui un pallone, tutto dentro la sagoma, non toccherebbe la figura.

| Posa | 1.0.12 | Minimo di S17.7 | Prototipo | Sporgenza | Varco per un pallone intero |
|---|---|---|---|---|---|
| In piedi | 96,9% | 91,9 | 91,9 | 0,101 m | no |
| Piegato | 90,7 | 85,7 | **84,2** | 0,102 | no |
| Tuffo, tre inclinazioni | 95,5-96,2 | 90,5-91,2 | 91,6-91,8 | 0,07 | no |
| Tuffo a metà posa | 96,7 | 91,7 | 92,6 | 0,07 | no |
| Al centro a metà posa | 99,0 | 94,0 | **86,1** | 0,06 | no |
| **Al centro, braccia alzate** | 95,7 | 90,7 | **71,1** | 0,09 | piccolo, tra le mani: si chiude avvicinandole |
| Giocatori della barriera | 85,6 | 80,6 | 81,0-83,2 | 0,05 | no |

- Il prototipo ha una corporatura robusta. Con una snella si scende a 85% in piedi e nel tuffo e a 72-74% nella barriera: **S17.7 decide la corporatura**, cioè maniche e pantaloncini larghi, braccia vicine al corpo, gambe piene.
- In piedi è al limite; piegato manca 1,5 punti, da recuperare allargando pantaloncini e gambe **[S]**. La sporgenza supera 0,10 m di 1-4 mm, sui guanti, anche in 544 tiri veri fino allo stacco (massimo 0,104): basta avvicinarli al corpo. Nessuna parte va sotto il prato.
- **Al centro il minimo non è raggiungibile.** Lì la sagoma è larga 0,60 m e alta 2,50, molto più di un uomo con le braccia alzate: per il 90% servirebbe il blocco di oggi. In sei varianti il massimo è 71,5%.
- **Tra due teste vicine** la figura di oggi non lascia passare il centro di un pallone, perché le teste sono larghe 0,32 m. Con le teste di S17.1, larghe 0,20-0,24, sopra le spalle restano circa 0,27 m: un pallone di 0,22 ci starebbe, e la simulazione lo respinge. Contando solo i palloni interi dentro la sagoma il varco non c'è. S17.7 non dice quale dei due conti vale.
- **Domanda aperta al product-owner** su questi ultimi due punti. Fino alla risposta le soglie restano quelle di S17.7; designer e sviluppatore possono lavorare al resto.

**Costo.** Metodo di S12.7, mediana di 3 giri, percentuale di intervalli fluidi; tra parentesi i soli 2 s dopo l'esito. Mac M1 Max, **non misurato su iPhone**.

| | 1.0.1 | 1.0.14 | Tutto ridisegnato | Con le immagini pronte |
|---|---|---|---|---|
| Rigori, gol | 100 (100) | 98,1 (92,8) | 97,5 (90,8) | 97,5 (90,8) |
| Rigori, presa | 100 (100) | 100 (100) | - | 99,8 (100) |
| Rigori, respinta | 100 (100) | 99,1 (97,4) | 97,5 (93,8) | 98,3 (95,7) |
| Punizioni, gol | 98,1 (98,3) | 97,4 (91,8) | **88,7** (64,4) | 97,4 (92,8) |
| Punizioni, presa | 98,4 (99,2) | 98,8 (99,2) | - | 99,2 (100) |
| Punizioni, respinta | 94,7 (85,6) | 95,8 (88,8) | **86,3** (54,9) | 95,8 (88,9) |
| Processore in mira, rigori; punizioni | - | 8,9; 6,4% | 9,4; 7,9% | 9,5; 6,7% |

Le due colonne del prototipo vengono da due prove diverse; 1.0.1 e 1.0.14 sono quelle della seconda, e nella prima i loro totali differivano di 0,1 punti al massimo.

- **I giocatori sono immagini pronte.** Ridisegnarli a ogni fotogramma non regge: è la prima versione della tabella. In tiro la barriera è rigida, quindi ogni giocatore si prepara una volta per scenario, con la chiave del terreno, e si copia a pixel interi. Nel salto si sposta solo in verticale: la differenza dalla prospettiva vera è sotto mezzo px.
- Il contorno `#FFC53D` di "Barriera" è un'altra immagine per giocatore, preparata alla comparsa dell'esito e copiata dietro a tutti. **Non provato**: il prototipo lo ridisegna, e nessuna prova di fluidità finisce con "Barriera". Lo sviluppatore ne aggiunge una.
- Il portiere cambia posa di continuo e si ridisegna.
- Preparazione: 0,2-0,3 ms per giocatore in Chromium, non rallentato; al massimo 1 in WebKit. Quattro immagini da 114 × 271 pixel a 430 × 932: circa 0,5 MB.
- JavaScript: da 26,7 a circa 28,7 kB gzip.

**Contrasti**, calcolati sui colori del prototipo contro i riquadri peggiori già misurati per prato (luminanza 0,171 vicino alla porta) e pubblico (0,118):

| Elemento | Prato | Pubblico | Nota |
|---|---|---|---|
| Maglia in luce `#FFC53D` | 3,0 (misurato 3,19 nella #60) | 4,0 | **Non si scurisce**. È circa il 65% del busto in piedi |
| Maglia in ombra `#E0A21F` | 2,1 | 2,8 | 1,42 contro la luce; S17.3 chiede 1,2, che si ha già con `#EDB030` |
| Guanti `#7DD3F5` | 2,8-3,5 | 3,7 | Solo contro il pubblico è richiesto 3 |
| Bordo scuro `#14202E` | 2,8-3,5 | meno di 2,6; 1,4 sul parapetto | Non basta da solo attorno alla testa |
| Bordo chiaro `#F4F6F8` | 4,4-5,3 | 5,8 | Barriera |
| Viso `#FFD9B8` | 3,6-4,4 | 4,7 | |
| Capelli `#4A2E1C` | 2,1-2,6 | 2,0 | |

- **Testa del portiere (S17.10).** Con capelli scuri e bordo scuro solo il viso si stacca: circa un terzo del contorno, contro la metà richiesta. Servono un filo chiaro attorno alla testa o ai capelli, oppure capelli molto chiari (luminanza almeno 0,49 contro il pubblico). La barriera è a posto: il bordo chiaro gira attorno a tutto.
- Il bordo del pallone tenuto ha 7,3 anche sulla maglia in ombra: S16.14 vale.

**Che cosa sceglie il designer**, entro questi limiti:

| Scelta | Prototipo | Limite |
|---|---|---|
| Altezza della testa | Portiere 0,32 m; giocatori 0,268 | Portiere 0,263-0,323; giocatori 0,225-0,269, il più basso è 1,75 |
| Altezze dei giocatori | 1,80; 1,76; 1,79; 1,75 | 1,75-1,80. Se è uno dei due aspetti che distinguono una coppia, almeno 0,03 m |
| Larghezza di spalle, fianchi | 0,50; 0,45 m | Spalle più larghe. Meno di così e S17.7 non regge |
| Mani lungo il corpo | 0,49 dell'altezza | Tra bacino e metà coscia. Se cambia si rilanciano i test di S16.2 |
| Quota in ombra | Fino al 37% della larghezza | La luce almeno metà della maglia |
| Braccia a metà del tuffo | Le mani passano davanti al viso per circa 0,05 s | Mani su un percorso più esterno, o gomito in fuori, entro 0,10 m dalla sagoma |
| Bordi | Scuro 1,2 px, chiaro 1,5 px | Il chiaro continuo e tra giocatori vicini; linee interne al massimo 1 px |
| Capelli, scarpe, collo, orlo dei pantaloncini | Appena abbozzati | Sotto 0,03 m non si vedono: a 320 px la testa del portiere nelle punizioni è larga 6-7 px |

Colori riservati, perché i test li riconoscono: `#FFC53D` solo per maglia e calzettoni del portiere, `#0B2A16` per le ombre a terra, `#F4F6F8` nei riempimenti per il pallone.

**Aperto alla #69, senza realizzarla.**
- Lo scostamento si applicherà allo **scheletro**, prima di `vesti`: piedi fermi, il resto segue. Corporatura, ombre, bordi e ordine non cambiano.
- In mira i giocatori si disegneranno dal vivo, a 12 fotogrammi al secondo come il pubblico; tornati alla posa ferma si riusano le immagini pronte. Per questo le immagini sono solo della posa ferma e `disegno-figure` sa fare entrambe le cose dall'inizio. Costo in mira con i giocatori ridisegnati ogni volta, misurato: 7,9% del processore nelle punizioni, su un limite di 25. Non comprende un'eventuale zona da ridisegnare più grande.
- L'ingombro si ricava dai contorni: servirà per la zona da ridisegnare.
- Margine: la sporgenza di S17.6 comprende il movimento, e in piedi i guanti arrivano già a 0,10 m, come oggi. Per vedersi (S17.15) la testa deve spostarsi di circa ±0,022 m nel formato più piccolo (calcolato): conviene che **in piedi le mani sporgano al massimo di 0,07 m**, un valore in `figura-portiere.ts`, altrimenti lo cambierà la #69.

**Ordine di lavoro.**
1. Risposta del product-owner su S17.7; intanto il design.
2. `tests/supporto/sagome.ts` con le quote della 1.0.12, poi `figura-umana`, scheletro del portiere in piedi e nel tuffo: subito le misure di S17.1, S17.6 e S17.7, prima di rifinire l'aspetto.
3. Le altre pose di S16, con i test di continuità.
4. Barriera e immagini pronte; subito la fluidità, dalla punizione respinta, che ha il margine minore.
5. Contrasti nelle 16 scene, poi adattamento dei test e suite intera nei due motori.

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

1. Rigori: parte da `x = 0`. Punizioni: distanza uniforme tra 0,3 e 1,0 m dal centro, dal lato opposto al palo coperto. `estraiPortiere(casuale, x = 0)` riceve la posizione già estratta: le sue sei estrazioni restano uguali nelle due modalità.
2. Alla partenza la simulazione calcola punto e tempo di arrivo del pallone alla linea `z = 0`, con il terreno ma senza ostacoli. Se non ci arriva, usa la posizione finale entro 5 s. Zona: centro se `|x| ≤ 1,0`, altrimenti sinistra o destra.
3. Con probabilità `L` legge la zona giusta, altrimenti sceglie a caso una delle tre. Rigori: `L` sale da 0 a 0,55 quando il tempo di volo va da 0,42 a 0,72 s. Punizioni: `L = 0,40` a ogni tempo di volo. Forma dei parametri, con la crescita solo dove serve:
   ```ts
   type Lettura = { massima: number; crescita?: { tempoMinimo: number; tempoMassimo: number } }
   const LETTURA: Record<Modalita, Lettura> = {
     rigori: { massima: 0.55, crescita: { tempoMinimo: 0.42, tempoMassimo: 0.72 } },
     punizioni: { massima: 0.4 },   // senza crescita la probabilità è sempre la massima
   }
   ```
4. **Mira.** Zona giusta: punto di arrivo più un errore gaussiano. In verticale la deviazione standard è 0,16 m; in orizzontale 0,16 m se l'arrivo è entro 1 m dal centro della porta, 0,28 m oltre 2,5 m, in proporzione nel mezzo. Il vettore dell'errore si accorcia a 0,50 m se è più lungo. Limiti `|x| ≤ 3,8` e `0,15 ≤ y ≤ 2,5`: ciò che li supera rientra di altrettanto (riflessione), altrimenti sui tiri rasoterra metà degli errori sparirebbe. In orizzontale **prima si riporta l'arrivo entro ±3,8 m, poi si aggiunge l'errore e si riflette**: vedi "Tiri molto fuori". Zona sbagliata: `(±2,0; 0,9)` o il centro.
5. **Tempi.** Preparazione, poi tuffo: vedi "Tuffo a tempo".
6. Tuffo laterale: il centro va verso il bersaglio e si ferma a 1,26 m **dal bersaglio**, che le mani raggiungono. Se il bersaglio è già a portata di mani, il centro si sposta comunque di 0,3 m verso di esso. Capsula di raggio 0,20 m che in 0,2 s ruota da verticale verso il bersaglio: 0,8 m dietro il centro, 1,40 m davanti. Centro mai sotto 0,20 m, estremi mai sotto 0,15 m. Posizione finale e inclinazione si calcolano dalla posizione **in piedi**, non da quella piegata.
7. Centro: il corpo si sposta di lato fino alla `x` del bersaglio e sale a 1,20 m, metà della capsula a braccia alzate. La capsula resta verticale e in 0,2 s arriva a raggio 0,30 m, da 0,10 a 2,30 m.

**Zona nelle punizioni.** Il portiere parte a 0,3-1,0 m dal centro: la zona giusta si ricava da `x − x del portiere`, non da `x`. Il limite resta 1,0 m; nei rigori non cambia nulla. Prima, un pallone rasoterra vicino a lui ma oltre 1 m dal centro della porta lo faceva tuffare di lato, e il corpo gli passava sopra: era la causa del tiro facile da sinistra. La correzione **non è facoltativa**: senza, con il tuffo a tempo S8.2 arriva a 69,0% e S8.5 a 82,4% **[P30]**.

**Tiri molto fuori (S5.15, D29).** In `mira`:
```ts
x: rifletti(limita(arrivo.x, -BERSAGLIO_X_MASSIMO, BERSAGLIO_X_MASSIMO) + k * x, -BERSAGLIO_X_MASSIMO, BERSAGLIO_X_MASSIMO)
```
- Riflettere anche l'arrivo portava la mira verso il centro e, oltre circa 6,3 m, dal lato opposto. Ora, con un arrivo oltre 3,8 m, il bersaglio sta sempre tra 3,3 e 3,8 m dalla parte del pallone: il portiere si tuffa verso il palo.
- Con un arrivo entro 3,8 m, quindi per ogni pallone in porta, il risultato è identico a prima.
- L'altezza **non** cambia: riportare entro i limiti anche `y` è stato provato e sposta i gol (su 308.000 tiri circa 820 in meno e 1.400 in più), senza che S5.15 lo chieda.

#### Tuffo a tempo (D26) [P30]
Vale per rigori e punizioni, con gli stessi valori. Tempi in secondi dalla partenza del tiro.

1. **Ritardo**: uniforme 0,02-0,06 s, come prima. Il portiere è fermo in piedi.
2. **Preparazione**: il centro scende di 0,12 m in 0,15 s, con legge `q² · (3 − 2q)`, poi resta piegato fino al tuffo. Capsula verticale con la base ferma: 0,80 → 0,68 m dietro il centro, 0,95 → 0,83 m davanti. Nessuno spostamento di lato. Dipende solo dal tempo trascorso, quindi non può rivelare la zona.
3. **Durata del tuffo**: `T = max(0,2; tempo di percorrenza)`, con accelerazione 80 m/s² fino a 6 m/s. La distanza va dalla posizione tutta piegata a quella finale.
4. **Errore sui tempi**, da un solo valore estratto `e` in [0, 1):
   - `e ≥ 0,15`: il tuffo finisce prima dell'arrivo, uniforme tra 0 e 0,12 s;
   - `e < 0,15`: finisce dopo, uniforme tra 0,05 e 0,06 s, moltiplicato per una quota che sale da 0 a 1 tra 0,42 e 0,60 s di volo. Sui tiri forti il portiere è già al limite e non si aggiunge altro ritardo.
5. **Inizio del tuffo**: `max(ritardo + minimo; volo + errore − T)`. `minimo` sale da 0 a 0,15 s tra 0,70 e 0,80 s di volo: garantisce S5.10.
6. Il tuffo parte dalla posizione raggiunta, anche se la piega non è finita: nessun salto. Vale per ogni zona, giusta o sbagliata. Un tiro che non raggiunge la linea usa il tempo di fine della previsione; nella griglia non ce ne sono.

Costanti in `parametri.ts`: `ERRORE_MIRA { verticale, centrale, angolato }`, `DISTANZE_MIRA`, `ERRORE_MIRA_MASSIMO`, `ABBASSAMENTO`, `DURATA_PREPARAZIONE`, `VOLO_PREPARAZIONE`, `ANTICIPO_MASSIMO`, `PROBABILITA_TARDI`, `RITARDO_TUFFO`, `VOLO_TARDI`. `SceltePortiere.errore` diventa in deviazioni standard e si aggiunge `tempismo`; `PianoPortiere` aggiunge `inizioTuffo`. `L` non cambia.

**Istantanea.** `portiere` contiene:
- `centro` e `capsula`: comprendono già la piega, e i contatti usano queste;
- `posa`: 0 fino all'inizio del tuffo, 1 dopo 0,2 s. Prima partiva dalla fine del ritardo;
- `preparazione`, nuovo, solo per il disegno: 0 in piedi, 1 piegato; nel tuffo scende a 0 come `piega raggiunta · (1 − posa)`. `creaVolo` lo interpola.

Con la piega `L` e `H` passano da 2,10 a 1,86 m. Nessuna parte della figura sporge dalla capsula di oltre 0,10 m.

**Dopo lo stacco** il disegno non segue più la simulazione: vedi §2, "Tuffo, presa e rialzata (#66)". Se l'esito arriva a tuffo in corso, solo dopo "Barriera" o nei pochi centesimi dopo gli altri esiti, il disegno lo completa con la stessa legge e lo stacco è alla fine del tuffo. Se il tuffo non è iniziato, il portiere si raddrizza e non si tuffa.

**Quanto può durare il tuffo dopo l'esito.** Dopo "Barriera" al massimo 0,675 s, dalla partenza più lontana al bersaglio più lontano; misurato 0,652 su 1.088.000 punizioni. Dopo gol, fuori e palo 0,108 s misurati. Se cambiano velocità, accelerazione, partenza o limiti del bersaglio si ricalcolano: ne dipende S16.1.

### Barriera
- Centro a 9,15 m dal pallone verso il palo più vicino; giocatori a 0,50 m l'uno dall'altro, perpendicolari a quella direzione. Zona centrale: palo scelto dal seed. La normale alla barriera è la direzione orizzontale pallone-palo.
- Giocatore: capsula verticale alta 1,80 m, raggio 0,25 m.
- Salto unico per tutti: ritardo uniforme 0-0,3 s, altezza `h` uniforme 0,3-0,5 m, moto balistico con velocità iniziale `√(2gh)`. Dopo la ricaduta i giocatori restano a terra.

### Partenza delle punizioni
Zona con probabilità 1/3 ciascuna; distanza uniforme 18-25 m; `x` uniforme in ±3 m al centro, 6-12 m ai lati.

## 6. Seed

- Generatore `mulberry32` in `comune/casuale.ts`, con rimescolamento del seed, perché i test usano seed consecutivi.
- `?seed=<intero 0-4294967295>` fissa il seed della serie. Se manca o non è valido si usa `crypto.getRandomValues`.
- Seed di ogni tiro = `mescola(seedSerie, indice)`, dove `indice` conta i tiri preparati da quando si è aperta la pagina, serie precedenti comprese: cresce a ogni nuovo tiro, con "Rigioca" e con "Cambia modalità". Così una serie nuova non ripete la precedente. Un tiro annullato non lo fa crescere.
- `creaScenario` estrae **subito** tutti i valori casuali, comprese le scelte del portiere, in ordine fisso e in numero costante. La potenza e il punto non cambiano quindi le estrazioni. Il portiere ne usa sei: lettura, zona casuale, due per l'errore di mira, ritardo, tempismo.
- Ordine delle estrazioni. Rigori: le sei del portiere. Punizioni, sempre 13:

  | Estrazioni | Valori | Card |
  |---|---|---|
  | 1-3 | zona, distanza, `x` della partenza | #12 |
  | 4-6 | palo della zona centrale, ritardo del salto, altezza del salto | #13 |
  | 7 | distanza del portiere dal centro | #14 |
  | 8-12 | le prime cinque del portiere | #14 |
  | 13 | tempismo | tuffo a tempo |

  Partenza e palo si estraggono **sempre**, anche se la partenza è fissa o la zona è laterale, e in quel caso si scartano. Ogni card aggiunge estrazioni solo in coda, quindi ciò che era già estratto non cambia: con il tempismo S6.1 e S5.3 danno gli stessi numeri di prima.
- Unit test: seed passato a `creaScenario`. E2E: `?seed=`.

## 7. Input, rendering e piattaforma

- Pointer Events, solo puntatore primario. `touch-action: none` e `user-select: none` sui comandi, `contextmenu` annullato.
- "Rilascio fuori" si decide confrontando le coordinate di `pointerup` con il rettangolo del pulsante: con il tocco il puntatore resta catturato e `pointerleave` non è affidabile.
- La potenza si calcola dai tempi di pressione e rilascio con `performance.now()`, non dall'ultimo fotogramma disegnato.
- Canvas per campo, porta, pallone in volo e avversari, con `devicePixelRatio` limitato a 2 **[S]**. DOM per pallone da colpire, pulsanti, potenza, punteggio, esito e inviti.
- Prato e linee si disegnano una volta su un canvas nascosto e si copiano a ogni fotogramma (§2, "Erba").
- `proiezione.ts` è l'unico punto che converte metri in pixel. Valori visivi e inquadratura sono in `docs/design.md`.
- Smartphone: `matchMedia('(pointer: coarse)')` e `min(screen.width, screen.height) ≤ 500`. Orientamento: `matchMedia('(orientation: portrait)')`.
- Solo caratteri di sistema e risorse locali (D14).

### Stato leggibile dai test
`<main id="gioco">` espone attributi di sola lettura, sempre presenti anche in produzione, anche se nella scelta quasi tutti vuoti (§2): `data-fase`, `data-modalita`, `data-seed`, `data-tiro`, `data-gol`, `data-esito`, `data-uscita` (vuoto se non è `Fuori`), `data-potenza` (0-100), `data-u`, `data-v`. Non esistono comandi nascosti per i test.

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

- In CI conta soprattutto la macchina assegnata: gli stessi 447 test sono durati da 39 a 67 s. I 47 test di `s6-punizioni` pesano 1,6 s: i 68,5 s non sono un peggioramento dovuto alla card.
- **[CI29]** In CI S8.1 dura 11-27 s, S8.4 13-32 s, S8.2 16-44 s per zona. **[CI30]** Con il tuffo a tempo: S8.1 8-19 s, S8.4 13-36 s, S8.2 16-50 s per zona, S5.14 6-19 s per i rigori e 3-13 s per ogni partenza delle punizioni. Il margine sui 60 s di S8.2 è di circa 10 s.
- **S8.2 [P29]:** 73.000-85.000 tiri per zona, 8-11 s per zona in locale, circa 27 s di calcolo in tutto.
- **`npm test` non va diviso in più job.** **[CI30]** Il job `unit` dura 103-203 s, il job WebKit più lento 206-258 s: in tutte e sette le corse è ancora WebKit a decidere l'attesa, nel caso più stretto per 22 s. Si divide, con `vitest run --shard` in una matrice come per gli E2E, solo se `unit` diventa il job più lento o se un test di difficoltà supera in CI i 60 s. `npm test` completo in locale resta un comando solo.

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

### Scena più realistica (#60)
**Leggere il prato.** I test E2E non usano comandi nascosti: prima di aprire la pagina `addInitScript` avvolge `CanvasRenderingContext2D.prototype.drawImage` e conserva la sorgente quando la destinazione è `#scena`. È il terreno vero, con prato e linee ma senza rete, figure e ombre. Un controllo confronta con `#scena` i suoi pixel lungo i lati e in fondo, dove non c'è altro, per provare che è proprio ciò che si vede. Restano da escludere solo linee e dischetto, con la geometria di `proiezione.ts` e 3 px di margine. L'aiuto sta in `tests/supporto/prato.ts`.

**Definizioni.** Luminosità è la luminanza relativa WCAG, da 0 a 1. La media di un riquadro si fa sulle luminanze, non sui valori RGB: è la scelta più severa, perché dà un prato più chiaro.

| Criterio | Dove | Come |
|---|---|---|
| S12.1, S12.3 | `s13-prato.spec.ts` | Tutti i riquadri 8 × 8 px CSS di solo prato, a passi di 1 px: il più chiaro con `z < 3 m` contro la maglia, il più chiaro in assoluto contro linee, pallone e bordo della barriera. Copre ogni posizione, anche in volo. Le ombre scuriscono il prato e aumentano questi contrasti |
| S12.2 | `s12-confronto.test.ts` (U) | Vedi "Confronto con la 1.0.1" |
| S12.4 | `s13-prato.spec.ts` | Ombra calcolata sui pixel del prato con il colore e l'opacità della scena, contro l'anello attorno, in molti punti di una sola striscia. Minimo: i contrasti della 1.0.1, **1,659** sulla striscia chiara e **1,580** sulla scura. In più, una punizione vera con il pallone fermo: 1,58 nella 1.0.1, 1,70 nel prototipo |
| S12.5, S12.6 | test esistenti | `s9-scena-disegnata`, `s9-linee`, `s10-percorso-completo` |
| S12.7 | `tests/a-richiesta/fluidita.spec.ts` | Vedi "Fluidità" |
| S12.8 | tutta la suite | Due motori, `registraProblemi` |
| S13.1 | `s13-prato.spec.ts` | Scarto tipo della luminanza entro 1 m dal pallone, dentro la sua striscia: almeno 0,01 (prototipo 0,033, prato piatto 0). La luminanza media resta entro 0,010 da quella della striscia senza fili |
| S13.2 | `s13-prato.spec.ts` | Media di `\|ΔL\|` tra pixel del canvas vicini in orizzontale, in tre zone: entro 1 m dal pallone, striscia a metà strada, striscia 0-3 m davanti alla porta, a 0,3 m dai bordi |
| S13.3 | `s13-prato.spec.ts` | Media di ogni striscia, fuori dalle linee. "Visibile" è una striscia alta almeno 2 px CSS al centro della scena. Dove c'è spazio si confronta anche il solo mezzo metro ai due lati del confine: prova che cade ogni 3 m |
| S13.4 | `s13-prato.spec.ts` | Terreno e `#scena` identici a 1 s di distanza, con `toDataURL`. Un gol per modalità, controllato due volte dopo il tiro, con la rete in movimento e a scena ferma: il terreno è lo stesso e nessun pixel del prato in `#scena` cambia fuori da dove passano pallone, scia, ombra, figure e rete |
| S13.5, S13.6 | `s13-prato.spec.ts` | Terreno identico dopo orizzontale e ritorno, in una pagina nuova con lo stesso seed e con `reducedMotion: 'reduce'`. "Rigioca" cambia scenario nelle punizioni: il confronto si fa nei rigori, in `s7-serie`, che confrontava già la scena dopo "Rigioca" con quella iniziale: nessuna serie e nessun controllo in più |
| Una sola preparazione per scenario | `s13-terreno.test.ts` (U) | `creaStrato` con un canvas finto: stessa chiave, un solo disegno; ogni voce della chiave cambiata, uno nuovo. Prova anche il caso senza contesto e, su `disegnaPrato`, che i fili si ripetano uguali e siano sempre più tenui verso la porta |

I confronti di immagini valgono solo nello stesso motore e nella stessa corsa: Chromium e WebKit arrotondano i bordi in modo diverso. Niente immagini di riferimento nel repository.

**Tempi in CI.** `s13-prato` ha 20 test per motore: uno per scena (quattro formati, un rigore e tre zone, 16 in tutto), uno per modalità per S13.4-S13.6 e uno con gol per modalità. Terreno e scena si leggono con una sola `getImageData` ciascuno. I test nuovi hanno spostato i confini delle parti WebKit: vedi i pesi al §9.

**Confronto con la 1.0.1.** `tests/unit/s12-confronto.test.ts` confronta la simulazione con `tests/supporto/confronto-1.0.1.json`, generato **una volta** dal codice della tag e mai rigenerato da quello corrente. Serve a tutte le card della scena.
- Contenuto: per modalità, seed 0-9 e otto comandi, cioè 160 tiri con esito, uscita, istante dell'esito e posizioni di pallone, portiere e giocatori alla partenza, ogni 0,25 s e all'esito. Numeri arrotondati a 10⁻⁶ e confrontati con tolleranza 2,1 · 10⁻⁶, per non dipendere dall'ultima cifra di Node o del processore. 124 kB.
- I tiri registrati comprendono tutti gli esiti possibili di ciascuna modalità; il test lo controlla.
- La funzione che scrive la traccia è la stessa che la rilegge, in `tests/supporto/confronto.ts`. Per generare il file si estrae la tag con `git archive v1.0.1` in una cartella temporanea e si esegue lì: i comandi sono in testa a `confronto.ts`.
- **[E30]** Nel prototipo, con 480 tiri, le due tracce sono uguali e il calcolo dura meno di 0,1 s.
- Un cambio voluto della simulazione, in futuro, richiede una decisione del product owner, non un file rigenerato.

**Fluidità (S12.7).** `npm run test:fluidita`, solo Chromium e solo in locale: in CI la macchina varia troppo.
1. Si estrae la tag con `git archive v1.0.1` in una cartella temporanea, con un collegamento a `node_modules`, e si compila con `vite build`. Le due versioni si servono su porte diverse; alla fine i server si chiudono e la cartella si cancella.
2. 390 × 844, densità 3, `Emulation.setCPUThrottlingRate` 4, orologio vero. Un tiro che segna anche con ±10 punti di potenza, perché la pressione rallentata non è precisa. Sono: rigori seed 4, punto (0; 0), 45%; punizioni seed 1, punto (0,3; 0,3), 55%.
3. Si registrano gli istanti di `requestAnimationFrame` dalla mira, 1 s prima di "Tira", fino a 2 s dopo l'esito, **senza** il fotogramma che prepara il tiro successivo. Il test pretende l'esito "Gol".
4. Cinque giri alternati, 1.0.1 e nuova. Conta la mediana delle percentuali di intervalli fino a 20 ms. Un giro solo non basta: vedi sotto. Nulla deve girare insieme alla prova.

Soglia: 95%; se la 1.0.1 non ci arriva nella stessa prova, al massimo 5 punti meno di lei (S12.7).

| Mediana, 1.0.1 → nuova | Rigori | Punizioni |
|---|---|---|
| Prototipo **[E30]**, sette giri | 100 → 100% | 96,6 → 97,6% |
| Codice della #60, sviluppatore | 99,6 → 99,6% | 95,9 → 96,2% |
| Codice della #60, tester | 98,4 → 98,4% | 91,4 → 94,1% |

- L'erba non peggiora la fluidità in nessuna delle tre prove.
- Nelle punizioni il 95% non è garantito nemmeno per la 1.0.1: dipende dalla macchina e da cos'altro è acceso. Nella prova del tester vale la seconda parte di S12.7. Si confrontano quindi solo valori della stessa prova, mai quelli di prove diverse.
- Un giro solo non basta: nel prototipo uno è sceso all'87,4%, gli altri sei stavano tra 96,2 e 98,0.

### Porta (#62) [E31]
| Criterio | Dove | Come | Prototipo |
|---|---|---|---|
| S14.1 | `s14-porta.spec.ts` | Profilo di pixel attraverso i due pali e la traversa: chiaro a sinistra e in alto, scuro a destra e in basso, stesso verso sui due pali | sì |
| S14.2 | `s14-porta.spec.ts`, `s14-pali.test.ts` (U) | U: base, direzione, spessore minimo di 1,5 px, ordine sotto le linee. E: sul terreno (`osservaTerreno`), il prato lungo la direzione attesa è più scuro di quello accanto, dalla base di ciascun palo; la linea di porta resta bianca | 1,5-1,6 calcolato; circa 1,8 con i valori nel codice |
| S14.3 | `s14-porta.spec.ts` | Bordo interno letto dai pixel contro la proiezione di `\|x\| = 3,66` e `y = 2,44` | asse e spessore: 0,4 px al massimo |
| S14.4 | `s14-porta.spec.ts` | Due metodi (design §9). Pali bianchi: quota dei pixel dello spessore con almeno 3:1 rispetto al fondo accanto. Con "Palo": contrasto della sola fascia in luce, sui pixel pieni, e quota dello spessore che occupa, dove un pixel coperto in parte conta per la parte coperta | bianchi 60%; dorati 3,21 e 65% (nel codice) |
| S14.5 | `s14-porta.spec.ts` | Vertici tracciati sul canvas nascosto della rete contro la scatola diritta, proiettata dal test | almeno 6,8 px |
| S14.6 | `s14-rete.test.ts` (U) | `riposo`: ferma su pali, traversa e terra; sempre dentro la scatola, mai `z > 0` | nessun punto fuori |
| S14.7 | `s14-porta.spec.ts` | Pixel di portiere, linea di porta e pallone uguali al loro colore dove la rete passa dietro; tra i fili si vede il fondo | - |
| S14.8 | `s14-porta.spec.ts` | `#scena` identica dopo 1 s | sì |
| S14.9 | `s14-rete.test.ts` (U) | Sui gol della griglia, per ogni tocco e per la somma, su punti ogni 0,1 m | 0,19 m |
| S14.10 | `s14-rete.test.ts` (U), `s14-porta.spec.ts` | U: spostamento sullo schermo nei quattro formati, sui gol al 50%. E: un gol per modalità e formato, dai vertici tracciati | vedi sotto |
| S14.11 | `s14-rete.test.ts` (U) | Sui gol di prova, a 60 fotogrammi al secondo: distanza del centro del pallone dalla rete spostata, misurata sulla superficie intera, spigoli compresi (`tests/supporto/rete.ts`); a 1,5 s è a terra. Nel test nessuna uscita è ammessa: i gol di prova non comprendono i casi rari di D44. La tolleranza (2 cm, 40 ms, 1 gol su 5.000, su almeno 25.000) si misura fuori dalla CI se cambia `rete.ts` o la situazione A di `fine-tiro.ts` | nella 1.0.7: 3 gol su circa 27.500, fino a 1,6 cm e 27 ms (tester) |
| S14.12 | `s7-fine-tiro.spec.ts` | Scena identica da 1,9 s fino al tiro nuovo; nei rigori il tiro nuovo ha la scena iniziale | ferma da 1,5 s |
| S14.13, S14.14 | `s7-fine-tiro.test.ts` (U) e `.spec.ts` | `tocchi` vuoto; nessuna rete ridisegnata su `#scena`, nemmeno con un pallone fermato all'esterno | sì |
| S14.15 | `s7-fine-tiro.spec.ts` | Movimento ridotto: rete mai ridisegnata, pallone entro la rete a riposo, scena prima del tiro identica a quella normale | sì |
| S12.3, S12.4, S13 | `s13-prato.spec.ts` | Invariati: leggono il terreno, ombre dei pali comprese | verdi |

Misure su 1.192 gol della griglia, rigori e punizioni, e nei quattro formati; Chromium e WebKit danno gli stessi valori sullo schermo.

**S14.10, minimo in px.** Gol al 50% di potenza che arrivano al fondo:

| | 320 × 568 | 360 × 640 | 390 × 844 | 430 × 932 |
|---|---|---|---|---|
| Rigori | 6,7 | 7,5 | 8,1 | 9,0 |
| Punizioni, griglia su 6 seed | 4,5 | 5,1 | 5,5 | 6,1 |

- Su più seed, a 320 × 568, **tutti i 1.051 gol senza tocchi** precedenti arrivano ad almeno 4,9 px.
- **Limite.** 9 gol su 1.077 restano sotto i 4 px, fino a 0,8: sono punizioni deviate da palo o portiere, che arrivano alla rete quasi ferme, a meno di 2,5 m/s. Per arrivare a 4 px la rete dovrebbe staccarsi dal pallone. Il criterio non li comprende (D43).
- La rete comincia a muoversi nel fotogramma del tocco: i 50 ms sono rispettati per costruzione. A 50 ms lo spostamento può essere ancora di 1-5 px: il criterio chiede l'inizio, non il massimo.

**Fluidità [E31]**, cinque giri alternati, mediana, metodo di S12.7:

| | 1.0.1 | Prototipo |
|---|---|---|
| Rigori | 99,6% | 97,2% (minimo 96,7) |
| Punizioni | 94,8% | 97,3% (minimo 96,9) |

| Codice della #62, tester | 1.0.1 | Nuova |
|---|---|---|
| Rigori | 100,0% | 98,8% |
| Punizioni | 96,2% | 98,0% |

Il costo è tutto nei 0,8 s del rigonfiamento.

**Supporti nuovi nella #62.** `tests/supporto/porta.ts`: `osservaPali` conserva i pixel attorno alla porta prima e dopo il disegno dei pali, `profiliPali` e `misuraOmbre` li misurano, `filiDiritti` dà la rete della 1.0.1. `tests/supporto/rete.ts`: spazio tra il pallone e la rete che si muove. File di prova: `s14-porta.spec.ts`, `s14-rete.test.ts`, `s14-pali.test.ts`.

**Tempi in CI.** `s14-porta` ha 27 test per motore: 16 di scena, 8 gol, due palloni che non muovono la rete e un controllo delle misure. `s14-rete` calcola i gol una volta sola; nel prototipo la prova completa dura circa un minuto, quindi nel test si usano un quinto dei gol per le verifiche sui punti della rete e tutti per il resto (17 s in locale). I pesi delle parti WebKit sono stati ricalcolati (§9).

### Pubblico (#58) [E32]
**Isolare il pubblico.** Lo strato del pubblico è l'unica immagine copiata su `#scena` larga quanto la scena che non arriva in fondo. `tests/supporto/pubblico.ts` avvolge `drawImage`, come `osservaTerreno`, prima di aprire la pagina, e offre due aiuti:
- `osservaPubblico`: conserva lo strato e la scena subito dopo la copia, prima di rete e figure. Serve per colori, contrasti e luminosità;
- `senzaPubblico`: salta la copia. La scena che resta contiene tutto il resto, porta e portiere davanti alla tribuna compresi, e si confronta pixel per pixel come prima.

`osservaTerreno` riconosce il terreno perché arriva in fondo alla scena, non più dalla sola larghezza.

| Criterio | Dove | Come | Prototipo |
|---|---|---|---|
| S15.1 | `s15-pubblico.test.ts` (U), `s15-pubblico.spec.ts` | U: in ogni fila la distanza tra due vicini è minore di una figura e la fila copre la scena da un bordo all'altro. E: nessun tratto orizzontale di solo fondo più largo di uno spettatore, sotto la prima fila di teste; si legge anche tra i fili della rete | a vista |
| S15.3 | `s15-pubblico.spec.ts` | Almeno 5 abiti distinti tra i colori letti, tutti entro i limiti di luminanza | 10 abiti |
| S15.4 | `s15-pubblico.spec.ts` | Strato identico con movimento ridotto (tempo 0) in una pagina nuova e dopo la rotazione; "Rigioca" nei rigori, in `s7-serie` | identico |
| S15.5 | `s15-pubblico.test.ts` (U) | `posa` su 60 s, arrotondata ai pixel. E: lo strato cambia in mira, carica e volo | 79% si muove, di 1-2 px, ciclo minimo 2,4 s; mai più del 57% nello stesso verso |
| S15.6 | `s15-pubblico.test.ts` (U) | Stesso tempo, punti ed esiti diversi: `Vista.pubblico` uguale fino all'esito | per costruzione |
| S15.7 | `s15-pubblico.test.ts` (U), `.spec.ts` | U: all'istante 0 tutto a zero; quote e altezze nel tempo. E: un gol per modalità, strato uguale fino all'esito a parità di tacca e diverso entro 0,3 s | primi a 0,05 s; braccia alzate 94% a 0,6 s; salti 3,5-9 px |
| S15.8, S15.9 | `s15-pubblico.spec.ts`, `s7-serie` | `esultanza` solo con "Gol"; attesa di S7.6 invariata; dopo il quinto tiro nessun disegno | 2,01 s |
| S15.10 | `s15-pubblico.test.ts` (U) | Tra due tacche successive nessuno si sposta più di quanto permettono salto e ampiezza, anche a cavallo dell'esito | - |
| S15.11 | `s15-pubblico.spec.ts` | Scena vera: a 1 s di distanza e da 1,95 s dopo l'esito, nessun pixel cambia fuori dalla fascia. Con `senzaPubblico`: immagini identiche dappertutto | 0 pixel |
| S15.12 | `s15-pubblico.spec.ts` | Nessun pixel del prato cambia; pallone, maglia, pali e rete hanno il loro colore davanti al pubblico durante l'esultanza | 0 pixel |
| S15.13 | `s15-pubblico.spec.ts` | Tutti i riquadri di 8 × 8 px dello strato, a passi di 1 px, in mira e nell'esultanza. Per la rete, il suo colore steso con opacità 0,60 su quei pixel, in media sul riquadro | tabella sotto |
| S15.14 | `s15-pubblico.spec.ts` | Il pixel più chiaro dello strato contro il pallone | tabella sotto |
| S15.15 | `s15-pubblico.spec.ts` | Media di ogni riquadro di 40 × 40 px della tribuna, senza il cielo sopra, su 10 s: (massimo − minimo) / massimo. Dove la tribuna è più bassa di 40 px il riquadro è alto quanto lei. Nell'esultanza nessun riquadro cambia di 0,1 di luminanza: è la soglia dei lampeggi WCAG | tabella sotto |
| S15.16 | `s15-pubblico.spec.ts` | Movimento ridotto: immagini identiche e nessun disegno in 5 s di mira; strato identico al gol | sì |
| S15.17, S15.19 | `tests/a-richiesta/fluidita.spec.ts` | Vedi sotto | sì |
| S15.18 | `s15-pubblico.spec.ts` | Disegni contati in scelta, a fine serie, sotto il velo e con la pagina nascosta (`nascondi`); al ritorno lo strato è quello di prima, o quello della tacca seguente | 0 disegni in 5 s di velo; con la pagina nascosta solo il fotogramma già chiesto |

**Misure**, peggiore di 16 scene (quattro formati, un rigore e tre zone), un gol ciascuna:

| | Soglia | Chromium | WebKit |
|---|---|---|---|
| S15.13 pallone, e bordo della barriera (3) | ≥ 4,5 | 5,86 | 5,84 |
| S15.13 maglia | ≥ 3 | 4,05 | 4,04 |
| S15.13 rete | ≥ 2 | 2,18 | 2,17 |
| S15.14 punto più chiaro | ≥ 3 | 4,47 | 4,45 |
| S15.15 variazione in mira, su 10 s | ≤ 10% | 8,9% | 8,8% |
| S15.15 variazione nell'esultanza, luminanza | < 0,1 | 0,012 | 0,012 |

- Su 4 minuti di mira, in Chromium: rete 2,16, maglia 3,99, variazione 8,2%. I margini stretti sono rete e variazione.
- I guanti, azzurri dalla #66, hanno 3,8 (calcolato), con S15.13 verde in tutte le scene. Con "Palo" la luce dorata ha lo stesso colore della maglia, quindi S14.4 vale; i pali bianchi hanno più contrasto che sul prato.

**Fluidità (S15.17) e processore (S15.19).** A `npm run test:fluidita` si aggiungono 5 s di mira prima di "Tira", al posto di 1, e una prova nuova:
- stesse condizioni di S12.7, 10 s di mira senza toccare lo schermo;
- `Performance.getMetrics` del protocollo di Chromium: aumento di `TaskDuration` diviso per la durata. È il tempo occupato del **processo della pagina, filo principale**, dove senza scheda grafica sta anche il disegno del canvas;
- non si somma il tempo di tutti i processi: il rallentamento simulato da solo ne occupa circa l'80%, anche a gioco fermo.

| [E32] | Rigori | Punizioni | Soglia |
|---|---|---|---|
| Fluidità, 1.0.1 → prototipo, mediana di 3 giri | 99,8 → 98,4% | 97,7 → 98,1% | ≥ 95% |
| Solo i 2 s dopo il gol, prototipo | 92,9% | 92,9% | nessuna |
| Processore in mira, rallentato 4 volte | 9,9% | 7,2% | ≤ 25% |
| Lo stesso, senza rallentamento | 7,2% | 7,1% | - |
| Processore in mira, 1.0.1 e 1.0.7 | 0% | 0% | - |

| Codice della #58, tester, mediana | Rigori | Punizioni |
|---|---|---|
| Fluidità, 1.0.1 → nuova | 100 → 98,4% | 97,9 → 98,1% |
| Solo i 2 s dopo il gol, nuova | 93,8% | 93,8% |
| Processore in mira, rallentato 4 volte | 8,8% | 7,6% |

I 5 s di mira alzano la percentuale totale. Con 1 s, come nelle prove della #60 e della #62, i rigori starebbero a circa il 96,6% (calcolato). Il costo sta nell'esultanza insieme al rigonfiamento della rete. Restano manuali scatti e calore sull'iPhone. La soglia del 25% si può confermare.

**Aiuti che valgono per tutta la scena.**
- `senzaPubblico` prima di aprire la pagina in ogni confronto di scena ferma: resta l'uguaglianza esatta di tutta l'immagine, senza tolleranze né zone ritagliate. S15.11 si prova a parte sulla scena vera.
- `disegni.ts` e `osservaPali` non registrano il ridisegno della sola fascia, che riconoscono da un `clip` senza regola su `#scena`.
- In 1 s di mira nessun disegno intero e al massimo 12 della fascia; a fine serie nessuno.
- `s14-porta` controlla anche la rete **davanti al pubblico**: `cercaRete`, in `tests/supporto/porta.ts`, cerca i fili a riposo dove devono passare e confronta ogni pixel con ciò che ha dietro, lo strato del pubblico sopra l'orizzonte e il terreno sotto. In basso, in alto e, nei rigori, davanti agli spettatori deve riconoscerne più del 95%. Nelle punizioni la visuale è più alta della porta e dietro la rete c'è solo il prato: quei punti devono essere zero.
- Il limite dei ridisegni della fascia è `ridisegniMassimi(ms)`, in `tests/supporto/pubblico.ts`: 12 al secondo **più uno**, perché il primo può cadere subito dopo l'inizio del conteggio. Lo usano `s15-pubblico`, `s7-esito`, `s7-fine-tiro` e `s7-serie`.
- Il parapetto si controlla in `s15-pubblico.spec.ts`; S15.1 si misura sopra di esso.

**Tempi in CI.** 377 test per motore, da 354. I pesi sono stati ricalcolati e WebKit ha una parte in più: vedi §9.

### Tuffo, presa e rialzata (#66) [E33]
I tiri di prova sono un campione della griglia di S8, a seed fissi, in entrambe le modalità. `tests/supporto/movimento.ts` dà un tiro come lo mostra `main.ts` (`tiroMostrato`) e le misure (`misuraMovimento`, `misuraUrti`); `istanteEsito` è l'istante della scritta.

| Criterio | Dove | Come |
|---|---|---|
| S16.1-S16.5, S16.15-S16.17, S16.20 | `s16-caduta.test.ts` (U) | Posizioni ogni 1/60 s: tempi, spostamenti, quote, accelerazione, palo, `z = 0`; continuità di posizione e velocità allo stacco |
| S16.6-S16.12, S16.18, S16.21 | `s16-presa.test.ts` (U) | Tocchi costruiti con `creaTiroDaPallone` appena sotto e appena sopra ogni limite; pallone e **capsula** disegnata a ogni istante; `svolgi` uguale a `simulaTiro` |
| S16.8, S16.10 | `s7-fine-tiro.test.ts` (U) e `.spec.ts` | Situazione D in aria, vicino alla porta e sulla traversa |
| S16.5 ombra, S16.7, S16.12, S16.14, S16.17, S16.20, S16.22, S12.3, S12.4 | `s16-tuffo.spec.ts` | Tracciati e pixel: figura, pallone, ombre, scia, scritta, soste sotto il velo e con la pagina nascosta. L'ombra ripassata a 0,60 deve arrivare a 1,58 sui pixel veri |
| S16.9, S16.13 sulla griglia | `tests/a-richiesta/prese.test.ts`, `npm run test:prese` | 46.200 tiri per modalità, circa due minuti. Si rifà se cambiano `LIMITI`, moto, portiere o lancio |
| S16.9 dopo l'esito (D61) | A mano, vedi sotto | 400.000 tiri per modalità, fatti come nel gioco |
| S16.23 | `fluidita.spec.ts` | Gol, presa e respinta per modalità |

**S16.9 dopo l'esito, limiti di D61.** Misure del tester sul codice della 1.0.14, due campioni di 400.000 tiri per modalità: seed interi con `mescola(seed, 0)`, punto a due decimali, pressione di 200-1199 ms, solo pallone visibile, passi di 1/240 s.

| | Ammesso | Misurato |
|---|---|---|
| Oltre 2 cm, gol | 1 su 1.000 | 0,3 rigori; 0,5 punizioni |
| Oltre 2 cm, altri esiti insieme | 1 su 10.000 | al massimo 2 su 100.000 |
| Oltre 0,10 m, ogni esito | 1 su 5.000, mai oltre 0,30 m | 25 e 20 casi, fino a 19,5 cm |
| Oltre 0,30 s, senza gol | 1 su 50.000, mai oltre 0,10 m | 3 casi, fino a 7,5 cm |

- Il campione da 400.000 **non è nel repository**. `test:prese` controlla la sola griglia, con limiti più stretti di D61 (0,10 m e nessun caso senza gol). Chi cambia `movimento-portiere.ts` aggiunge lì anche il campione, con questi limiti.
- `disegni.ts` distingue l'ombra del portiere da quella del pallone dall'opacità. `riconosciFascia` riconosce il ridisegno della sola fascia da un `clip` senza regola su `#scena`: ogni altro ritaglio deve indicarla (`'evenodd'`, `'nonzero'`).

### Portiere e barriera: aspetto (#59) [E34]
| Criterio | Dove | Come |
|---|---|---|
| S17.1 | `s17-figure.test.ts` (U) | Dai contorni: altezza della testa con i capelli, spalle contro fianchi, quota delle mani, in piedi, per il portiere e i quattro giocatori |
| S17.3 | `s17-figure.test.ts` (U), `s17-figure.spec.ts` | U: la fascia in ombra sta dal lato opposto alla luce in ogni pezzo, è meno di metà della maglia e la sua area è continua mentre il corpo ruota. E: pixel ai due lati del busto a 390 × 844, rigori |
| S17.4 | `s17-figure.spec.ts` | Colori letti in mira nei punti di mezzo di ogni pezzo, rigore e tre zone |
| S17.5 | `s17-figure.test.ts` (U), `s7-serie` | U: ogni coppia di giocatori differisce in due aspetti; cima della testa. E: stessa scena dopo la rotazione, e dopo "Rigioca" nei rigori, con i controlli che ci sono già |
| S17.6 | `s5-figura-portiere.test.ts`, `s6-figura-barriera.test.ts` (U) | I test di sporgenza e prato che ci sono, sui nuovi contorni: la sagoma è convessa, quindi bastano i vertici |
| S17.7 | `s17-figure.test.ts` (U) | `tests/supporto/sagome.ts`: quota coperta su una griglia di 5 mm e varchi, nelle pose della tabella del §2 e sui passi di alcuni tiri veri. I valori della 1.0.12 sono numeri scritti nel test, non il vecchio codice |
| S17.8 | `s17-figure.test.ts` (U) | Stessi pezzi, materiali e misure in tutte le pose di S16. Tra due istanti a 0,1 ms nessun contorno e nessuna ombra saltano, allo stacco, a metà posa e quando `mani` passa da null a libere. Il cambio di `bracciaDavanti` riordina i pezzi: si confrontano per nome. Ginocchia: il test di `s16-caduta` |
| S17.9 | `s16-*`, `s5-*` | Soglie invariate. `misuraMovimento` legge testa, busto e pantaloncini per nome |
| S17.10 | `s17-figure.spec.ts`, `s13-prato`, `s15-pubblico` | Maglia in luce, guanti e bordo contro i riquadri peggiori, come oggi: i due file continuano a usare `#FFC53D`. Quota in luce dai contorni. Testa: 64 punti del contorno fuori dal collo, il colore più esterno contro lo sfondo accanto, letto dagli strati di terreno e pubblico; almeno metà a 3:1. Bordo della barriera: continuo attorno a ogni giocatore e tra due vicini |
| S17.11 | `s6-figura-barriera.test.ts`, `s16-tuffo.spec.ts` | Invariati |
| S17.24, S12.2 | `s12-confronto.test.ts` | Invariato |
| S17.25 | `test:fluidita` | Tutte le prove di oggi, con la 1.0.1, più una punizione che finisce "Barriera"; la respinta per prima |
| S17.2, S17.12 | A mano | |

**Da misurare subito sul prototipo**, prima di scrivere i test: S17.7 in ogni posa, S17.6 piegato e a metà posa, S17.10 sulla testa del portiere, S12.7 sulla punizione respinta, S17.3 sui pixel. Le prime due con `sagome.ts`, in pochi secondi e senza browser.

**Test esistenti.** Con il prototipo, in Chromium e in WebKit falliscono gli stessi 60 E2E su 410, tutti perché riconoscono le figure dalle forme o dai colori di prima. Passano i confronti di scena ferma, erba, porta, pubblico, ombre e pallone tenuto. Gli unit test della figura non sono stati adattati né contati; quelli di S16 passano con le mani a 0,49.

| Test | Perché | Come si adatta |
|---|---|---|
| `s7-fine-tiro` (24), `s16-tuffo` (15), `s7-portiere-dopo-esito` (5) | `scartoPortiere` confronta le parti gialle con `figuraPortiere` | Filtro per materiale, maglia e calzettoni; il contorno pieno si riempie con `#FFC53D` prima della fascia in ombra, quindi si riconosce ancora. Stesse tolleranze |
| `s6-punizioni` (5), `s7-serie` (1) | I giocatori ora sono immagini copiate, senza tratti `#F4F6F8` su `#scena`; pelle diversa da `#FFD9B8` | `disegni.ts` conserva i contorni disegnati su ogni canvas nascosto e, a `drawImage` su `#scena`, li sposta dove sono copiati. Lo stesso per il contorno di "Barriera" |
| `s5-figura-portiere` (6), `d15` (2), `s9-scena-disegnata` (2) | Leggono un colore in un punto: ora ci sono capelli, bordi o una fascia in ombra | Il punto si ricava dai contorni del pezzo |
| `disegni.ts`, `parata` e `contornoBarriera` | Riconoscono i bordi da uno spessore esatto | Lo spessore si importa da `disegno-figure.ts` |
| `s5-figura-portiere.test.ts`, `s6-figura-barriera.test.ts` (U) | Tabelle di misure delle forme vecchie | Diventano le misure nuove di design §4; restano sporgenza, prato, continuità, simmetria e zone uguali |
| `canvas-finto.ts` | Manca `document` per le immagini pronte | `creaCanvas` arriva da fuori, come per gli strati: quello finto disegna subito |

**Tempi in CI [S].** Una ventina di test in più per motore: dopo la prima corsa si controllano i pesi (§9).

## 9. Contratto npm e pubblicazione

| Comando | Contenuto |
|---|---|
| `npm run dev` | `vite` |
| `npm test` | `tsc --noEmit && vitest run` |
| `npm run test:e2e` | `playwright test` |
| `npm run build` | `tsc --noEmit && vite build`, output in `dist/` |
| `npm run test:difficolta` | `vitest run --mode difficolta --reporter=verbose`, solo S8.5, a richiesta |
| `npm run test:prese` (#66) | `vitest run --mode prese --reporter=verbose`, S16.9 e S16.13 sulla griglia, a richiesta |
| `npm run test:fluidita` (#60) | `playwright test --config playwright.fluidita.config.ts`: S12.7 con gol, presa e respinta, S15.19, a richiesta |
| `prepare` (S11) | attiva l'hook della versione; lo esegue npm da solo con `npm ci` e `npm install` |

- `base: '/calcio/'` in `vite.config.ts`, minuscolo come il repository. Le risorse si importano dal codice o usano `import.meta.env.BASE_URL`, mai percorsi che iniziano con `/`.
- Con `npm test` Vitest include solo `tests/unit/**/*.test.ts`, Playwright solo `tests/e2e`.

### Numero di versione (S11)
Prove del 2026-12-30 su macOS, git 2.54 e npm 11.21, in repository usa e getta: **[V]** in questa sezione si riferisce a quelle.

**Dove sta.** Solo in `src/comune/versione.ts`, un file di una riga: `export const VERSIONE = '1.0.0'`. `rendering/interfaccia.ts` lo importa e lo scrive in `#versione`, dentro `#scelta`: fuori dalla scelta è quindi già nascosto. L'aspetto è nel design. Il file contiene solo quella riga, così è raro avervi modifiche in sospeso.
- Il campo `version` si toglie da `package.json` e, **a mano**, dai due punti in testa a `package-lock.json` (radice e `packages[""]`): sarebbe un secondo numero, mai aggiornato. **[V]** `npm install` da solo ne lascia uno; tolti entrambi, `npm ci` funziona e `npm install` non li rimette. Un pacchetto `private` non ne ha bisogno.
- Scartati: `package.json`, perché a ogni commit andrebbe riscritto anche il lock e servirebbe passare il valore da Vite; `index.html`, perché il numero sarebbe fuori dai moduli e i test non potrebbero importarlo.

**Hook.** `.githooks/pre-commit`, eseguibile (modo `100755` in git), `sh` e strumenti di base:
```sh
#!/bin/sh
# Aumenta di 1 la patch (x.y.Z) a ogni commit, tranne quelli di soli documenti.
# I percorsi esclusi sono gli stessi di paths-ignore in .github/workflows/deploy.yml.
f=src/comune/versione.ts
git diff --cached --quiet -- . ':(exclude,glob)docs/**' ':(exclude,glob)**/*.md' ':(exclude,glob).claude/**' && exit 0

ferma() { echo "Commit fermato: $1" >&2; exit 1; }
case "$GIT_INDEX_FILE" in
  *next-index-*) ferma "con file di codice usa 'git add' e poi 'git commit', senza elencare i file." ;;
esac
git diff --quiet -- "$f" || ferma "$f ha modifiche non aggiunte: usa 'git add $f' oppure 'git restore $f'."
v=$(sed -n "s/^export const VERSIONE = '\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)'\$/\1/p" "$f")
[ -n "$v" ] || ferma "in $f manca la riga export const VERSIONE = 'x.y.z'."
n=$(echo "$v" | awk -F. '{print $1 "." $2 "." $3 + 1}')
sed -i.bak "s/^export const VERSIONE = '$v'/export const VERSIONE = '$n'/" "$f" && rm -f "$f.bak" && git add "$f" || exit 1
echo "Versione: $v -> $n"
```
A differenza dello script di partenza, se non può aumentare il numero ferma il commit invece di tacere. `sed -i.bak`, con il suffisso attaccato, vale per BSD e GNU: **[V]** su macOS; su Linux lo provano gli unit test in CI.

**Attivazione.** In `package.json`: `"prepare": "[ -e .git ] && git config core.hooksPath .githooks || true"`. npm lo esegue da solo con `npm ci` e `npm install`.
- **[V]** Dopo un clone, `npm ci` attiva l'hook. Fuori da un repository, in una cartella dentro un altro repository e senza `git` installato termina con 0 e non cambia nulla. `-e` e non `-d`, perché in un worktree `.git` è un file.
- Il percorso è relativo: ogni worktree usa il proprio `.githooks`, e su un ramo che non lo contiene l'hook non parte.
- Prima di `npm ci`, o con `--ignore-scripts`, l'hook non è attivo e nulla lo segnala. In CI l'attivazione è innocua: lì non si fanno commit.

**Comportamento [V].** Conta ciò che entra nel commit, confrontato con `HEAD`. I percorsi li valuta git, quindi nomi con spazi e file cancellati non richiedono codice.

| Caso | Effetto |
|---|---|
| Soli documenti, anche con codice modificato ma non aggiunto | invariata |
| File di codice aggiunto, modificato, cancellato o con permessi cambiati | +1 |
| File spostato tra codice e documenti, in entrambi i versi | +1 |
| Commit vuoto; `--amend` del solo messaggio | invariata |
| `--amend` con altro codice | +1 di nuovo: rispetto al commit precedente il salto è 2 |
| `git commit -a`, da una sottocartella, in un worktree | +1 |
| `git commit <file>` con soli documenti | invariata |
| `git commit <file>` con codice | fermato: git usa un indice provvisorio e quello vero resterebbe con il numero vecchio |
| `versione.ts` con modifiche non aggiunte, in un commit di codice | fermato, niente entra di nascosto |
| Commit annullato dopo l'hook (messaggio vuoto) | il numero resta aumentato nei file e il tentativo dopo ne salta uno; con `-a` bisogna ripetere `-a` o aggiungere `versione.ts` |

**Cambio a mano.** Si scrive il numero in `versione.ts` e si fa il commit: l'hook aumenta anche quello, da `1.1.0` scritto si ottiene `1.1.1`. Per avere esattamente `1.1.0` si usa `git commit --no-verify`, che salta l'hook.

**Rami paralleli.** L'hook non parte nei merge su GitHub, nei merge senza conflitti, nei rebase senza conflitti: il numero è quello che arriva dal ramo.
- Due rami che aumentano da soli danno un conflitto su una riga o, se sono arrivati allo **stesso** numero, nessun conflitto e due pubblicazioni con lo stesso numero. Con una card alla volta non succede.
- Regola: se `main` ha ricevuto codice dopo la nascita del ramo, prima di unire la PR si esegue nel ramo `git merge --no-commit main`, poi `git commit`. **[V]** Così l'hook parte e il numero supera quello di `main`. In caso di conflitto si tiene il numero più alto e si fa il commit. Niente rebase, che può lasciare numeri uguali.

**Partenza da 1.0.0 (S11.7).** Nel ramo della card si scrive `1.0.0`, si esegue `npm install`, che attiva l'hook, e solo dopo si fa il primo commit di codice, che contiene già `1.0.1`. **[V]** L'hook funziona anche nel commit che lo introduce. I commit successivi del ramo proseguono da lì, quindi il primo numero pubblicato può essere più alto (D36). Controllo: `git log -p --reverse -- src/comune/versione.ts` mostra `1.0.1` nel primo commit.

**Test.**
- S11.1 (E): `#versione` si controlla in `controllaScelta` di `s1-scelta.spec.ts`, che gira già all'avvio e dopo "Cambia modalità": testo `Versione ` più il numero nel codice, in forma `x.y.z`. A 360 × 640 e 390 × 844: tutto nello schermo, senza scorrimento e senza sovrapporsi a titolo e pulsanti (`boundingBox`).
- S11.2 (E): non visibile durante il tiro e a fine serie, con controlli in test esistenti ma **non** nella serie di rigori a 390 × 844 (vedi "E2E di serie intere"); `#versione` assente nell'invito, in `verificaInvito` di `s9-dispositivo.spec.ts`.
- S11.3 (E): il numero atteso è `VERSIONE`, importata da `src/`, mai un numero scritto nel test. Gli E2E usano la build e valgono anche sul sito pubblicato con `E2E_BASE_URL`. Dopo un rilascio il telefono può mostrare per circa 10 minuti la pagina in cache **[S]**: ricaricare prima di concludere che la versione è sbagliata.
- S11.4-S11.6 (U): `tests/unit/s11-versione.test.ts`, con i casi della tabella, il passaggio 1.0.9 → 1.0.10 e il cambio a mano. Ogni test crea un repository in `mkdtemp` sotto `os.tmpdir()`, lo cancella alla fine e vi imposta `core.hooksPath` al percorso **assoluto** di `.githooks` del progetto: prova l'hook vero, permesso di esecuzione compreso. Il file di prova parte dal vero `versione.ts` con il numero sostituito, così un cambio di formato fa fallire il test.
- Ambiente dei test: si tolgono **tutte** le variabili `GIT_*` ereditate e si impostano `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_EDITOR=true` e autore e committente finti. **[V]** Con `GIT_DIR` ereditata, `git init` nella cartella temporanea agisce sull'altro repository; tolta, no. Un solo aiuto lancia git, sempre con `cwd` nella cartella temporanea e questo ambiente.
- Altri due unit test: ogni percorso di `paths-ignore` in `deploy.yml`, in entrambi gli elenchi, compare nell'hook e viceversa; lo script `prepare`, letto da `package.json` ed eseguito in cartelle temporanee, attiva l'hook in un repository e termina con 0 senza effetti fuori e in una cartella dentro un altro repository.
- S11.7 e la seconda parte di S11.3 sono manuali.

### CI
Il workflow è `.github/workflows/deploy.yml`: dieci job di prova in parallelo, `unit` e nove E2E, poi `deploy`. Prima della #33 un job unico durava circa 13 minuti.

1. Job `unit`: `npm ci`, `npm test`, `npm run build` e, su `main`, caricamento di `dist` per Pages.
2. Nove job `e2e`: Chromium in 2 parti, WebKit in 7. WebKit su Linux disegna senza scheda grafica ed è più lento. Ognuno gira nell'immagine ufficiale di Playwright, che contiene già i browser, ed esegue `npm run test:e2e -- --project=<browser> --shard=<parte>/<parti>`. Nella matrice devono esserci tutte le parti di ogni browser, altrimenti dei test non girano. `fail-fast: false`, così un errore non nasconde gli altri.
3. `timeout-minutes: 8` su tutti i job (#47): il doppio della durata normale del più lento. Prima dell'immagine di Playwright un'installazione lenta lo superava: vedi "Browser già pronti".
4. `deploy` richiede `unit` ed `e2e` insieme: nulla si pubblica se manca un pezzo.
5. `paths-ignore` su `push` e `pull_request` per `docs/**`, `**/*.md` e `.claude/**`: nessun test legge quei file. Se l'elenco cambia, cambia anche in `.githooks/pre-commit`.
6. `concurrency` per ramo, con `cancel-in-progress` solo sulle PR.

**Divisione di WebKit.** Obiettivo: nessun job oltre 5 minuti; il limite accettato è 6.

Playwright divide per **numero** di test, non per durata, e quelli lunghi sono vicini (`s3-tiro-limiti`, `s7-*`): parti uguali durerebbero tempi molto diversi. Prima della #37, con 3 parti uguali, il job più lento era arrivato a 376 s. I pesi stanno in un solo punto, nel passo che lancia i test:
```yaml
env:
  PWTEST_SHARD_WEIGHTS: ${{ matrix.browser == 'webkit' && '87:32:43:86:36:50:76' || '1:1' }}
```
**[CI33]** Sette parti WebKit, in secondi, avvio del contenitore compreso. Prima la PR #70, poi `main` con lo stesso codice:

| unit | Chromium 1/2 | 2/2 | WebKit 1/7 | 2/7 | 3/7 | 4/7 | 5/7 | 6/7 | 7/7 | Più lento, E2E |
|---|---|---|---|---|---|---|---|---|---|---|
| 254 | 168 | 219 | 197 | 221 | 174 | 226 | 164 | 190 | 210 | 226 |
| 144 | 207 | 160 | 180 | 176 | 184 | 200 | 173 | 233 | 214 | 233 |

Il più lento sta entro 254 s: 46 di margine sull'obiettivo di 300. In una delle due corse decideva `unit`: se si ripete, si divide come detto al §8.

- I pesi si sono ricalcolati nella #60, dove i test dell'erba avevano portato un job a 313 s, nella #62, nella #58, con la sesta parte (262 s la più lenta), e nella #66, con la settima.
- La stessa parte varia fino a 68 s tra due corse dello stesso commit (103 s nella #37): la macchina pesa più della divisione, quindi i pesi non si ritoccano per una corsa sola.
- **[V]** Con Playwright 1.66.1 le sette parti contengono tutti i test, 410 per motore dalla #66, senza doppioni. I pesi spostano solo i confini: pesi superati rendono la divisione meno equa ma non fanno saltare test. Se il loro numero non è quello delle parti, Playwright si ferma con un errore.
- `PWTEST_SHARD_WEIGHTS` non è documentata: va ricontrollata quando si aggiorna Playwright. Se sparisse, si torna a parti uguali. Scartato l'elenco dei file per job: un file nuovo dimenticato non girerebbe.
- **Quando ricalcolare i pesi:** se un job supera 4 min 30 s con un avvio normale, circa 30 s. Si prendono dai log le durate dei test nell'ordine dell'elenco (`--list`) e si scelgono i confini che danno somme simili; ogni peso è il numero di test della parte. Se nemmeno così si resta sotto 5 minuti, si aggiunge una parte. I pochi test delle rifiniture e della #17 non lo richiedono da soli.
- I job in più non costano: il repository è pubblico. Restano validi `npm test` e `npm run test:e2e` completi in locale.

**Browser già pronti (dalla #58).** Prima ogni job eseguiva `npx playwright install --with-deps webkit`: di solito 20-40 s, ma spesso si bloccava. Il 2026-12-30 tre job hanno superato gli 8 minuti: uno nella PR #65 (run 52818309597), due su `main` (run 52820929420), dove hanno annullato la pubblicazione della 1.0.7.

Era lento solo lo scaricamento dei pacchetti di sistema, 140 MB, non i browser.

**Rimedio: l'immagine ufficiale di Playwright**, che contiene browser e pacchetti di sistema e non usa quel server. È il modo descritto nella documentazione della 1.66 ("Via Containers"). Nel job `e2e`:
```yaml
container:
  image: mcr.microsoft.com/playwright:v1.66.1-resolute
  options: --user 1001 --ipc=host
```
e non c'è il passo `playwright install`. `unit` e `deploy` non cambiano.
- `resolute` è Ubuntu 26.04, lo stesso sistema delle macchine precedenti: i browser sono gli stessi. **[V]** L'immagine esiste ed è di 1,08 GB compressi, uguale per i due motori.
- `--user 1001` è l'utente dei job, come nella documentazione; `--ipc=host` serve a Chromium per non esaurire la memoria.
- La versione dell'immagine dev'essere quella di `@playwright/test`, altrimenti i browser non si trovano. Aggiornando Playwright si cambiano insieme: un commento nel workflow lo ricorda. Se si dimentica, i test falliscono subito, non passano per sbaglio.
- **[CI32]** Provato: avvio del contenitore in 20-33 s, tutti i test verdi con i caratteri dell'immagine. Il limite di 8 minuti resta.

Scartati: conservare in cache il browser, perché è la parte che dura 2 s e la documentazione lo sconsiglia: i pacchetti di sistema non si possono conservare così; un limite sul passo con nuovo tentativo, perché il server resta lento per molti minuti e il secondo tentativo userebbe lo stesso. Se l'immagine desse problemi, il ripiego è il limite di 3 minuti sul passo con un nuovo tentativo.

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

**Esempio, "tre tiri di seguito" di `s7-esito` (#47).** Un test da sei tiri arrivava a 36,9 s, oltre un terzo del suo limite di 90. Ora sono quattro test da tre tiri, limite 60 s, al massimo 17,6 s in CI su WebKit. Il conteggio di ascoltatori ed elementi dopo "Rigioca" è in `s7-serie`.

### E2E di serie intere
Una serie sono cinque tiri che non si possono dividere (regola 3). A 60 fotogrammi al secondo su WebKit ha superato i 30 s in CI. Regole:
1. Un fotogramma ogni 50 ms, con `fotogrammiRadi` di `tests/supporto/serie.ts`, e `test.setTimeout(60_000)`. L'esito non cambia (S4.8). `finoAllUltimoEsito` e `finoAllaFine` fanno già entrambe le cose.
2. Una serie intera per test. In CI non deve superare 30 s, metà del limite; oltre, si tolgono controlli dal test, non si alza il limite. Dalla #17 la più lenta su WebKit è quella di **rigori a 390 × 844**: 26,9-30,5 s in tre corse, contro i 24,0-25,7 di quella di punizioni. Non c'è più margine: i 30,5 s si accettano perché il test si ferma solo a 60, ma a questa serie non si aggiungono altri controlli, e se torna sopra i 30 s se ne tolgono.
3. Si gioca una serie intera solo se serve la fine, il punteggio finale o il passaggio a un'altra serie. Per il resto bastano uno o due tiri.
4. Una serie intera non si ripete per ogni formato e ogni modalità: per le punizioni ne basta una completa, a 360 × 640. Le altre combinazioni si coprono con la scelta e un tiro.
5. I tempi a 60 fotogrammi al secondo (attesa di 2 s, movimento finale) si provano su un tiro solo, in `s7-esito` e `s7-fine-tiro`, senza `fotogrammiRadi`.

## 10. Verifica delle soglie

**[V]** Le soglie provate sono rispettate. "P27" è spiegato in testa al documento e vale con le regole della #35. I valori del portiere e di S8 in questa prima tabella sono quelli **precedenti al tuffo a tempo**: gli attuali sono in "Tuffo a tempo: prima e dopo". "Codice" indica una misura su `src/`, con i parametri delle sezioni 4 e 5; "prototipo" una prova usa e getta con le stesse formule, non ripetuta sul codice. Il prototipo azzerava l'effetto nel rotolamento ed estraeva i valori casuali in un altro ordine: le sue percentuali possono spostarsi di qualche punto. I coefficienti sono valori plausibili, non misure reali.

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
| S8.5 | ≤ 85% | sinistra 71,9%, centro 57,8%, destra 74,2% | codice della #47, metodo della spec (§8) |

S8.3 si misura sui seed 1000-1999, come la seconda misura di S8.1.

### Tuffo a tempo: prima e dopo [P30]
**Confermato sul codice dalla #53**: S8.1-S8.5 danno gli stessi numeri del prototipo. La tabella sopra e le percentuali in "Altre misure" valgono per il portiere precedente, dove non è scritto altro. "Prima" è rimisurato sul codice della #51 con gli stessi programmi e dà gli stessi numeri. Griglia di S8; tempi e mira su 300 seed.

| Criterio | Soglia | Prima | Dopo |
|---|---|---|---|
| S5.2 | si muove entro 0,3 s, mai prima | 0,02-0,06 s | 0,02-0,06 s |
| S5.3 | ≥ 10% per zona | 12,3% | 12,3%, stesse estrazioni |
| S5.4 | ≤ 6 m/s | 6 | 6 |
| S5.9 | fuori ≥ 40%, gol ≤ 5% | 100%, 0% | 100%, 0% |
| S5.10, di lato | ≤ 0,15 m | nessuna preparazione | 0 m |
| S5.10, durata con volo ≥ 0,8 s | ≥ 0,15 s | 0 | 0,15 s il minimo |
| S5.11, attesa media del tiro peggiore | ≤ 0,10 s | 0,92 rigori; 3,22 punizioni | 0,055; 0,050 |
| S5.11, attesa massima | ≤ 0,20 s | 0,97; 3,34 | 0,13; 0,13 |
| S5.12, almeno 0,05 s prima | ≥ 10% in ogni tiro | sempre | 50% rigori; 34% punizioni |
| S5.12, almeno 0,05 s dopo | ≥ 10% in ogni tiro | 0% | 14% rigori; 15% punizioni |
| S5.13, media dei tiri centrali | > 0,19 m | 0,16; 0,17 | 0,22; 0,23 |
| S5.13, media dei tiri angolati | ≥ 0,25 m | 0,16; 0,17 | 0,28; 0,29 |
| S5.13, massimo | ≤ 0,8 m | 0,57 | 0,58 |
| S5.14 | 10-40% | 4,2 rigori; 3,9-4,5 punizioni | 19,8; 22,0-24,1 |
| S6.4, S6.5, S6.7 | come S5 | rispettati | rispettati |
| S7.3, durata | ≤ 6 s | 5 s | 5 s |
| S7.3, pallone sospeso | ≤ 0,1 s | 0,063 s | 0,063 s |
| S4.7 | energia mai in aumento | 0 casi | 0 casi su 46.200 tiri |
| S8.1 | 65-85% | 69,6% | 72,9% |
| S8.2 sinistra, centro, destra | 40-70% | 54,8; 55,9; 56,1% | 55,6; 55,0; 55,3% |
| S8.3 | ≤ 40% | 33,2% | 33,9% |
| S8.4 | ≤ 85% | 68,4% | 72,2% |
| S8.5 sinistra, centro, destra | ≤ 85% | 71,9; 57,8; 74,2% | 55,0; 55,4; 53,9% |

- Su altri 4000 seed: S8.1 73,8%, S8.3 34,3%, S8.2 56,0; 55,2; 55,3%.
- **Difficoltà media.** Su tutta la griglia i gol passano dal 30,8 al 35,8% nei rigori e dall'11-14 al 14-17% nelle punizioni: il tiro migliore cambia poco, i tiri qualsiasi segnano un po' di più. È l'effetto voluto da S5.14.
- **Tiro facile da sinistra**, (−0,095; −0,134; 43%): dal 71,9 al 42,0%. Con il metodo di S8.5 le punizioni fuori griglia non superano più il 70%, il caso di D24 (D27).
- **Ricerca fitta** attorno alle migliori, sul codice (#53): sinistra 55,0%, centro 55,8%, destra 56,0%; rigori 73,3%. La punizione migliore resta più difficile del rigore migliore, come vuole D12.
- **Punti che segnano sempre (D31).** Nelle punizioni, sfiorando l'ultimo giocatore della barriera, il pallone cambia direzione e inganna il portiere, che prevede l'arrivo senza ostacoli. Caso noto: da (9; 22), punto (−0,2177; −0,0678) al 90,92% di potenza. Questi punti sono larghi 0,001-0,005 raggi, al massimo mezzo pixel, ed esistevano già prima della #53: né la griglia né le 1000 combinazioni di S8.5 li trovano. Con un errore realistico del dito e del tempo segnano il 23-27%. Accettati; si riesamina se l'utente trova un tiro che segna quasi sempre o se una modifica li rende più larghi di 0,005 raggi
- **S5.12 è al limite come S5.3.** Dipende dal blocco di seed: nel 2-3% dei blocchi da 300 qualche tiro scende sotto il 10% di tuffi in ritardo, con un minimo del 6,7%. Il 14-15% della tabella vale per i seed 0-299 del test. Non abbassare `PROBABILITA_TARDI`.
- **Punizioni da altre partenze**: S5.12 è rispettato su tutti i 13.860 tiri dal 60% di potenza in su, da 36 partenze tra 18 e 25 m. È il caso più stretto, perché il portiere ha più strada: `VOLO_PREPARAZIONE` non può partire da 0,60 s.
- **Tiri forti.** La preparazione non si interrompe con un salto: il tuffo parte dalla piega raggiunta. Nei rigori con la zona indovinata dura in media 0,09 s al 100% e 0,30 s al 50%; è sotto un fotogramma nel 15% dei casi al 100%, mai al 50%. Le mani si spostano al massimo di 0,30 m per fotogramma, prima 0,32.
- **Sensibilità.** Tuffi in ritardo dal 15 al 25%: S8.2 e S8.5 salgono fino a 6 punti, i rigori quasi non cambiano. Errore centrale e verticale da 0,16 a 0,20 m: S8.3 arriva a 39,1%.

### Tiri molto fuori: prima e dopo S5.15
Misurato il 2026-12-30 su una copia del ramo `card/53`, cambiando solo la riga di `mira` (§5); poi nel codice con la stessa card. Nessuna difficoltà da ritarare.

| Criterio | Prima | Dopo |
|---|---|---|
| S5.15, tuffi dal lato opposto, 300 seed | 39.443, in 356 tiri della griglia su 2.310 (punizioni); 0 nei rigori | 0 |
| S5.9 | fuori 100%, gol 0% | uguale |
| S5.11 media e massima | 0,055 e 0,129 s | uguali |
| S5.12 in anticipo, tiro peggiore | 50% rigori; 42% punizioni | 50%; 31% |
| S5.12 in ritardo, tiro peggiore | 14%; 17% | uguali |
| S5.13 | §10, "Tuffo a tempo" | uguale: riguarda solo tiri in porta |
| S5.14 rigori; sinistra, centro, destra | 19,8; 22,5; 24,1; 22,0% | uguali |
| S8.1, S8.3, S8.4 | 72,9; 33,9; 72,2% | uguali |
| S8.2 sinistra, centro, destra | 55,6; 55,0; 55,3% | uguali |
| S8.5 sinistra, centro, destra | 55,0; 55,4; 53,9% | uguali |

Esiti sulla griglia, 100 seed per tiro:

| | Gol | Parata | Fuori | Palo | Barriera |
|---|---|---|---|---|---|
| Rigori, prima | 27.049 | 28.800 | 19.250 | 1.901 | - |
| Rigori, dopo | 27.049 | 29.115 | 18.935 | 1.901 | - |
| Punizioni, prima | 36.431 | 40.918 | 120.599 | 6.237 | 26.815 |
| Punizioni, dopo | 36.428 | 41.045 | 120.473 | 6.240 | 26.814 |

- Qualche "Fuori" diventa "Parata": 315 in più nei rigori (1,6% dei fuori) e circa 126 nelle punizioni. Sono palloni che passano a 3,9-4,3 m dal centro, appena oltre il palo, dove ora arrivano le mani. Il tiro che cambia di più passa da 246 a 217 "Fuori" su 300.
- I 3 gol in meno nelle punizioni sono palloni che entravano dopo un tocco.

### Altre misure

**S5.3 è un criterio al limite.** Sui tiri lenti la lettura arriva a 0,55 e ogni zona non letta esce in media il 15% delle volte. Su 300 seed il minimo oscilla: 12,3% sui seed 0-299 del test, 10,3% nella misura indipendente su molti blocchi riportata in `docs/state.md`. Su 1000 blocchi disgiunti **[P27]** la mediana è 13,0%, il minimo 9,0% e 10 blocchi stanno sotto il 10%. Il test a seed fisso è quindi valido, ma non c'è margine: `L` non va alzata, e cambiare i seed o l'ordine delle estrazioni può farlo fallire. Le regole nuove danno gli stessi numeri.

**Sopra il 60% di potenza [P27].** L'uscita di lato funziona allo stesso modo fino al 100%. Il ritocco al portiere (§5) serve a questo: con il portiere del prototipo, S8.4 darebbe 99,1%. I tiri dell'80, 90 e 100% che arrivano a 3,45 m dal centro segnerebbero il 77, 94 e 100% delle volte. Lasciando invariato il portiere, l'uscita di lato andrebbe limitata a circa il 75% di potenza. Con il ritocco, la media dei gol sulle combinazioni con `|u| ≤ 0,4` resta 36,98%, identica a prima. Su 20.000 tiri a caso i gol passano dal 39,6 al 37,2%, i pali dall'1,4 al 2,6% e i fuori di lato da 0 all'1,2%.

**Punizioni e S6.9 [P27].** La formula del §4 senza aggiunta basta: da ogni partenza oltre 160 combinazioni escono da ciascun lato, e S4.10 vale. Le card #12-#14 non cambiano progetto. Provata con i 18,5° dei rigori, S8.2 resta uguale ma i tiri larghi finiscono fino a 13,4 m oltre il palo invece di 8,5.

**S8.2 prima del tuffo a tempo**, con il portiere della #35 e `L = 0,40`; i valori attuali sono sopra. S8.2 e "altri seed" (4000 seed diversi da quelli del test, stessa combinazione) sono misurati sul codice, PR #45; le colonne con altri valori di `L` sono P29.

| Zona | Migliore `(u; v; potenza)` | S8.2 | Altri seed | `L = 0,20` | `L = 0,30` | `L = 0,50` |
|---|---|---|---|---|---|---|
| sinistra | (−0,2; 0,6; 100%) | 54,8% | 56,1% | 65,6% | 60,3% | 49,9% |
| centro | (−0,2; 0,6; 100%) | 55,9% | 58,4% | 66,5% | 61,8% | 51,3% |
| destra | (0,2; 0,6; 100%) | 56,1% | 55,8% | 66,7% | 61,8% | 51,9% |

- **Fuori griglia, prima della #53**, dai lati si segnava di più: 4 e 6 combinazioni su 1000 oltre il 70%, nessuna dal centro, e con una ricerca fitta 76,3% da sinistra, 59,3% dal centro e 75,7% da destra (card #14). Era il limite accettato in D24. La causa era il confine a 1,0 m misurato dal centro della porta e non dal portiere: corretta nella #53 (§5), quindi vale D27.
- `L` è un comando prevedibile: con quel portiere 0,1 in più toglieva circa 5 punti, e tra 0,20 e 0,50 S8.2 restava nella soglia. Con il tuffo a tempo va rimisurato.
- Dai lati la combinazione migliore passava **di fianco** alla barriera, verso la metà del portiere: a regolare la difficoltà lì è il portiere, non la barriera. Dal centro passa di fianco o sotto, secondo il palo coperto.
- Con barriera e portiere, sulla griglia dalle tre partenze con seed 0-9 (23.100 tiri): durata massima 5 s, pallone sospeso al massimo 0,063 s, mai più di un passo immobile, energia mai in aumento. Gol dopo un tocco della barriera: 7 dal centro, nessuno dai lati; il test di S7.1 parte quindi dal centro o da un pallone preparato.
- I rigori non cambiano: 0 differenze su 27.700 tiri rispetto al ramo `card/12`.

**Pallone bloccato sulla traversa: risolto nella #34.** Prima, su un comando noto (seed 64, in `s7-traversa.test.ts`), il pallone restava immobile sulla traversa da 1,48 s a 5 s, poi "Palo". La velocità restava 1,85 m/s, ma la **posizione** non cambiava: `urtaPorta` riportava il pallone al punto del tocco, all'inizio del passo, e il passo si ripeteva identico. Con le regole "Appoggio" e "Incrocio" del §4 il caso noto scivolava giù e finiva "Palo" a 4,15 s; dalla #53, con lo stesso seed, tocca il portiere.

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

Non provati, perché spettano all'utente: punizioni complete e tuffo a tempo su un telefono reale, prestazioni su telefono, Chrome su Android. La suite E2E intera sul sito pubblicato è superata (§8).

### Regolare la difficoltà
Lo sviluppatore verifica S8 appena portiere o barriera cambiano, S8.5 compreso (§8). Ordine di intervento:
1. probabilità di lettura `L`, separata per rigori e punizioni;
2. nelle punizioni, probabilità di un tuffo in ritardo (`PROBABILITA_TARDI`), entro S5.12;
3. errore di mira del portiere, entro S5.13 e S5.14;
4. ritardo, entro S5.2 e S8.4.

Non toccare le velocità di S3.5 né aggiungere errore al tiro. Margini stretti con il tuffo a tempo: S5.3 (nessuno in pratica), S5.12 in ritardo (4 punti sui seed del test, nessuno in pratica), S5.13 (0,03 m), S8.3 (6 punti), S5.8 (0,12 m), S5.6 (0,24 m). Alzare `L` abbassa S5.3 e S8.1.

Ritardo e accelerazione del portiere proteggono S8.4: con ritardo 0,02-0,08 s la migliore fuori griglia saliva al 78%, e con accelerazione 60 m/s² all'85,5% (misure con il portiere della #35, quando S8.4 era al 68,4%; ora è al 72,2%, quindi il margine è minore). Non rallentarlo senza rimisurare S8.4.

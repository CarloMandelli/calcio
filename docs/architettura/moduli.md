# Architettura, §2 e §7, moduli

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
                             figura-umana.ts, aspetto-figure.ts, disegno-figure.ts, scia.ts, nastro-scia.ts
  piattaforma/               dispositivo.ts
tests/
  unit/                      *.test.ts
  unit/difficolta/           rigori, rigori-fuori-griglia, punizioni-sinistra, punizioni-centro, punizioni-destra;
                             prove del metodo e dei limiti sui contatti
  e2e/                       *.spec.ts
  a-richiesta/               punizioni-fuori-griglia.test.ts: S8.5, fuori da npm test (dalla #53, §8);
                             prese.test.ts: S16.9 e S16.13 (dalla #66, §8);
                             tocco.test.ts: S17.7 (dalla #59, §8);
                             fluidita.spec.ts: S12.7, S15.17, S15.19, S16.23, S17.25
  supporto/                  griglia, misura della difficoltà, stato pronto, canvas finto, sagome e figure, gesti e
                             serie Playwright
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

## 7. Input, rendering e piattaforma

- Pointer Events, solo puntatore primario. `touch-action: none` e `user-select: none` sui comandi, `contextmenu` annullato.
- "Rilascio fuori" si decide confrontando le coordinate di `pointerup` con il rettangolo del pulsante: con il tocco il puntatore resta catturato e `pointerleave` non è affidabile.
- La potenza si calcola dai tempi di pressione e rilascio con `performance.now()`, non dall'ultimo fotogramma disegnato.
- Canvas per campo, porta, pallone in volo e avversari, con `devicePixelRatio` limitato a 2 **[S]**. DOM per pallone da colpire, pulsanti, potenza, punteggio, esito e inviti.
- Prato e linee si disegnano una volta su un canvas nascosto e si copiano a ogni fotogramma (§2, "Erba").
- `proiezione.ts` è l'unico punto che converte metri in pixel. Valori visivi e inquadratura sono in `docs/design/`, a partire da `scena.md`.
- Smartphone: `matchMedia('(pointer: coarse)')` e `min(screen.width, screen.height) ≤ 500`. Orientamento: `matchMedia('(orientation: portrait)')`.
- Solo caratteri di sistema e risorse locali (D14).

### Stato leggibile dai test
`<main id="gioco">` espone attributi di sola lettura, sempre presenti anche in produzione, anche se nella scelta quasi tutti vuoti (§2): `data-fase`, `data-modalita`, `data-seed`, `data-tiro`, `data-gol`, `data-esito`, `data-uscita` (vuoto se non è `Fuori`), `data-potenza` (0-100), `data-u`, `data-v`. Non esistono comandi nascosti per i test.

# Architettura, §2, schermate e rifiniture

### Modalità e punizioni a schermo (#16, #47)

**Stato.** In `scelta` non esistono tiro né scenario: `StatoGioco` è l'unione `StatoScelta | StatoPartita` e il compilatore indica chi usa lo scenario senza controllare. `statoIniziale(seed)` dà `scelta` con indice 0, quindi il primo tiro usa `mescola(seed, 0)`. Gli unit test che partono da un tiro pronto usano `primoTiro` di `tests/supporto/stato.ts`. In `scelta` gli attributi `data-*` del §7 sono vuoti tranne `data-fase` e `data-seed`.

**Schermate.** `#scelta` e `#fine` sono sezioni dentro `#gioco`: velo, `inert` e `osservaScambio` le coprono senza altro codice. La schermata di tiro si crea una volta sola e fuori dal tiro è nascosta con `visibility: hidden`, non con `display: none`: conserva le misure e il primo disegno trova il canvas già largo. Ogni schermata ha il proprio `h1`; `#gioco > h1` è quello nascosto del tiro.

**Focus.** `schermataAperta()` in `main.ts` è l'unico punto che ricava la `Schermata` dalla fase; `portaFocusAlTitolo(schermata, aperta)` la riceve e usa `titoli: Record<Schermata, HTMLElement>`. Con il velo aperto vince il titolo del velo. `prosegui` sposta il focus dopo `aggiorna()`, perché un titolo ancora nascosto non può riceverlo. All'avvio non si sposta.

**Pulsanti.** "Punizioni", "Rigori", "Rigioca" e "Cambia modalità" passano da `collegaPulsante` (`input/pulsanti.ts`), con `!inVerticale() || ignora(<propria schermata>)`. Se il tocco è ignorato si annulla anche `mousedown`, come per "Tira".

**Barriera.** `rendering/figura-barriera.ts` è una funzione pura: dai piedi in `Istantanea.barriera` dà i pezzi di ogni giocatore, in metri. La direzione di lato va dal primo all'ultimo giocatore, quindi non servono zona, palo o normale. Con esito "Barriera" il contorno `#FFC53D` nasce dagli stessi pezzi ed è un elemento solo, alla `z` del giocatore più lontano e inserito prima dei giocatori: resta dietro a tutti.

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

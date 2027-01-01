# Architettura, §2, pubblico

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
type Strati = { terreno: Strato; rete: Strato; tribuna: Strato; pubblico: Pubblico; giocatori: Giocatori }   // giocatori dalla #59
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

**Portiere e barriera (#59).** Le figure in mira sono ferme e la #59 non ha cambiato questo ciclo. Il movimento sul posto è della #69, che userà lo stesso ciclo, da progettare allora (vedi anche "Per la #69" in "Portiere e barriera: aspetto"):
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

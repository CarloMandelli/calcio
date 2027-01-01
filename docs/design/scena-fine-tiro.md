# Design, §4, fine del tiro

### Fine del tiro [P]
Quando la simulazione finisce, esito e riquadro compaiono subito. Dopo una presa compaiono già 0,35 s dopo il tocco, quando il pallone è bloccato. Il pallone completa il movimento **solo nel disegno**, mentre il riquadro è già visibile.

**Presa.** Dal tocco il pallone è del portiere: lo segue come in "Caduta, presa e rialzata" fino al nuovo tiro, e le situazioni qui sotto non si applicano.

In tutti gli altri casi decide la situazione finale, non l'esito:

| Situazione finale | Esiti possibili | Il pallone |
|---|---|---|
| A. Gol | Gol | arriva alla rete, la gonfia, torna indietro con lei e cade a terra |
| B. Oltre la linea (`z ≤ −0,11`), senza gol | Fuori, Palo, Parata, Barriera | prosegue oltre la porta |
| C. Torna in campo (`z > 2` e velocità z positiva) | Palo, Parata, Barriera | prosegue verso chi calcia e cade a terra; se a 1,5 s è ancora in aria, sparisce |
| D. Tutti gli altri casi | tutti tranne Gol | non prosegue: non deve sembrare che entri dopo l'esito. Se è in aria (`y > 0,11`) cade in verticale, anche vicino alla porta |

Movimento in A, B e C, con posizione e velocità dell'ultima istantanea e `t` in secondi dalla fine, fino a 1,5:

```
x, z = iniziale + velocità · (t − t² / 3)                rallenta e si ferma a 1,5 s
y    = iniziale + velocità.y · t − 9,81 · t² / 2         mai sotto 0,11; a terra non rimbalza
```

- **A.** Il pallone tocca la rete morbida dove si trova davvero, non più una scatola diritta, e resta sempre dal lato interno. Affonda con la rete mentre si gonfia, torna con lei e resta appoggiato: tra i due non si vede distacco né scatto. Al fondo si ferma anche x, a un fianco z continua, al tetto la velocità verticale diventa 0 e il pallone ricade. A 1,5 s è a terra dentro la porta e la rete è a riposo. Se il pallone non raggiunge la rete, questa resta ferma. Con il movimento ridotto il pallone si ferma alla rete a riposo.
- **B.** Un tiro fuori non deve sembrare un gol: il pallone non si disegna quando il suo centro, sullo schermo, cade nel rettangolo della porta, bordi esterni di pali e traversa compresi. Per l'ombra vale la stessa regola con il centro dell'ombra. Il pallone sparisce anche oltre la tribuna (`z < −12`) o se a 1,5 s è ancora in aria.
- **B, rete esterna.** Un pallone uscito di lato (`|x| ≥ 3,66` alla fine della simulazione) non attraversa il fianco della rete. Se, avvicinandosi alla porta, arriva a `|x| = 3,83` con `z ≥ −1,5` e `y ≤ 2,50`, x e z si fermano lì e il pallone cade a terra all'esterno; se è già più vicino e si sta avvicinando, si fermano subito. La rete **non** si muove: gonfiarsi è il segnale del gol. Poiché la rete rientra, tra lei e il pallone può restare uno spazio di 0,10 m al massimo, circa 4 px: si accetta, perché aiuta a leggere che il pallone è fuori. Serve soprattutto alle punizioni di lato: nei rigori un "Fuori" laterale si allontana sempre dal palo. Da una partenza laterale il fianco della rete dal lato di chi calcia sporge oltre il palo, fino a circa 0,65 m: lì il pallone fermato si vede, davanti alla rete e fuori dal profilo della porta. Dal lato opposto può finire dietro il profilo della porta e sparire, come vuole la regola B.
- **B, appena sopra la rete esterna.** Un pallone che arriva a `|x| = 3,83` sopra 2,50 m, ma che proseguendo scenderebbe a 2,50 m con `z ≥ −1,5`, ricadrebbe dentro la rete. Si ferma anch'esso a `|x| = 3,83`: x e z restano lì e il pallone cade a terra all'esterno, e la rete resta ferma. È raro (6 tiri su 90.000 nella #47). Chi scende a quella quota oltre il fondo, o non vi scende entro 1,5 s, prosegue.
- **C.** Se a 1,5 s il pallone è ancora in aria, sparisce insieme all'ombra; se è a terra, resta visibile dov'è (D16). In ogni momento, pallone e ombra non si disegnano a meno di 1 m di profondità dalla visuale.
- **D, pallone in aria.** Succede soprattutto accanto alla barriera: un pallone che la tocca e resta sotto 0,3 m/s chiude il tiro a mezz'aria. Con x e z fermi, `y = iniziale + min(0; velocità.y) · t − 9,81 · t² / 2`, mai sotto 0,11 e senza rimbalzo. Dalla #66 vale anche vicino alla porta (`z ≤ 2`): il pallone trattenuto dal portiere è una presa e ha il suo movimento. Se è fermo sulla traversa scende davanti alla porta: prima si porta a `z = 0,17` con un movimento continuo, poi cade, senza attraversarla. È rarissimo: 3 tiri su 780.000 a caso.
- **Barriera.** Un rimbalzo sulla barriera chiude il tiro spesso a metà del salto: ferma lì, resterebbe sospesa per tutta l'attesa. Nel solo disegno i giocatori completano quindi il salto con la stessa legge della simulazione e restano a terra. Finiscono al massimo 0,94 s dopo la partenza del tiro. Il bordo che segnala l'esito li segue. Il pallone ormai non li tocca più.
- **Portiere.** Dallo stacco, che di solito precede l'esito, segue "Caduta, presa e rialzata". La comparsa del riquadro non interrompe né accelera nulla. In piedi e fermo entro 1,9 s dall'esito:

  | Situazione | Che cosa si vede |
  |---|---|
  | Tuffo di lato, con ogni esito | Cade, si appoggia e si rialza dov'è; con il pallone dopo una presa. Un gol con il tuffo a metà diventa subito caduta: si capisce che è arrivato tardi |
  | Rimasto al centro | Non cade: torna in piedi con le braccia abbassate, porta il pallone al petto o lo raccoglie da terra |
  | Tuffo non iniziato (solo "Barriera") | Si raddrizza dalla piega in 0,40 s e resta in piedi. Non si tuffa, perché il pallone non arriva più |
  | "Parata" | In più ha il bordo bianco, dalla comparsa del riquadro al nuovo tiro: segue la figura mentre cade e si rialza |
- La scia segue il pallone finché è disegnato e si spegne da sola.
- **Pubblico.** Al gol esulta dalla comparsa dell'esito fino al nuovo tiro o alla fine serie; con gli altri esiti continua a ondeggiare come prima, senza reagire (D46). Al nuovo tiro torna a ondeggiare dentro la dissolvenza di 200 ms.
- Dopo 1,9 s resta fermo tutto tranne il pubblico. Con il movimento ridotto è fermo anche quello.
- Nessun tocco interrompe il movimento. Il nuovo tiro o la fine serie arrivano dopo l'attesa di S7.6, quando si muove ormai solo il pubblico; se arrivassero prima, il movimento si interrompe senza lasciare residui.

### Uscita di lato nei rigori
L'inquadratura non cambia: sulla linea di porta la scena mostra 4,71 m per lato e il pallone passa al massimo a 4,46 m dal centro (S5.8). Un colpo al bordo valido a metà altezza passa a 4,13-4,34 m. Valori calcolati, in px, quando il pallone supera la linea:

| Schermo | Spazio tra palo e pallone | Dal pallone al bordo dello schermo, a 4,34 m | Lo stesso, a 4,46 m |
|---|---|---|---|
| 320 × 568 | 7-14 | 9 | 5 |
| 360 × 640 | 8-16 | 11 | 6 |
| 390 × 844 | 9-17 | 12 | 7 |

- **Prima della linea** il pallone è più vicino del palo e si disegna davanti; l'ombra a terra ne mostra la distanza. Può incrociare il palo sullo schermo circa 2,5 m prima della linea: non c'è rimbalzo e i pali non diventano dorati, quindi non sembra un "Palo".
- **Dopo la linea** vale la situazione B: il pallone si disegna dietro al palo e continua ad allontanarsene, poi esce dal lato dello schermo in circa 0,1-0,5 s. Il triangolo non compare, perché c'è già l'esito.
- **Rete.** Vista da dietro il dischetto, sta tutta dentro il profilo dei pali. Il pallone passa all'esterno e non vi si sovrappone mai: non può sembrare un gol sulla rete esterna.
- Il riquadro dell'esito sta sotto la linea di porta e non copre il passaggio. La frase dice il lato (sezione 7).

Nelle punizioni un tiro molto largo può uscire dall'inquadratura prima della linea: ne indicano il lato il triangolo e poi la frase.

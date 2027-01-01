# Design, §5 e §6, punto di impatto, "Tira" e potenza

## 5. Punto di impatto [P]

### Aspetto
- Pallone `#F4F6F8` con pannelli `#C9D2DB`: chiari, perché il segno si veda ovunque.
- Cerchio tratteggiato da 2 px, `#566B80`, all'80% del raggio: è il limite valido.
- **Segno**: disco Ø 20 `#D6002A` con anello bianco da 3 px e bordo esterno `#14202E` da 1 px.
- **Mirino**: due linee, orizzontale e verticale, che passano per il segno e attraversano tutto il pallone. Spesse 2 px, `#D6002A`, con 1 px bianco per lato.

### Gesto
- L'area di tocco è il quadrato che contiene il pallone. Con `R` raggio del pallone: `u = (x − centroX) / R`, `v = (centroY − y) / R`, poi `puntoValido`.
- Il segno si sposta subito al tocco e segue il dito, anche se esce dal pallone: in quel caso resta sul bordo valido.
- Dentro la zona valida il segno sta sotto il dito, senza scostamento (S2.1).
- Al rilascio il punto resta dov'è. Si può correggere quante volte si vuole.
- A ogni nuovo tiro torna al centro. Dopo un tiro annullato resta dov'era.

### Vedere il segno sotto il dito
Due aiuti insieme:
1. le linee del mirino sporgono oltre il polpastrello;
2. mentre il dito tocca, compare una **copia del pallone** Ø 72 con segno e cerchio, nella scena, 8 px sopra il pannello e centrata sul pallone da colpire. Sfondo `#0E1B2A` con bordo bianco da 2 px. Sparisce al rilascio e non riceve tocchi.

### Capire l'effetto del punto
La riga sopra il pallone (14, `#FFFFFF`) descrive la tendenza del tiro, in tempo reale: "Va a sinistra, alto". È un'informazione, non un comando; non promette il punto di arrivo, che dipende anche dalla potenza. Nella scena non si disegnano traiettorie o bersagli.

La riga resta uguale anche ora che si può sbagliare di lato: "Va a sinistra" è vero sia per un gol sia per un tiro fuori. Non distingue tra poco e molto laterale e non avvisa del rischio, perché rivelerebbe la soglia da trovare giocando. Per lo stesso motivo il cerchio tratteggiato indica solo dove si può colpire, non dove si segna. Si impara dal confronto tra il segno, che resta visibile, e la frase dell'esito.

| Punto scelto | Prima parte |
|---|---|
| `u > 0,1` | "Va a sinistra" |
| `−0,1 ≤ u ≤ 0,1` | "Va al centro" |
| `u < −0,1` | "Va a destra" |

| Punto scelto | Seconda parte |
|---|---|
| `v > 0,2` | "raso" |
| `−0,2 ≤ v ≤ 0,2` | "basso" |
| `−0,5 ≤ v < −0,2` | "medio" |
| `v < −0,5` | "alto" |

In fase `mira`, finché il pallone non è stato toccato almeno una volta dal caricamento della pagina, la riga mostra "Tocca il pallone". In `carica`, `volo` ed `esito` descrive sempre il punto usato, anche se il pallone non è mai stato toccato: con il punto al centro è "Va al centro, basso". Dopo un annullo, in un nuovo tiro o dopo "Rigioca", se il pallone non è ancora stato toccato, l'invito torna.

### Scoprire il tiro sopra la barriera
Nelle punizioni il tiro migliore sopra la barriera richiede il 20-30% di potenza. Non si aggiungono aiuti (D17): ci si arriva per correzioni, confrontando segno e potenza usati, che restano visibili durante l'esito, con la frase.

| Cosa si legge | Cosa suggerisce |
|---|---|
| "Barriera" | Colpire più in basso, oppure passare di fianco |
| "Fuori. Sopra la traversa." | Meno potenza, oppure un punto meno basso |
| "Fuori. Non è arrivato alla porta." | Più potenza |

- La finestra è stretta ma praticabile: dal 20 al 30% passano 120 ms, sia in salita sia in discesa, e la zona di annullo finisce al 10%.
- Non è indispensabile trovarlo: prima del tuffo a tempo del portiere (D26) il tiro migliore passava di fianco alla barriera e segnava il 55-56%, contro il 42-44% del migliore sopra. Oggi la combinazione migliore segna il 55,0-55,6% secondo la zona; il tiro sopra la barriera **non è stato rimisurato**, quindi il confronto e il 20-30% di potenza sono valori di allora.
- Che lo si scopra da soli resta un'ipotesi, perché chi calcia da lontano tende a usare molta potenza. È stato chiesto all'utente, che non ha ancora risposto; un eventuale suggerimento sarebbe un comportamento nuovo, da decidere con il product-owner.

## 6. "Tira" e potenza [P]

### Indicatore
- Barra orizzontale alta 24, raggio 6, fondo `#1B2E42`, bordo `#7F95AB` da 1 px. Si riempie da sinistra a destra.
- Il primo 10% è a righe diagonali `#7F95AB`, chiuso da una tacca bianca da 2 px: è la zona di annullo. Un'altra tacca `#7F95AB` da 1 px sta al 50%.
- Il riempimento è `#FFC53D` dal 10% in su, `#AFC1D4` sotto. Nessuna zona "ideale" evidenziata.
- La riga sopra la barra mostra il valore intero. Sta sopra il pulsante, quindi il pollice non la copre.

### Stati

| Stato | Fase | Riga | Barra | Pulsante |
|---|---|---|---|---|
| Inattivo | `mira` | "Potenza" | vuota | Fondo `#FFC53D`, testo `#0E1B2A`: "Tira" (28, grassetto) e "Tieni premuto" (14) |
| In carica | `carica`, ≥ 10% | "Potenza 64%" | piena fino al valore | Fondo `#FFE08A`, bordo interno bianco da 4 px: "Tira" e "Rilascia per tirare" |
| Zona di annullo | `carica`, < 10% | "6%: annulla" | riempimento `#AFC1D4` | Come "In carica" |
| Dito fuori | `carica`, dito fuori dal rettangolo | come sopra | continua a muoversi | Fondo `#0E1B2A`, bordo tratteggiato `#FFC53D` da 3 px, testo bianco: "Annulla" e "Rilascia per annullare" |
| Annullato | `mira`, per 1,2 s | "Potenza" | vuota | Come "Inattivo", con "Tiro annullato" al posto di "Tieni premuto" |
| Tiro in corso | `volo` | "Potenza 64%" | ferma sul valore usato | Disattivato: fondo `#1B2E42`, bordo `#7F95AB` da 1 px, testo `#C5D3E0`: "Tira" |
| Esito | `esito` | come "Tiro in corso" | come "Tiro in corso" | Come "Tiro in corso", per tutta l'attesa di S7.6 |

- Se il dito rientra nel pulsante prima del rilascio, si torna a "In carica" e il rilascio tira.
- Durante lo stato "Annullato" il pulsante funziona già: una nuova pressione avvia la carica.
- Il pulsante non cambia mai posizione o dimensione, nemmeno alla pressione: il suo rettangolo decide l'annullo.
- Da `carica` a `esito` il pallone da colpire non risponde. In `volo` ed `esito` segno e potenza usati restano visibili, per imparare dal tiro.
- "Rilascia per annullare" sta sempre su due righe, "Rilascia per" e "annullare", centrate: su una riga toccherebbe il bordo tratteggiato. Gli altri testi del pulsante stanno su una riga.
- Raggio degli angoli 16. L'intero rettangolo è sensibile, angoli compresi.
- Con il nuovo tiro si torna a "Inattivo". Un dito rimasto su "Tira" o sul pallone dal tiro precedente non fa nulla: serve un tocco nuovo.

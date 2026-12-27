# Design

Fonti: `docs/spec.md` (aggiornata il 2026-12-27, dopo la prova dell'utente) e `docs/architettura.md`. Le misure sono in px CSS, le distanze di scena in metri. I testi tra virgolette sono esatti. **[P]** indica ciò che serve al prototipo.

## 1. Principi

- La scena sta in alto, i comandi in basso, dove arriva il pollice di entrambe le mani.
- Un solo gesto alla volta: prima il punto sul pallone, poi la pressione su "Tira".
- La visuale è dietro al pallone e guarda il centro della porta. Pallone e centro della porta sono quindi sempre sulla stessa verticale: si capisce dove andrebbe un tiro centrale senza un comando di mira.
- Nessuna informazione è affidata al solo colore.

## 2. Schermate

| Schermata | Quando | Contenuto |
|---|---|---|
| Scelta | fase `scelta` | Titolo, domanda, due pulsanti |
| Tiro **[P]** | fasi `mira`, `carica`, `volo` | Barra, scena, pannello comandi |
| Esito **[P]** | fase `esito` | Schermata di tiro con riquadro dell'esito |
| Fine serie | fase `fine` | Risultato, "Rigioca", "Cambia modalità" |
| Ruota il telefono **[P]** | orientamento orizzontale | Velo sopra la schermata corrente |
| Apri dal telefono **[P]** | dispositivo non ammesso, all'avvio | Invito, nessun comando di gioco |

### Prototipo (D15)
- La pagina apre la schermata di tiro in fase `mira`, modalità rigori.
- La barra in alto mostra solo "Rigore": niente numero del tiro né gol.
- Nella fase `esito`, "Riprova" prende il posto di "Tira" (sezione 6). Il tiro successivo non parte da solo.
- Con S1 e S7 completate, "Riprova" sparisce e la barra mostra tiro e gol.

## 3. Struttura della schermata di tiro [P]

Tre fasce in colonna, larghe quanto lo schermo e alte in tutto `100dvh`. Nessuna fascia scorre.

| Fascia | Altezza |
|---|---|
| Barra | 48 + area sicura superiore |
| Scena (canvas) | tutto lo spazio restante |
| Pannello comandi | secondo la tabella sotto + area sicura inferiore |

Aree sicure: `viewport-fit=cover` nel meta viewport e `env(safe-area-inset-*)` come spazio aggiuntivo. Il margine laterale è `max(16px, area sicura)`. Gli sfondi arrivano ai bordi, testi e comandi no.

### Taglie del pannello

| Taglia | Condizione (viewport) | Pallone Ø | Pannello | Pulsante "Tira", altezza |
|---|---|---|---|---|
| Compatta | altezza < 600 | 144 | 200 | 112 |
| Normale | tutti gli altri casi | 168 | 224 | 136 |
| Ampia | altezza ≥ 740 e larghezza ≥ 360 | 200 | 256 | 168 |

La taglia compatta serve ai telefoni piccoli con le barre del browser visibili.

### Pannello
Spazio interno: 12 sopra, 16 sotto, 16 ai lati. Due colonne separate da 16:

- **sinistra**, larga quanto il pallone: riga di testo alta 20, spazio 8, pallone da colpire;
- **destra**, larga quanto resta: riga di testo alta 20, spazio 8, barra della potenza alta 24, spazio 8, pulsante "Tira" a tutta larghezza.

### Misure di riferimento (aree sicure a zero)

| | 360 × 640 | 390 × 844 |
|---|---|---|
| Taglia | normale | ampia |
| Barra | y 0-48 | y 0-48 |
| Scena | y 48-416 (360 × 368) | y 48-588 (390 × 540) |
| Pannello | y 416-640 | y 588-844 |
| Pallone da colpire | x 16-184, y 456-624 | x 16-216, y 628-828 |
| Barra della potenza | x 200-344, y 456-480 | x 232-374, y 628-652 |
| Pulsante "Tira" | x 200-344, y 488-624 | x 232-374, y 660-828 |

### Barra in alto
Testo 18, grassetto, bianco su `#0E1B2A`. A sinistra "Tiro 2 di 5", a destra "Gol 1". I gol si aggiornano insieme alla comparsa dell'esito. Le due scritte restano visibili in tutte le fasi della serie, esito compreso.

## 4. Scena

### Inquadratura [P]
Prospettiva con asse orizzontale: i pali restano verticali. La visuale sta dietro al pallone sulla retta che lo unisce al centro della porta.

| Valore | Rigori | Punizioni |
|---|---|---|
| `D`, distanza dietro al pallone | 5 m | 9 m |
| `h`, altezza della visuale | 1,8 m | 3,0 m |
| `f0`, focale a scala 1 | 612 px | 940 px |
| `G`, dall'orizzonte al suolo sotto il pallone, a scala 1 | 220 px | 313 px |
| `A`, altezza minima della scena a scala 1 | 284 px | 340 px |

Con scena `L × H`, partenza `P = (px, pz)` e `R = hypot(px, pz)`:

```
k  = min(L / 360, H / A)
f  = f0 · k
margine = 16 · k + 0,25 · (H − A · k)
yOrizzonte = H − G · k − margine

e = (−px, −pz) / R          direzione verso il centro porta, componenti (x, z)
r = ( pz, −px) / R          destra dello schermo
C = P − D · e               posizione della visuale

profondità = (Q − C) · e    laterale = (Q − C) · r
schermoX = L / 2 + f · laterale / profondità
schermoY = yOrizzonte − f · (Q.y − h) / profondità
```

Nel canvas si ritaglia ciò che ha profondità inferiore a 1 m.

Posizioni attese, y dall'alto della scena, tolleranza 2 px. Punizione di esempio: partenza da `x = 0`, 22 m.

| | Rigore, 360 × 368 | Rigore, 390 × 540 | Punizione, 360 × 368 | Punizione, 390 × 540 |
|---|---|---|---|---|
| Orizzonte | 111 | 226 | 32 | 141 |
| Traversa | 87 | 200 | 49 | 159 |
| Linea di porta | 180 | 301 | 123 | 240 |
| Suolo sotto il pallone | 331 | 465 | 345 | 480 |
| Testa / piedi della barriera | - | - | 94 / 187 | 208 / 309 |
| Larghezza della porta | 280 | 303 | 222 | 240 |

Leggibilità a scala 1:
- la porta è larga circa 255 px da 18 m al centro e 169 px nel caso peggiore, 25 m con partenza a 12 m di lato;
- il portiere in piedi arriva a 2,10 m, come la sua capsula: dal suolo alla testa sono circa 80 px nel rigore e 53-73 px nelle punizioni;
- il pallone fermo ha un diametro di 27 px nel rigore e 23 px nelle punizioni;
- la barriera copre solo la parte bassa della porta dal lato del palo scelto. Il portiere fermo resta scoperto per intero, guanti compresi, perché sta di fianco alla barriera: la sua altezza non conta. Tra le due sagome restano almeno 10 px circa; il caso più stretto è la partenza a 25 m e 3 m di lato, con la barriera sul palo più lontano e il portiere a 0,3 m dal centro.

### Visuale durante il tiro [P]
- La visuale **resta ferma** da `mira` a `esito`: niente inseguimento, zoom o scosse. Così la curva si legge e il movimento non disturba.
- Cambia solo quando si prepara un nuovo tiro, con una dissolvenza di 200 ms.
- Se il pallone esce dall'inquadratura, un triangolo bianco di 16 px bordato di `#14202E` ne segue la posizione sul bordo della scena, a 8 px dal margine, finché rientra o compare l'esito.

### Elementi, dal più lontano al più vicino
Pallone, portiere, barriera e pali si disegnano in ordine di profondità.

| Elemento | Aspetto |
|---|---|
| Cielo | Sfumatura verticale da `#0F2436` a `#1D4060` |
| Tribuna | Fascia `#22384D` dall'orizzonte del prato a 5 m di altezza, 12 m dietro la porta, senza scritte né marchi |
| Prato | Strisce parallele alla porta, larghe 3 m, `#2E7D46` e `#2A7341` |
| Linee | Bianche, larghe 0,12 m: linea di porta, area piccola (18,32 × 5,5 m), area di rigore (40,32 × 16,5 m) |
| Dischetto | Cerchio bianco a terra a 11 m, raggio 0,15 m: più largo del pallone, così ne resta visibile un anello attorno all'ombra |
| Rete | Linee `#AFC1D4` da 1 px, opacità 0,6, profondità 1,5 m |
| Pali e traversa | `#FFFFFF`, spessore reale, minimo 3 px |
| Portiere **[P]** | Maglia, maniche e calzettoni (tutta la gamba) `#FFC53D`, testa `#FFD9B8`, pantaloncini `#14202E`, guanti bianchi; bordo `#14202E` da 1,5 px attorno a ogni parte |
| Barriera | Maglia `#14202E`, bordo `#F4F6F8` da 2 px, braccia raccolte, nessun numero |
| Pallone **[P]** | `#F4F6F8`, bordo `#14202E` da 1,5 px, diametro minimo 8 px |
| Ombra del pallone **[P]** | Ellisse `#0B2A16`, opacità 0,45, a terra sotto il pallone: fa capire l'altezza |
| Scia **[P]** | Ultimi 0,4 s di volo, bianca, da opacità 0,6 a 0 |

Alle misure di riferimento le linee laterali delle due aree restano fuori inquadratura. Nel rigore si vedono la linea di porta, quella frontale dell'area piccola e il dischetto; la linea frontale dell'area di rigore è dietro la visuale. Nelle punizioni si vede anche quest'ultima, mentre il dischetto può restare fuori se si parte di lato. Va bene così: l'inquadratura non si allarga per mostrarle.

Le figure di portiere e giocatori coincidono con le capsule della simulazione. Nessuna parte sporge più di 0,10 m, per non mostrare contatti che non esistono.

### Figura del portiere [P]
La stessa costruzione vale in piedi, nel tuffo e al centro. Si disegna lungo l'asse della capsula, da `da` (piedi) ad `a` (testa o mani), larga `2 · raggio`. `posa` va da 0 (in piedi) a 1 (posizione finale) in 0,2 s ed è quella della simulazione. Misure in metri, `s` è la distanza dalla base lungo l'asse:

```
cosθ   = (a.y − da.y) / |a − da|
taglio = cosθ > 0 ? max(0, raggio − da.y / cosθ) : 0     la figura non scende sotto terra
base   = da, arretrata di raggio − taglio
L      = |a − da| + 2 · raggio − taglio                  base → punta della capsula
H      = L − 0,45 · posa                                 base → cima della testa
p      = min(1, 2 · posa)                                salita delle braccia, finita in 0,1 s
```

| Parte | Lungo l'asse | Di lato |
|---|---|---|
| Gambe | da 0 a 0,30 H, divise da una linea scura | tutta la larghezza |
| Pantaloncini | da 0,30 H a 0,43 H | tutta la larghezza |
| Busto | da 0,43 H a H − 0,29 | tutta la larghezza |
| Testa | centro a H − 0,16, raggio 0,16 | sull'asse |
| Braccia, spesse 0,12 | dalla spalla, a 0,80 H, alla mano | spalla a ±(raggio − 0,08) |
| Mano, `p = 0` | 0,54 H | ±(raggio + 0,02) |
| Mano, `p = 1` | L − raggio | ±(raggio − 0,08) |
| Guanti, `p < 1` | un disco di raggio 0,08 su ogni mano | come la mano |
| Guanti, `p = 1` | da L − raggio − 0,06 a L: è la punta arrotondata della capsula, divisa a metà da una linea scura | tutta la larghezza |

- Per `p` tra 0 e 1 la mano va in linea retta tra le due posizioni: scorre vicino al corpo. Le braccia non ruotano verso l'esterno, perché uscirebbero dalla capsula.
- Ordine di disegno: braccia, gambe e busto, testa, guanti.
- Tra la testa e i guanti si vedono le maniche. Lo spazio vuoto è sempre più piccolo del pallone.

Misure che ne risultano:

| | In piedi | Tuffo laterale | Al centro |
|---|---|---|---|
| L | 2,10 | 2,60 | 2,60 |
| H | 2,10 | 2,15 | 2,15 |
| Larghezza | 0,40 | 0,40 | 0,60 |
| Guanti | ai fianchi, a 1,13 | da 2,34 a 2,60 | da 2,24 a 2,60, sopra la testa |

Vicino a terra la simulazione accorcia la capsula del tuffo: L e H si accorciano con lei e i guanti restano in punta.

**Con lo scatto più rapido** (architettura §5: partenza dopo 0,02-0,06 s, 80 m/s²) figura e tempi di posa non cambiano:
- la velocità massima resta 6 m/s, cioè 0,10 m o circa 4 px per fotogramma a 60 Hz: il movimento non va a scatti;
- `posa` dura ancora 0,2 s e le braccia salgono in 0,1 s dall'inizio del movimento. A metà posa il centro è avanzato di circa 0,38 m invece di 0,30: i piedi arretrano meno e la spinta laterale si legge meglio;
- il portiere resta fermo per 1-4 fotogrammi dopo la partenza del pallone: non sembra anticipare il tiro;
- non si aggiungono ritardi o ammorbidimenti solo grafici: la figura si staccherebbe dalla capsula e mostrerebbe contatti falsi.

Sono valori calcolati. Da guardare sul telefono: lo scatto iniziale e, nei tiri lenti, l'attesa del portiere già disteso, che ora dura circa 0,1 s in più.

### Fine del tiro [P]
Quando la simulazione finisce, esito e riquadro compaiono subito. Il pallone completa il movimento **solo nel disegno**, mentre il riquadro è già visibile. Decide la situazione finale, non l'esito:

| Situazione finale | Esiti possibili | Il pallone |
|---|---|---|
| A. Gol | Gol | arriva alla rete, si ferma contro di essa e cade a terra |
| B. Oltre la linea (`z ≤ −0,11`), senza gol | Fuori, Palo, Parata, Barriera | prosegue oltre la porta |
| C. Torna in campo (`z > 2` e velocità z positiva) | Palo, Parata, Barriera | prosegue verso chi calcia e cade a terra; se a 1,5 s è ancora in aria, sparisce |
| D. Tutti gli altri casi | tutti tranne Gol | resta dov'è: non deve sembrare che entri dopo l'esito |

Movimento in A, B e C, con posizione e velocità dell'ultima istantanea e `t` in secondi dalla fine, fino a 1,5:

```
x, z = iniziale + velocità · (t − t² / 3)                rallenta e si ferma a 1,5 s
y    = iniziale + velocità.y · t − 9,81 · t² / 2         mai sotto 0,11; a terra non rimbalza
```

- **A.** Il centro del pallone resta entro `z ≥ −1,39`, `|x| ≤ 3,61`, `y ≤ 2,39`; se parte già oltre un limite di lato o in alto, il limite è la posizione di partenza. Al fondo si fermano x e z, a un fianco solo x. Al tetto la velocità verticale diventa 0 e il pallone ricade.
- **B.** Un tiro fuori non deve sembrare un gol: il pallone non si disegna quando il suo centro, sullo schermo, cade nel rettangolo della porta, bordi esterni di pali e traversa compresi. Per l'ombra vale la stessa regola con il centro dell'ombra. Il pallone sparisce anche oltre la tribuna (`z < −12`) o se a 1,5 s è ancora in aria.
- **B, rete esterna.** Un pallone uscito di lato (`|x| ≥ 3,66` alla fine della simulazione) non attraversa il fianco della rete. Se, avvicinandosi alla porta, arriva a `|x| = 3,83` con `z ≥ −1,5` e `y ≤ 2,50`, x e z si fermano lì e il pallone cade a terra all'esterno; se è già più vicino e si sta avvicinando, si fermano subito. La rete **non** ondeggia: l'onda è il segnale del gol. Serve soprattutto alle punizioni di lato: nei rigori un "Fuori" laterale si allontana sempre dal palo.
- **C.** Se a 1,5 s il pallone è ancora in aria, sparisce insieme all'ombra; se è a terra, resta visibile dov'è (D16). In ogni momento, pallone e ombra non si disegnano a meno di 1 m di profondità dalla visuale.
- La scia segue il pallone finché è disegnato e si spegne da sola. Dopo 1,9 s la scena è ferma.
- Portiere e barriera restano nell'ultima posizione della simulazione.
- "Riprova" funziona da subito e interrompe il movimento.

### Uscita di lato nei rigori
L'inquadratura non cambia: sulla linea di porta la scena mostra 4,71 m per lato e il pallone passa al massimo a 4,46 m dal centro (S5.8). Un colpo al bordo valido a metà altezza passa a 4,13-4,34 m. Valori calcolati, in px, quando il pallone supera la linea:

| Schermo | Spazio tra palo e pallone | Dal pallone al bordo dello schermo, a 4,34 m | Lo stesso, a 4,46 m |
|---|---|---|---|
| 320 × 568 | 7-14 | 9 | 5 |
| 360 × 640 | 8-16 | 11 | 6 |
| 390 × 844 | 9-17 | 12 | 7 |

- **Prima della linea** il pallone è più vicino del palo e si disegna davanti; l'ombra a terra ne mostra la distanza. Può incrociare il palo sullo schermo circa 2,5 m prima della linea: non c'è rimbalzo e i pali restano bianchi, quindi non sembra un "Palo".
- **Dopo la linea** vale la situazione B: il pallone si disegna dietro al palo e continua ad allontanarsene, poi esce dal lato dello schermo in circa 0,1-0,5 s. Il triangolo non compare, perché c'è già l'esito.
- **Rete.** Vista da dietro il dischetto, sta tutta dentro il profilo dei pali. Il pallone passa all'esterno e non vi si sovrappone mai: non può sembrare un gol sulla rete esterna.
- Il riquadro dell'esito sta sotto la linea di porta e non copre il passaggio. La frase dice il lato (sezione 7).

Nelle punizioni un tiro molto largo può uscire dall'inquadratura prima della linea: ne indicano il lato il triangolo e poi la frase.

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

In fase `mira`, finché il pallone non è stato toccato almeno una volta dal caricamento della pagina, la riga mostra "Tocca il pallone". In `carica`, `volo` ed `esito` descrive sempre il punto usato, anche se il pallone non è mai stato toccato: con il punto al centro è "Va al centro, basso". Dopo un annullo o "Riprova", se il pallone non è ancora stato toccato, l'invito torna.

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
| Esito | `esito` | come "Tiro in corso" | come "Tiro in corso" | Disattivato; nel prototipo è sostituito da "Riprova" |

- Se il dito rientra nel pulsante prima del rilascio, si torna a "In carica" e il rilascio tira.
- Durante lo stato "Annullato" il pulsante funziona già: una nuova pressione avvia la carica.
- Il pulsante non cambia mai posizione o dimensione, nemmeno alla pressione: il suo rettangolo decide l'annullo.
- Da `carica` a `esito` il pallone da colpire non risponde. In `volo` ed `esito` segno e potenza usati restano visibili, per imparare dal tiro.
- "Rilascia per annullare" sta sempre su due righe, "Rilascia per" e "annullare", centrate: su una riga toccherebbe il bordo tratteggiato. Gli altri testi del pulsante stanno su una riga.
- Raggio degli angoli 16. L'intero rettangolo è sensibile, angoli compresi.
- "Riprova" occupa lo stesso rettangolo di "Tira": fondo `#FFC53D`, testo `#0E1B2A`, 24, grassetto. Risponde a un tocco normale.

## 7. Esito [P, tranne "Barriera"]

Riquadro nella scena, sul prato davanti alla porta: 16 px dai lati, 12 px sopra il pannello, alto 104. Non copre porta, portiere o barriera. Fondo `#0E1B2A`, raggio 16, spazio interno 12.

A sinistra un quadrato 56 × 56, raggio 12, con icona `#0E1B2A`; a destra titolo 28 grassetto bianco e frase 16 `#C5D3E0`, al massimo su due righe.

| Esito | Titolo | Frase | Icona | Fondo icona | Segnale nella scena |
|---|---|---|---|---|---|
| Gol | "Gol!" | "Il pallone è in rete." | Pallone dentro la porta | `#5BE38A` | La rete ondeggia per 400 ms da quando il pallone la tocca; se non ci arriva, resta ferma |
| Parata | "Parata" | "Il portiere ha deviato il pallone." | Guanto aperto | `#FFC53D` | Bordo bianco da 3 px sul portiere |
| Palo | "Palo" | "Il pallone ha colpito il palo o la traversa." | Angolo della porta con lampo | `#FFFFFF` | Pali e traversa in `#FFC53D` |
| Barriera | "Barriera" | "La barriera ha deviato il pallone." | Tre sagome affiancate | `#FF9F5A` | Bordo `#FFC53D` da 3 px sulla barriera |
| Fuori | "Fuori" | Secondo `uscita`, tabella sotto | Secondo `uscita`, tabella sotto | `#AFC1D4` | Nessuno |

### Frasi di "Fuori" (S7.8)
Il lato è quello visto da chi calcia e arriva dal dato `uscita` della simulazione: il disegno non lo ricalcola.

| `uscita` | Frase | Icona |
|---|---|---|
| `sinistra` | "A sinistra della porta." | Freccia verso l'alto a sinistra della porta: quella attuale |
| `destra` | "A destra della porta." | La stessa, specchiata in orizzontale |
| `sopra` | "Sopra la traversa." | Porta in basso, freccia verso l'alto sopra la traversa |
| `non-arrivato` | "Non è arrivato alla porta." | Porta in alto, pallone fermo più in basso, staccato |

- Si leggono di seguito al titolo: "Fuori. A sinistra della porta." Sono brevi perché a 320 px la frase ha solo 196 px di larghezza: anche con un carattere largo e testo al 130% occupano al massimo due righe e restano nel riquadro.
- L'icona segue la frase: una freccia a sinistra accanto a "A destra" la contraddirebbe.

- Il riquadro compare insieme a `data-esito`, con una dissolvenza di 150 ms.
- Il pallone completa il movimento come in "Fine del tiro" (sezione 4); portiere e barriera restano fermi.
- Nella serie il riquadro sparisce quando si prepara il tiro successivo, dopo 2 s. Dopo il quinto tiro, allo stesso momento compare la fine serie.
- Nel prototipo resta fino a "Riprova".
- `data-esito` contiene il valore del tipo `Esito` ("Gol"); il punto esclamativo è solo nel titolo.

## 8. Altre schermate

### Scelta della modalità
Fondo `#0E1B2A`, tutto in colonna:
- in alto, a 32 px: titolo "Punizioni e rigori", definitivo (D22), 32, grassetto, bianco;
- al centro, nello spazio che resta: disegno di porta e pallone, decorativo, alto al massimo 200;
- in basso: domanda "Cosa vuoi calciare?" (20, `#FFFFFF`), spazio 16, due pulsanti a tutta larghezza alti 112 separati da 16, margine inferiore 24.

| Pulsante | Titolo (24, grassetto) | Descrizione (16) |
|---|---|---|
| Primo | "Punizioni" | "Da 18 a 25 metri, con barriera e portiere" |
| Secondo | "Rigori" | "Dal dischetto, contro il portiere" |

Hanno lo stesso peso visivo: fondo `#1B2E42`, bordo `#FFC53D` da 2 px, raggio 16, testi bianco e `#C5D3E0`. Alla pressione il fondo diventa `#2A435C`. A 360 × 640 i pulsanti stanno a y 376-488 e 504-616.

### Fine serie
Fondo `#0E1B2A`, tutta la schermata, barra compresa:
- al centro dello spazio sopra i pulsanti: "Serie finita" (24, titolo della pagina), "3 su 5" (72, grassetto), modalità giocata "Rigori" o "Punizioni" (18, `#C5D3E0`);
- in basso, a tutta larghezza, alti 56, separati da 12, margine inferiore 24: "Rigioca" (fondo `#FFC53D`, testo `#0E1B2A`) e "Cambia modalità" (fondo `#1B2E42`, bordo `#7F95AB` da 1 px, testo bianco), entrambi 20 grassetto.

### Ruota il telefono [P]
Velo opaco `#0E1B2A` su tutto lo schermo; sotto, nessun comando risponde. Al centro, leggibile anche con 320 px di altezza:
- icona di un telefono con freccia curva, 64 px;
- "Ruota il telefono" (28, grassetto, bianco);
- "Si gioca in verticale. La partita resta com'è." (18, `#C5D3E0`).

Tornando in verticale il velo sparisce senza conferme. Se la rotazione avviene durante la carica, al ritorno il pulsante è "Inattivo".

### Apri dal telefono [P, indirizzo escluso]
Fondo `#0E1B2A`, colonna centrata larga al massimo 560, margini 24. Nessun canvas né pulsante.
- "Apri il gioco dal telefono" (32, grassetto, bianco);
- "Questo gioco funziona solo su smartphone. Scrivi questo indirizzo nel browser del telefono:" (18, `#C5D3E0`);
- indirizzo in un riquadro `#1B2E42`, raggio 12, spazio interno 16, testo 24 bianco a spaziatura fissa, selezionabile, che va a capo invece di uscire dal riquadro.

L'indirizzo è quello della pagina aperta, completo di `https://` e senza parametri: `location.origin + location.pathname`. Nel prototipo, se l'indirizzo non è ancora pronto, il secondo testo è solo "Questo gioco funziona solo su smartphone.".

## 9. Accessibilità

### Tocco
- Ogni pulsante misura almeno 44 × 44; il più piccolo previsto è alto 56. Tra due aree sensibili ci sono almeno 12 px.
- Nella schermata di gioco `touch-action: none` e `user-select: none` ovunque, `-webkit-touch-callout: none` e `-webkit-tap-highlight-color: transparent` sui comandi, `overscroll-behavior: none` sulla pagina.
- Su "Apri dal telefono" zoom e selezione restano attivi.

### Contrasti
Minimo 4,5:1 per i testi e 3:1 per segni e bordi che servono a capire. Valori calcolati:

| Coppia | Contrasto |
|---|---|
| Bianco su `#0E1B2A` | 17,4 |
| `#C5D3E0` su `#0E1B2A` / su `#1B2E42` | 11,4 / 9,1 |
| `#0E1B2A` su `#FFC53D` | 11,0 |
| Icone di esito `#0E1B2A` sul fondo meno contrastato (`#FF9F5A`) | 8,6 |
| `#7F95AB` su `#0E1B2A` / su `#1B2E42` | 5,6 / 4,5 |
| Segno `#D6002A` sul pallone / sui pannelli grigi | 5,0 / 3,5 |
| Linee bianche sul prato chiaro | 5,1 |
| Maglia e calzettoni del portiere `#FFC53D` sul prato chiaro | 3,2 |
| Testa del portiere `#FFD9B8` sul prato chiaro / sulla tribuna | 3,8 / 9,1 |
| Pantaloncini `#14202E` su maglia e calzettoni | 10,4 |
| Bordo della barriera `#F4F6F8` sul prato chiaro | 4,7 |

La testa ha quasi la stessa luminosità della maglia: a separarle è il bordo scuro. Pantaloncini e maglia della barriera, scuri, sul prato scuro scendono a 2,8: li rendono leggibili le parti gialle vicine e il bordo chiaro, che quindi non si possono togliere.

### Movimento ridotto
Con `prefers-reduced-motion: reduce` si tolgono scia, onda della rete e tutte le dissolvenze: i cambi sono immediati. Restano pallone, fine del tiro compresa, portiere, barriera e barra della potenza, perché sono il gioco. Nessun elemento lampeggia.

### Etichette
Identificativi e nomi accessibili, utili anche ai test:

| Elemento | `id` | Ruolo e nome |
|---|---|---|
| Pallone da colpire | `pallone` | `img`, "Pallone da colpire" seguito dalla riga dell'effetto |
| Segno (elemento centrato sul punto) | `segno` | nascosto alle tecnologie assistive |
| Riga dell'effetto | `effetto` | testo |
| Barra della potenza | `potenza` | `meter`, "Potenza", valore 0-100 |
| Pulsante | `tira` | `button`, nome fisso "Tira" |
| "Riprova" | `riprova` | `button`, "Riprova" |
| Riquadro dell'esito | `esito` | `status`, sempre presente nel DOM, riempito alla comparsa |
| Canvas | `scena` | `img`, "Porta con portiere" o "Porta con portiere e barriera" |
| Scelte | `punizioni`, `rigori` | `button`, nome uguale al titolo; la descrizione è collegata con `aria-describedby` |
| Fine serie | `rigioca`, `cambia-modalita` | `button`, nome uguale al testo |

- Pagina con `lang="it"` e titolo "Punizioni e rigori". Ogni schermata ha un solo `h1`; in quella di tiro è nascosto alla vista: "Rigori" o "Punizioni".
- "Tira" usa l'attributo `disabled` in `volo` ed `esito`.
- Focus visibile: contorno bianco da 3 px a 3 px di distanza. Al cambio di schermata il focus va al titolo.
- Tiro ed esito sono la stessa schermata per il focus: la comparsa dell'esito e la preparazione di un nuovo tiro non lo portano al titolo. Il focus va al pulsante che diventa utilizzabile: "Riprova" quando compare, "Tira" quando si prepara un nuovo tiro. In `volo`, e nella serie anche in `esito`, nessun comando ha il focus. Dopo un tocco lo spostamento non mostra il contorno. L'esito è annunciato dal riquadro `status`, che non riceve il focus.
- Limite noto: scegliere il punto e dosare la potenza richiede vista e tocco. Il gioco con lettore di schermo non è garantito e la spec non lo chiede.

## 10. Stile

- Caratteri di sistema: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; per l'indirizzo `ui-monospace, Menlo, monospace`. Interlinea 1,25.
- Cifre della potenza con `font-variant-numeric: tabular-nums`, per non far ballare il testo.
- Icone e disegni: SVG scritti nel codice, tratto pieno, senza sfumature. Nessuna immagine, font o risorsa esterna (D14).
- Nessun logo, marchio, stemma, nome di squadra o di giocatore.
- Colori come variabili CSS in `stile.css`; i valori della scena in un solo punto di `rendering`.

## 11. Controlli per il tester

| Controllo | Criterio |
|---|---|
| A 360 × 640 e 390 × 844 le posizioni sono quelle della sezione 3 (tolleranza 2 px) e la pagina non scorre | S9.4 |
| Il centro di `#segno` dista al massimo 4 px dal tocco dentro la zona valida; fuori sta a 0,8 · R dal centro | S2.1, S2.2 |
| Il rettangolo di `#tira` è identico in `mira`, `carica` e `volo` | S3.3 |
| Rilascio sotto il 10% o fuori: compare "Tiro annullato", il numero del tiro non cambia | S3.3 |
| Con il dito fuori, "Rilascia per annullare" occupa due righe e non tocca il bordo, a 320 × 568, 360 × 640, 390 × 844 e 430 × 932 | S3.3 |
| Tirando senza toccare il pallone, `#effetto` mostra "Tocca il pallone" in `mira` e "Va al centro, basso" in `carica`, `volo` ed `esito`; il nome accessibile di `#pallone` coincide | S2.3 |
| Con `posa = 1`, nel tuffo e al centro: bianco `#FFFFFF` in `a`, spostandosi di lato di `raggio / 2`; colore della testa a H − 0,16 dalla base. Scegliere un tiro in cui il pallone non copre questi punti | S5 |
| Per ogni `posa` nessuna parte del portiere esce dalla capsula di oltre 0,10 m | S5 |
| `data-esito` e riquadro compaiono alla fine della simulazione, senza aspettare il movimento finale del pallone | S7.3 |
| Gol: 1,5 s dopo l'esito il pallone è a terra dentro la porta, mai oltre `z = −1,39` | S7.1 |
| Oltre la linea senza gol: dopo l'esito il pallone non è mai disegnato dentro il rettangolo della porta | S7.2 |
| Situazione C, a più di 1 m di profondità dalla visuale: un pallone ancora in aria 1,5 s dopo l'esito è disegnato con la sua ombra fino a quell'istante, poi spariscono entrambi; se è a terra restano visibili | S7.2 |
| Situazione D: dopo l'esito il pallone non si muove | S7.2 |
| Da 2 s dopo l'esito, nel prototipo, due immagini della scena sono identiche | S7.3 |
| Ogni esito mostra titolo, frase e icona della sezione 7 | S7.2 |
| "Fuori": per ciascun valore di `data-uscita` compaiono la frase e l'icona corrispondenti; con gli altri esiti `data-uscita` è vuoto | S7.8 |
| Le quattro frasi di "Fuori", a 320 × 568, 360 × 640 e 390 × 844, con carattere largo (Verdana o DejaVu Sans) e testi del riquadro al 100% e al 130%: al massimo due righe, dentro il riquadro, che resta alto 104 | S7.8, S9.4 |
| Rigore con punto al bordo laterale, a 320 × 568, 360 × 640 e 390 × 844, su entrambi i lati: quando supera la linea il pallone è tutto nell'inquadratura e all'esterno del palo; dopo l'esito non rientra mai nel profilo della porta e la rete non si muove | S5.6, S5.8 |
| Pallone uscito di lato che torna verso la porta: non supera `\|x\| = 3,83` verso l'interno finché `z ≥ −1,5` e `y ≤ 2,50`, e la rete resta ferma | S6.9 |
| `#effetto` dà lo stesso testo con `u = 0,4` e `u = 0,8`, a parità di `v` | S2.4 |
| Con ritardo minimo e massimo del portiere, la figura è in piedi fino alla fine del ritardo e in posizione finale 0,2 s dopo | S5.2 |
| Alla comparsa dell'esito il focus è su "Riprova"; preparato il nuovo tiro è su "Tira"; in `volo` nessun comando ha il focus; dopo un tocco non si vede il contorno, da tastiera sì. Con il velo di rotazione aperto il focus resta sul titolo del velo | sezione 9 |
| Il velo di rotazione copre i comandi e al ritorno barra e gol sono invariati | S9.3 |
| L'invito mostra l'indirizzo della pagina senza parametri | S9.2 |
| Su un telefono reale: segno leggibile sotto il pollice, comandi raggiungibili con una mano, barriera e portiere distinguibili da 25 m | manuale |
| Su un telefono reale: un rigore calciato troppo di lato si riconosce come fuori anche senza leggere la frase; lo scatto del portiere sembra naturale e non anticipa il tiro | manuale |

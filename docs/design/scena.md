# Design, §4, scena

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

Punizioni a 320 × 568 (scena 320 × 320, la più piccola prevista), valori calcolati in px:

| | 18 m, centro | 22 m, centro | 25 m, 12 m di lato |
|---|---|---|---|
| Porta, larghezza × altezza | 227 × 75 | 197 × 66 | 150 × 56 |
| Portiere in piedi, larghezza × altezza | 12 × 65 | 11 × 57 | 8 × 48 |
| Pallone sulla linea di porta, reale / disegnato | 6,8 / 8 | 5,9 / 8 | 5,0 / 8 |
| Pallone fermo, diametro | 20 | 20 | 20 |

A 22 m dal centro, sempre a 320 × 568, le y sono: orizzonte 23, traversa 38, linea di porta 104, testa e piedi della barriera 79 e 162, suolo sotto il pallone 301. Il riquadro dell'esito comincia a 204 e resta sotto la barriera. L'inquadratura quindi non cambia: porta, portiere e pallone restano distinguibili sulla carta. La conferma spetta alla prova sul telefono, dal caso peggiore (25 m, 12 m di lato).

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
| Tribuna | Piena di spettatori, dall'orizzonte del prato a 5 m di altezza, 12 m dietro la porta, da un bordo all'altro; in basso un parapetto. Senza scritte né marchi. Vedi "Pubblico" |
| Prato | Strisce parallele alla porta, larghe 3 m, `#2E7D46` e `#2A7341`, con i bordi netti; sopra, fili d'erba nitidi vicino al pallone e sfumati verso la porta: vedi "Erba" |
| Linee | Sopra i fili d'erba, con i bordi netti. Bianche, larghe 0,12 m: linea di porta, area piccola (18,32 × 5,5 m), area di rigore (40,32 × 16,5 m). Spessore minimo sullo schermo: 1,5 px la linea di porta, 1 px le linee frontali delle due aree |
| Dischetto | Sopra i fili d'erba. Cerchio bianco a terra a 11 m, raggio 0,15 m: più largo del pallone, così ne resta visibile un anello attorno all'ombra |
| Ombre dei pali | A terra dietro la porta, sopra i fili d'erba e sotto le linee: vedi "Porta" |
| Rete | Linee `#AFC1D4` da 1 px, opacità 0,60, maglie da 0,3 m, profondità 1,5 m. Morbida: pende e si incurva. Vedi "Porta" |
| Pali e traversa | Tondi, in tre fasce: luce `#FFFFFF`, passaggio e ombra. Spessore reale (0,12 m), minimo 3 px: vedi "Porta" |
| Portiere **[P]** | Maglia e calzettoni `#FFC53D`, pantaloncini scuri, guanti `#7DD3F5`, capelli castani; bordo scuro attorno al corpo e chiaro attorno alla testa. Vedi "Aspetto delle figure" e "Figura del portiere" |
| Barriera | Maglia e calzettoni blu scuro, pantaloncini `#566B80`, capelli e carnagione diversi, bordo chiaro `#F4F6F8`, nessun numero. Vedi "Aspetto delle figure" e "Figura dei giocatori" |
| Ombra dei giocatori | Un'ellisse a terra per giocatore, raggio 0,25 m, colore e opacità dell'ombra del pallone. Resta a terra durante il salto |
| Ombra del portiere | Un'ellisse a terra sotto il corpo, lunga quanto lui, `#0B2A16`, opacità 0,40, sotto la linea di porta. C'è già in mira: vedi "Caduta, presa e rialzata" |
| Pallone **[P]** | `#F4F6F8`, bordo `#14202E` da 1,5 px, diametro minimo 8 px |
| Ombra del pallone **[P]** | Ellisse `#0B2A16`, opacità 0,50 (0,45 fino alla 1.0.1), a terra sotto il pallone: fa capire l'altezza. Dentro l'ombra del portiere si ripassa: vedi "Caduta, presa e rialzata" |
| Scia **[P]** | Ultimi 0,4 s di volo, bianca, da opacità 0,6 a 0: vedi "Forma della scia" |

Alle misure di riferimento le linee laterali delle due aree restano fuori inquadratura. Nel rigore si vedono la linea di porta, quella frontale dell'area piccola e il dischetto; la linea frontale dell'area di rigore è dietro la visuale. Nelle punizioni si vede anche quest'ultima, mentre il dischetto può restare fuori se si parte di lato. Va bene così: l'inquadratura non si allarga per mostrarle.

**Spessore minimo delle linee.** Senza minimo la linea di porta è spessa circa 0,5 px nel rigore e 0,35 px a 22 m, e si confonde con il prato. Il minimo vale in entrambe le modalità. Il bordo lontano resta dov'è (`z = 0` per la linea di porta) e lo spessore in più va verso chi calcia: pali e rete continuano a poggiare sul bordo giusto. È solo disegno, il gol lo decide la simulazione.

### Scia
**Forma della scia.** È un nastro continuo, largo come il pallone vicino a esso e a punta all'altro capo, anche dopo un rimbalzo. Vale in entrambe le modalità. Sui punti proiettati sullo schermo, dal più vecchio al più recente:
1. si salta ogni punto a meno di 1 px dall'ultimo tenuto, anche se è il più recente: lo copre il pallone. Tra punti così vicini la direzione è casuale;
2. in un punto interno, se la direzione cambia di 60° o meno, i due tratti hanno gli stessi due vertici: a mezza larghezza dal punto, lungo la perpendicolare alla somma delle due direzioni (vettori unitari). Non restano così né fessure né sovrapposizioni;
3. se cambia di oltre 60° è un rimbalzo: ogni tratto finisce con la propria perpendicolare e il cuneo vuoto all'esterno della curva si chiude con il triangolo tra il punto e i due vertici esterni, con l'opacità del tratto più recente. La piccola sovrapposizione all'interno è accettata.

Larghezza, opacità, durata, ordine di profondità e ritaglio attorno al pallone non cambiano. Dove il pallone non è disegnato la scia si interrompe, e i tratti ai lati dell'interruzione non si uniscono.

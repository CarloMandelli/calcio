# Design

Fonti: `docs/spec.md` e `docs/architettura.md`. Aggiornato il 2026-12-30 dopo punizioni e scelta della modalità (#16), rete esterna, bordo della barriera e linee (#47), tuffo a tempo del portiere (D26), invito con l'indirizzo (#55), numero di versione (S11), erba (#60, S12-S13), porta (#62, S14) e pubblico (#58, S15); il 2026-12-31 con caduta, presa e rialzata del portiere (#66, S16) e aspetto di portiere e barriera (#59, S17.1-S17.12). Le misure sono in px CSS, le distanze di scena in metri. I testi tra virgolette sono esatti. **[P]** indica ciò che faceva parte del prototipo, ormai concluso.

## 1. Principi

- La scena sta in alto, i comandi in basso, dove arriva il pollice di entrambe le mani.
- Un solo gesto alla volta: prima il punto sul pallone, poi la pressione su "Tira".
- La visuale è dietro al pallone e guarda il centro della porta. Pallone e centro della porta sono quindi sempre sulla stessa verticale: si capisce dove andrebbe un tiro centrale senza un comando di mira.
- Nessuna informazione è affidata al solo colore.

## 2. Schermate

| Schermata | Quando | Contenuto |
|---|---|---|
| Scelta | fase `scelta` | Titolo, domanda, due pulsanti, numero di versione |
| Tiro **[P]** | fasi `mira`, `carica`, `volo` | Barra, scena, pannello comandi |
| Esito **[P]** | fase `esito` | Schermata di tiro con riquadro dell'esito |
| Fine serie | fase `fine` | Risultato, "Rigioca", "Cambia modalità" |
| Ruota il telefono **[P]** | orientamento orizzontale | Velo sopra la schermata corrente |
| Apri dal telefono **[P]** | dispositivo non ammesso, all'avvio | Invito, nessun comando di gioco |

### Passaggi nella serie
| Da | A | Come |
|---|---|---|
| Esito dei tiri 1-4 | Nuovo tiro | Da solo, dopo l'attesa di S7.6 (2 s), con la dissolvenza della scena di 200 ms |
| Esito del tiro 5 | Fine serie | Da solo, dopo la stessa attesa, senza dissolvenza |
| Fine serie | Tiro 1 | "Rigioca", subito e senza dissolvenza; gol a zero |
| Fine serie | Scelta | "Cambia modalità", subito e senza dissolvenza |
| Scelta | Tiro 1 | Un tocco su una modalità, subito e senza dissolvenza |

- Durante l'attesa "Tira" resta visibile ma disattivato (sezione 6). Un tocco non abbrevia l'attesa e nessun conto alla rovescia la mostra.
- Con la pagina nascosta o sotto "Ruota il telefono" l'attesa si comporta come stabilito da S7.6 (D25).
- **Nessun residuo.** Nel nuovo tiro il segno è al centro, la potenza è vuota, il riquadro dell'esito, la scia e i segnali nella scena sono spariti, pallone e avversari sono fermi in partenza. Restano solo numero del tiro e gol.
- **Nessun tocco passa da una schermata all'altra.** I comandi di schermate diverse occupano gli stessi punti: un dito già appoggiato, o il secondo tocco di un doppio tocco (entro 300 ms), non agisce sulla schermata appena comparsa. Vale tra tiro e fine serie, tra fine serie e scelta ("Cambia modalità" sta sopra "Rigori") e tra scelta e tiro. Un tocco isolato vale da subito.
- **Tocchi a raffica.** Dopo un tocco ignorato si ignorano anche i successivi, finché ciascuno comincia entro 300 ms dalla fine del precedente. Il primo tocco dopo una pausa di almeno 300 ms vale. Senza questa regola un triplo tocco su "Cambia modalità" avvia una serie di rigori, da cui si esce solo finendola o ricaricando la pagina.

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

### Erba
Copre S12 e S13. È un'illustrazione curata (D37): un prato tagliato corto e fitto, di sera. Vale con gli stessi valori per rigori e punizioni e in ogni formato. Tecnica e ordine degli strati sono in architettura §2, "Erba (#60)".

| Valore | Scelta |
|---|---|
| Strisce | `#2E7D46` e `#2A7341`, come nella 1.0.1 |
| Fili chiari | `#6FB95A` e `#57A352`, opacità 0,42 |
| Fili scuri | `#0F4526` e `#17522D`, opacità 0,55 |
| Altezza | 0,055 m, variata a caso da 0,6 a 1,2 volte; minimo 1,2 px |
| Larghezza alla base | 0,011 m; minimo 0,7 px. Ogni filo è un triangolo a punta |
| Distanza tra i fili | 0,021 m; minimo 2 px |
| Inclinazione | La punta si sposta di lato, a caso, fino a ±0,45 volte l'altezza del filo (circa 24°) |
| `sfumatura` | 1: l'opacità cala in proporzione alla scala del suolo |
| Opacità dell'ombra, pallone e giocatori | 0,50 |

Le opacità dei fili valgono dal pallone in giù. Sulla linea di porta ne resta circa il 31% nei rigori e il 26-33% nelle punizioni. Misure dei fili accanto al pallone, calcolate in px:

| | Rigore, 320 × 568 | Rigore, 390 × 844 | Punizione, 320 × 568 | Punizione, 390 × 844 |
|---|---|---|---|---|
| Altezza | 3,6-7,2 | 4,4-8,7 | 3,1-6,1 | 3,7-7,5 |
| Larghezza | 1,2 | 1,5 | 1,0 | 1,2 |
| Distanza | 2,3 | 2,8 | 2,0 | 2,4 |

- **Già misurata.** È la combinazione del prototipo dell'architetto, ombra compresa, provata in 32 scene (quattro formati, rigori e tre zone di punizione, Chromium e WebKit). Se si cambia anche un solo valore si rimisurano S12.3, S12.4 e S13.1-S13.3.
- **I fili non cambiano il verde.** Chiari e scuri si compensano e sono gli stessi su tutte le strisce: a distinguerle resta il colore sotto.
- **Vicino alla porta il prato è quasi liscio.** Dietro il portiere la trama non deve competere con la figura, e lì il margine di contrasto della maglia è il più stretto.
- **Ombra a 0,50.** Con 0,45 i fili scuri la indeboliscono in alcuni punti; così è sempre almeno pari alla 1.0.1.
- **Non si aggiungono** ciuffi, fiori, zone consumate, riflessi, luci da stadio o movimento (D38). Nessun filo copre linee, dischetto, pallone o piedi dei giocatori.

Varianti scartate guardando le schermate:

| Variante | Perché no |
|---|---|
| Fili più marcati (0,60 e 0,80) | Sembra pelliccia; i vuoti scuri disturbano pallone e ombra |
| Fili più lunghi e larghi (0,075 m) | Erba alta, non un campo curato |
| Fili più radi (0,030 m) | Segni isolati su un fondo piatto. Costa meno: è la prima riserva se la preparazione risultasse lenta sull'iPhone |
| Quasi solo chiari (0,60 e 0,30) | Schiarisce il prato e toglie profondità |
| Sfumatura più lenta (0,7) | Più trama dietro portiere e barriera, dove serve calma |

### Porta
Copre S14 e S12, con gli stessi valori per rigori e punizioni e in ogni formato. Formule, tecnica e ordine degli strati sono in architettura §2, "Porta (#62)". La luce viene da sinistra, dall'alto e da davanti.

| Valore | Scelta | Nel prototipo |
|---|---|---|
| Pali e traversa: luce, passaggio, ombra | `#FFFFFF`, `#B9C6D3`, `#7F8FA1` | uguale |
| Quote dello spessore, da sinistra o dall'alto | Luce da 0 a 0,68; passaggio da 0,68 a 0,80; ombra da 0,80 a 1 | **ombra da 0,84** |
| Con esito "Palo": luce, passaggio, ombra | `#FFC53D`, `#D99A1E`, `#A87212`, stesse quote | uguale, quote a parte |
| Ombra dei pali, colore e opacità | `#0A2815`, 0,50 | **opacità 0,40** |
| Ombra dei pali, punta rispetto alla base | 1,4 m a destra e 1,4 m dietro la porta | **0,9 m e 1,3 m** |
| Ombra dei pali, spessore | Quello del palo; sullo schermo almeno 1,5 px | **senza minimo** |
| Rete, colore, opacità e linea | `#AFC1D4`, 0,60, 1 px | uguale |
| Rete a riposo: `caloDietro`, `caloTetto` | 0,30 e 0,07 m | uguale |
| Rete a riposo: `pancia`, `avanti`, `fianchi` | 0,12, 0,15 e 0,10 m | uguale |
| Rigonfiamento: `massimo`, `velocità` | 0,65 m, 3 m/s | uguale |
| Rigonfiamento: `larghezza`, `richiamo` | 0,8 m, 0,62 | uguale |
| Rigonfiamento: `durata`, `fissaggio` | 0,8 s, 0,25 m | uguale |

I quattro valori diversi dal prototipo sono stati misurati nello sviluppo della #62 e confermati: vedi "Se cambia un valore".

- **Pali.** La fascia chiara resta larga quanto nel prototipo, perché solo il bianco arriva a 3:1 sul prato (S14.4). Quella in ombra si allarga a spese del passaggio: da 0,8 a 1 px nel rigore a 390 × 844, da 0,5 a 0,6 px dove il palo è spesso 3 px. Non si scurisce: con un grigio più scuro il bordo destro si confonderebbe con il prato e il palo sembrerebbe più sottile.
- **Con "Palo"** pali e traversa diventano dorati per intero ma restano tondi. La luce è il colore del segnale di prima. La loro ombra a terra non cambia. Il segnale è il cambio di colore di tutta la porta, quindi si riconosce anche dove il palo è largo 3 px: non si schiarisce l'oro e non si allarga la fascia in luce. Come si misura è in sezione 9, "Porta".
- **Ombre dei pali.** Nel prototipo sono spesse meno di 1 px. Dalla zona di sinistra, poi, la loro direzione quasi coincide con quella dello sguardo e il palo le nasconde. A 45° si vedono da tutte e tre le zone. Valori calcolati:

  | Ombra sullo schermo | Larghezza | Altezza |
  |---|---|---|
  | Rigore, 390 × 844 | 53 px | 6 px |
  | Punizione da 25 m e 12 m a sinistra, 320 × 568 | 15 px; nel prototipo 6, in parte dietro il palo | 3 px |
  | Punizione da 18 m e 12 m a sinistra, 320 × 568: caso peggiore | 10 px; nel prototipo circa 1, tutta dietro il palo | 4 px |
  | Punizione da 25 m e 12 m a destra, 320 × 568 | 42 px | 1 px verso l'alto, mentre la linea di porta, vista di lato, scende di circa 2 px: restano separate |

- **Minimo di 1,5 px.** Si misura in perpendicolare alla striscia, sullo schermo, e si divide in parti uguali ai due lati dell'asse. L'asse parte dalla base del palo. L'eventuale eccesso verso chi calcia resta coperto dalla linea di porta, che si disegna dopo. È lo stesso criterio delle linee del campo.
- **Le ombre non sembrano linee del campo:** sono scure, corte, inclinate di 45° sul terreno e finiscono prima del fondo della rete. La traversa non ha ombra, perché sarebbe una riga parallela alla linea di porta.
- **Rete a riposo.** Pende al centro del tetto e rientra nel fondo e nei fianchi; è tesa solo su pali, traversa, terra e spigoli alti dietro. Si riconosce come morbida senza agitare lo sfondo del portiere, quindi non si accentua. È ferma e non ha sostegni disegnati (D39).
- **Rete sul gol.** Le maglie si stringono verso il punto toccato e la rete si allunga verso l'esterno, poi torna a riposo in 0,8 s al massimo, senza oscillare. La spinta cresce con la velocità del pallone: un tiro forte si distingue da uno lento. Dopo una deviazione può vedersi poco, perché il pallone arriva quasi fermo (D43).
- **Non si aggiungono** riflessi, sfumature, nodi delle maglie, ombra della rete o scosse dei pali.

**Se cambia un valore** di pali o ombre si rimisura nei quattro formati, in un rigore e in una punizione da ciascuna zona, in Chromium e WebKit:

| Cambia | Si rimisura |
|---|---|
| Colori o quote delle fasce | S14.1, S14.3, S14.4, anche con "Palo" |
| Opacità, direzione, lunghezza e minimo dell'ombra | S14.2, S12.3, S12.4 e S13.1-S13.3, che leggono il terreno con le ombre |

Non si torna alla direzione dell'ombra del prototipo: dalla zona di sinistra il palo la nasconderebbe. Se cambia un valore della rete si rimisurano S14.5 e S14.9-S14.12.

### Pubblico
Copre S15 e S12, con gli stessi valori per rigori e punizioni e in ogni formato, tranne l'altezza del parapetto. Tecnica, ciclo dei fotogrammi e ordine degli strati sono in architettura §2, "Pubblico (#58)". Tutti i valori sono quelli misurati sul prototipo; **solo il parapetto è nuovo**.

**Aspetto**

| Valore | Scelta |
|---|---|
| Abiti, 10 colori | `#2C3E5C`, `#5C2B33`, `#2E4B3E`, `#4A3A5C`, `#5E4530`, `#3A4854`, `#1E2A3A`, `#55524C`, `#264C58`, `#6A3B34` |
| Pelli | `#A87858`, `#98694A`, `#7C5138`, `#5A3A28` |
| Capelli | `#1C1714`, `#2E2018`, `#4A3322`, `#5A5650`, `#241C1A` |
| Berretti | A circa il 15% degli spettatori, con i colori degli abiti |
| Fondo, tra una persona e l'altra | `#1A2838` |
| Buio verso l'alto | `#0A121C`, opacità da 0,14 in basso a 0,42 in alto, su persone e fondo |
| Ombra sulle figure | `#080E16` sulla metà destra: 0,38 sul busto, 0,28 sul viso. Nessuna luce aggiunta |
| Testa, capelli compresi | 0,25 m di larghezza, 0,30 di altezza |
| Spalle | 0,42-0,48 m |
| Distanza tra i posti | 0,56 m, con scarto a caso fino a 0,08 m di lato e 0,07 in altezza; file alterne sfalsate di mezzo posto |
| Gradino tra le file | 0,50 m in altezza, 0,80 m in profondità |
| Altezza della tribuna | 5 m |
| **Parapetto** | `#22384D`, con il bordo superiore `#3A5068` da 1 px. Alto 0,44 m nei rigori e 0,26 m nelle punizioni sopra l'orizzonte del prato |

**Movimento**

| Valore | Scelta |
|---|---|
| Ondeggiare | 78% degli spettatori, 1,1-1,9 px in tutto, solo di lato, un ciclo ogni 2,4-4,2 s; ognuno con il proprio ritmo |
| Inizio dell'esultanza | Dopo 0,02-0,22 s dalla comparsa dell'esito, diverso per ognuno |
| Braccia alzate | 92% degli spettatori, su in 0,25 s |
| Saltelli | Tutti, da 0 a 0,35 s dopo le braccia; alti 0,16-0,36 m, tra 3,5 e 9 px; uno ogni 0,46-0,64 s |
| Ritmo del disegno | 12 al secondo mentre ondeggia, 20 nell'esultanza |

- **Colori.** Si leggono persone diverse, ma il pubblico resta un fondo scuro: pallone, maglia e porta sono sempre più chiari. Non si schiariscono abiti o visi: la rete è a 2,17 su un minimo di 2.
- **Proporzioni.** Testa e spalle bastano a riconoscere una persona. Non si disegnano occhi, bocche o altri dettagli, che a questa scala sarebbero rumore.
- **Ondeggiamento.** Si avverte senza attirare l'occhio. Non si aumenta: la variazione di luminosità è all'8,9% su un massimo del 10%.
- **Esultanza.** Si riconosce dalla forma, braccia in alto e profilo mosso contro il cielo, e non da luci o colori. Un 8% tiene le braccia abbassate ma saltella: la folla non sembra copiata.
- **Orlo superiore: va bene così.** Il fondo finisce con una linea diritta e l'ultima fila di teste la interrompe appena. Il cielo, più chiaro e azzurro, la stacca (circa 1,5:1): è un confine tranquillo e non serve altro. Nell'esultanza braccia e teste lo superano, ed è il momento in cui il gol si nota di più. Niente tetto, ringhiera, luci o sfumatura.
- **Passaggio al prato: si aggiunge il parapetto.** Nel prototipo le persone sembrano spuntare dall'erba: l'orizzonte taglia la fila più bassa al mento nei rigori e ne lascia solo la cima delle teste, 2-5 px, nelle punizioni. Un muretto semplice spiega il taglio e separa il pubblico dal verde.
  - **Altezza.** Copre per intero la fila tagliata e finisce appena sotto i visi della successiva. Servono due valori perché l'orizzonte è a 1,8 m nei rigori e a 3,0 m nelle punizioni. Sullo schermo è alto circa 9-11 px nei rigori e 5-7 nelle punizioni.
  - **Disegno.** Va da un bordo all'altro della scena, fino all'orizzonte, con il lato alto su un pixel intero. Si disegna nello strato del pubblico, dopo gli spettatori e dopo il buio: i suoi colori restano esatti. Sta quindi dietro a porta, rete e figure e non copre il prato.
  - È fermo, liscio, senza scritte, cartelloni o pannelli. Durante l'esultanza le teste della fila coperta spuntano da dietro: è corretto.
  - Non è una zona vuota della tribuna: S15.1 si controlla sopra il parapetto.
- **Prato dietro la porta: va bene così.** Comincia di netto sotto il parapetto, senza sfumature, ombre della tribuna o pista.
- **Punizioni laterali.** La tribuna resta parallela allo schermo e più bassa che nei rigori, perché la visuale è più alta. Si accetta: sopra il parapetto restano quattro file di teste, e alzarla toglierebbe cielo e aumenterebbe il costo.

**Se cambia un valore** si rimisura nei quattro formati, in un rigore e in una punizione da ciascuna zona, in Chromium e WebKit:

| Cambia | Si rimisura |
|---|---|
| Colori, ombre o buio | S15.3, S15.13-S15.15, S14.4 |
| Proporzioni, posti o altezza | S15.1, S15.13-S15.15, S15.17, S15.19 |
| Ondeggiamento | S15.5, S15.10, S15.15 |
| Esultanza | S15.7, S15.10, S15.13-S15.15, S15.17 |
| Parapetto, quindi anche ora | S15.13-S15.15, S14.4 |

Il parapetto ha una luminanza di 0,037 (0,076 il bordo), sotto lo 0,118 del punto già misurato: i contrasti non dovrebbero peggiorare. La variazione di luminosità invece va misurata, perché cambia la parte mobile di ogni riquadro. Se superasse il 10%, si toglie il parapetto e si torna al prototipo, già misurato: non si ritoccano colori o movimento.

### Scia
**Forma della scia.** È un nastro continuo, largo come il pallone vicino a esso e a punta all'altro capo, anche dopo un rimbalzo. Vale in entrambe le modalità. Sui punti proiettati sullo schermo, dal più vecchio al più recente:
1. si salta ogni punto a meno di 1 px dall'ultimo tenuto, anche se è il più recente: lo copre il pallone. Tra punti così vicini la direzione è casuale;
2. in un punto interno, se la direzione cambia di 60° o meno, i due tratti hanno gli stessi due vertici: a mezza larghezza dal punto, lungo la perpendicolare alla somma delle due direzioni (vettori unitari). Non restano così né fessure né sovrapposizioni;
3. se cambia di oltre 60° è un rimbalzo: ogni tratto finisce con la propria perpendicolare e il cuneo vuoto all'esterno della curva si chiude con il triangolo tra il punto e i due vertici esterni, con l'opacità del tratto più recente. La piccola sovrapposizione all'interno è accettata.

Larghezza, opacità, durata, ordine di profondità e ritaglio attorno al pallone non cambiano. Dove il pallone non è disegnato la scia si interrompe, e i tratti ai lati dell'interruzione non si uniscono.

### Aspetto delle figure
Copre S17.1-S17.12 (#59), con gli stessi valori per rigori e punizioni e in ogni formato. Moduli, passaggi e limiti tecnici sono in architettura §2, "Portiere e barriera: aspetto (#59)". Uomini adulti robusti, disegnati con forme piene, una parte in luce e una in ombra. Niente viso, numeri, scritte, stemmi, pieghe, stringhe, dita o strisce sulla divisa.

I valori sono quelli finali del codice, guardati nelle schermate a 320 e 390 px di larghezza. Le misure sono in "Misure sul codice".

Le figure seguono le capsule della simulazione. Fino allo stacco nessuna parte sporge più di 0,10 m, per non mostrare contatti che non esistono; dopo, il disegno del portiere prosegue da solo (S16). Con proporzioni vere restano due vuoti accettati dall'utente (D62): attorno a chi è al centro a braccia alzate e tra due teste vicine della barriera. Non si riempiono con mani, capelli o corpi più grandi.

**Corporatura**, in metri. Gli arti sono segmenti con le estremità arrotondate; "raggio" è metà dello spessore.

| Parte | Portiere | Giocatori |
|---|---|---|
| Testa con i capelli, altezza × larghezza | 0,32 × 0,26, ovale | 0,268 × 0,236, ovale |
| Collo, larghezza | 0,16 | 0,16 |
| Spalle; vita; fianchi, larghezza del busto | 0,50; 0,44; 0,46 | 0,50; 0,47; 0,46 |
| Braccio, raggio a spalla; gomito; polso | 0,075; 0,070; 0,060 | 0,060; 0,056; 0,050 |
| Manica | Lunga, fino al guanto | Corta: 55% del tratto spalla-gomito, raggio 0,077 |
| Mano, raggio | Guanto: 0,07 + 0,01 · `posa`, cioè 0,08 a braccia tese | 0,06 |
| Coscia, raggio, orlo compreso | 0,125 | 0,125 |
| Pantaloncini, dal bacino a | 72% del tratto anca-ginocchio | 72% |
| Ginocchio nudo, raggio | 0,10 | 0,10 |
| Calzettone, raggio in alto; alla caviglia | 0,110; 0,085 | 0,105; 0,080 |
| Scarpa, altezza | 0,09 | 0,08 |
| Scarpa, dal centro del piede verso l'interno; l'esterno | 0,08; 0,09 | 0,075; 0,085 |

- **Busto.** È un poligono tra anche (quota 0) e spalle (quota 1): fianchi a 0, vita a 0,35, quasi tutta la larghezza a 0,75, spalle piene a 0,93. Sopra si chiude verso il collo: ±0,18 m a 0,04 m sopra le spalle e ±0,07 a 0,08. Lo scollo è questo bordo, senza colletto.
- **Mano e guanto.** Un segmento lungo 0,06 m tra i due centri, più il raggio. Sono orientati come il corpo, non come l'avambraccio, che nel tuffo si gira di colpo. Il guanto si apre lungo tutto il tuffo e non insieme alle braccia, che salgono nella prima metà: così è ancora piccolo quando passa accanto al viso.
- **Pantaloncini.** L'orlo è un taglio netto: tondo coprirebbe il ginocchio.
- **Calzettone.** Parte, tondo, al 28% del tratto ginocchio-caviglia: sopra si vede il ginocchio nudo. Finisce con un taglio netto in cima alla scarpa, che resta scoperta.
- **Capelli.** Sono la parte alta dell'ovale, senza volume in più. `taglio` è la distanza tra cima e attaccatura al centro della fronte, in quota dell'altezza della testa. L'attaccatura è un arco: scende di `0,25 · u²`, dove `u` va da 0 al centro a 1 al lato della testa.

**Tinte**

| Materiale | Portiere: luce, ombra | Giocatori: luce, ombra |
|---|---|---|
| Maglia | `#FFC53D`, `#E0A21F` | `#22354C`, `#14202E` |
| Calzettoni | come la maglia | come la maglia |
| Pantaloncini | `#22354C`, `#14202E` | `#566B80`, `#43566A` |
| Scarpe | `#2B3A4B`, `#1A2533` | `#8C9BAB`, `#6E7D8E` |
| Guanti | `#7DD3F5`, `#66C4EA` | - |
| Pelle | `#FFD9B8`, `#E3B08A` | Vedi "Figura dei giocatori" |
| Capelli | `#4A2E1C`, `#33200F`; `taglio` 0,32 | Vedi "Figura dei giocatori" |

- **Colori di prima.** Il giallo in luce non si scurisce: sul prato ha 3:1 di misura. Nella barriera il blu di prima, `#14202E`, è la parte in ombra; la luce è un blu poco più chiaro, altrimenti il volume non si vedrebbe.
- **Guanti.** L'ombra è appena più scura perché anche lei deve restare sopra 3:1 contro il pubblico; quella del prototipo, `#55B4DB`, scende a 2,7.
- **Scarpe della barriera** grigie: staccano dai calzettoni scuri e non sono bianche come il pallone.

**Ombra.** Ogni pezzo ha una fascia più scura dal lato opposto alla luce, che arriva da sinistra e un po' dall'alto: direzione (−0,90; 0,44) nel piano della figura. È parallela all'asse del pezzo e larga `0,375 · k` della sua larghezza, dove `k` è quanto l'asse è di traverso alla luce, da 0 a 1. In piedi è circa il 34%, quindi due terzi della maglia restano in luce. Nel tuffo si stringe fino a sparire e ricompare dall'altra parte, senza scatti. Nessuna sfumatura, riflesso o ombra portata tra le parti.

**Bordi**

| Bordo | Colore | Spessore visibile |
|---|---|---|
| Portiere, corpo | `#14202E` | 1,2 px |
| **Portiere, testa** (viso e capelli, collo escluso) | `#F4F6F8` | 1,5 px |
| Giocatori, tutta la figura | `#F4F6F8` | 1,5 px, tutti all'esterno; prima 2 px, di cui 1 all'esterno |
| Linee interne del portiere: maglia, calzettoni, viso | `#8A6410` | 1 px, metà coperto dal riempimento |
| Linee interne del portiere: attorno ai guanti | `#14202E` | 1 px, metà coperto dal riempimento |
| Linee interne dei giocatori: maglia, pantaloncini senza il bacino, calzettoni | `#5A7390` | 1 px, metà coperto dal riempimento |

- **Testa del portiere: filo chiaro.** Capelli e bordo scuri si perdono contro pubblico e parapetto. Il filo chiaro gira attorno a tutta la testa, quindi si stacca ovunque, ed è lo stesso segno già usato per la barriera. I capelli molto chiari sono scartati: si confonderebbero con il viso.
- **Ordine dei bordi:** segnale dell'esito, bordo scuro del corpo, filo chiaro della testa, poi i riempimenti con le linee interne. Dove la testa sta davanti a maglia o maniche il filo è coperto e la separa la linea interna.
- Le linee interne si disegnano subito prima del riempimento del loro pezzo: dividono braccio e busto, le due gambe, viso e maglia. Tra due giocatori vicini passa il bordo chiaro di quello davanti.
- **Portiere:** le linee marroni di maglia e calzettoni coprono 0,5 px del bordo scuro da 1,2. Si accetta: ne restano 0,7 px e nelle schermate il contorno è continuo. La linea del viso sta solo dove la testa copre altri pezzi.
- **Giocatori:** le linee restano dentro la figura e non assottigliano il bordo chiaro. Attorno al bacino non ce n'è: sembrerebbe una cintura.
- **Segnali di S12.5.** "Parata" è `#FFFFFF` e "Barriera" `#FFC53D`: 3 px visibili **oltre** il bordo della figura, sullo stesso tracciato, testa compresa. Attorno alla testa del portiere filo chiaro e bianco si uniscono: è voluto. Colore, spessore e momento non cambiano.

**Misure sul codice** (S17.6, S17.7), fatte dallo sviluppatore:

| Posa | Sagoma coperta | Minimo |
|---|---|---|
| In piedi | 92,1% | 91,9 |
| Piegato | 86,2% | 85,7 |
| Tuffo | 91,8-93,0% | 90,5-91,7, secondo inclinazione e posa |
| Al centro, a metà movimento | 87,4% | 80 |
| Al centro, braccia alzate | 74,6% | 65 |
| Giocatori 1, 2, 3, 4 | 83,4; 81,5; 82,9; 81,1% | 80,6 |

La sporgenza massima è 0,082 m, da piegato; in piedi è 0,069. Il limite è 0,10.

In piedi e piegato il margine è di mezzo punto o meno: maniche, vita, pantaloncini e calzettoni non si assottigliano senza rimisurare. Se una modifica futura scende sotto un minimo, è una domanda per il designer: non si allargano le teste, non si scurisce la maglia e non si toccano le soglie.

**Per la #69.** In piedi nessuna parte sporge oltre 0,07 m (misurato 0,069), così il movimento sul posto ha spazio entro gli 0,10. Bordi, tinte e ombre non dipendono dalla posa ferma.

### Figura del portiere [P]
La stessa costruzione vale in piedi, piegato, nel tuffo e al centro, fino allo stacco. Le pose successive sono in "Caduta, presa e rialzata" e partono da qui. Lo scheletro segue l'asse della capsula, da `da` (piedi) ad `a` (testa o mani); la corporatura è quella di "Aspetto delle figure". Due valori arrivano dalla simulazione:
- `posa` va da 0 a 1 (posizione finale) nei primi 0,2 s del tuffo;
- `q = preparazione` va da 0 (in piedi) a 1 (piegato) e nel tuffo torna a 0.

Misure in metri, `s` è la distanza dalla base lungo l'asse:

```
cosθ   = (a.y − da.y) / |a − da|
taglio = cosθ > 0 ? max(0, raggio − da.y / cosθ) : 0     la figura non scende sotto terra
base   = da, arretrata di raggio − taglio
L      = |a − da| + 2 · raggio − taglio                  base → punta della capsula
H      = L − 0,45 · posa                                 base → cima della testa
p      = min(1, 2 · posa)                                salita delle braccia, finita in 0,1 s
c      = max(0, (raggio − 0,20) / 0,10)                  0 di norma, 1 al centro a braccia alzate
arco   = 0,076 · sin(π · p²)                             quanto le mani girano al largo del viso
```

| Punto dello scheletro | Lungo l'asse | Di lato |
|---|---|---|
| Piedi | 0 | ±(0,105 + 0,065 q + 0,075 c) |
| Ginocchia | 0,54 · anche | ±(0,11 + 0,55 · (piede − 0,105)) |
| Anche | 0,49 H − 0,14 q | ±(0,10 + 0,03 c) |
| Spalle, attacco del braccio | 0,81 H | ±(0,194 + 0,05 c) |
| Testa, cima | H | sull'asse |
| Mani | da (0,49 + 0,13 q) H, `p = 0`, a L − raggio + 0,10, `p = 1` | da ±(raggio − 0,005) a ±(raggio − 0,08 − 0,10 c), più `arco` |
| Gomiti | a metà tra spalla e mano | sulla retta; al centro 0,12 c in fuori quando `posa > 0` |

- Al centro il busto si allarga con le spalle: per lato 0,05 c alle spalle, 0,04 c alla vita e 0,03 c ai fianchi.
- **Mani lungo il corpo.** Quota e scostamento stanno in `maniLungoIlCorpo`, che legge anche il movimento: `MANO_AI_FIANCHI` 0,49, `MANI_PRONTE` 0,13, `SPORGENZA_MANI` −0,005, più `arco`. Si rilanciano i test di S16.2. I due termini della sola figura, +0,10 p lungo l'asse e −0,10 c · p di lato, si sommano anche alle mani libere: così allo stacco non c'è salto.
- **Mani a metà tuffo.** Tra 0,4 e 0,8 di `p` i guanti passano **accanto** alla testa, a 0,20-0,22 m dall'asse, e solo dopo si riuniscono oltre la cima. Con `arco` a 0,07 e il guanto già aperto coprivano il viso di 1,2 cm, contro 1 ammesso. La sporgenza resta sotto quella da piegato, 0,082 m. `arco` parte e arriva a zero, quindi non aggiunge scatti.
- **Guanti tesi.** Le due mani restano distinte, con circa 0,08 m tra l'una e l'altra: niente blocco unico con la linea in mezzo. Lo stesso vale al centro, dove chiudono il varco sopra la testa.
- Ordine di disegno: gambe, collo, braccia, pantaloncini, busto, testa, guanti. In ogni gamba: pelle, calzettone, scarpa, pantaloncino.
- Lo spazio vuoto, anche tra i piedi, è sempre più piccolo del pallone.

Misure che ne risultano:

| | In piedi | Piegato | Tuffo laterale | Al centro |
|---|---|---|---|---|
| L | 2,10 | 1,86 | 2,60 | 2,60 |
| H | 2,10 | 1,86 | 2,15 | 2,15 |
| Larghezza massima | 0,54 alle maniche | 0,54; 0,52 ai piedi | 0,54 | circa 0,74 ai gomiti |
| Anche | 1,03 | 0,77 | 1,05 | 1,05 |
| Varco tra le scarpe | 0,05 | 0,18 | 0,05 | 0,20 |
| Centro dei guanti | ai fianchi, a 1,03 | davanti al busto, a 1,15 | a 2,50, oltre la testa | a 2,40, sopra la testa |

Vicino a terra la simulazione accorcia la capsula del tuffo: L e H si accorciano con lei e i guanti restano in punta.

**Preparazione e tuffo a tempo** (D26, architettura §5). Vale per rigori e punizioni.

1. **In piedi** per 1-4 fotogrammi dopo il calcio: non sembra anticipare il tiro.
2. **Si piega** in 0,15 s. La testa scende di 0,24 m, le ginocchia si piegano (le gambe si accorciano, il busto no) e i piedi si aprono di 0,06 m per parte: è il "piccolo passo". Le mani salgono di 0,12 m mentre il corpo scende: sono pronte. Tutto è simmetrico e dipende solo da `q`: nessun lato è favorito.
3. **Aspetta piegato, fermo**, anche per più di 1 s nelle punizioni lente. È la posizione di guardia di un portiere vero; intanto si muovono pallone e barriera. Un'oscillazione continua attirerebbe l'occhio e potrebbe sembrare una finta.
4. **Si tuffa.** Mentre `posa` sale, `q` scende: gambe che si distendono, piedi che si riuniscono e braccia che salgono sono un solo movimento, senza scatti. Le braccia finiscono in 0,1 s. Vale anche per chi resta al centro: si rialza e alza le braccia, senza ripassare dalla posa in piedi con le mani ai fianchi.

- **Leggibilità.** Il corpo si abbassa di circa 9 px nel rigore a 360 px di larghezza e di 5 px nel caso peggiore delle punizioni (320 × 568, 25 m, 12 m di lato). In quest'ultimo il varco tra i piedi è di circa 4 px, 2 al netto dei bordi: gambe aperte e corpo più basso si leggono insieme.
- **Tiri forti.** La piega può essere parziale o durare meno di un fotogramma. Il tuffo parte da lì; la preparazione non si allunga nel disegno.
- La velocità massima del corpo è 6 m/s, cioè circa 4 px per fotogramma a 60 Hz.
- Fino allo stacco, nessun ritardo o ammorbidimento solo grafico: la figura si staccherebbe dalla capsula e mostrerebbe contatti falsi.

Sono valori calcolati, da confermare sul telefono. Se nelle punizioni lente il portiere sembrasse bloccato, il rimedio previsto, in una card a parte, è un movimento delle sole mani lungo il corpo: 0,10 m in su e ritorno ogni 0,6 s, in funzione del solo tempo, assente con il movimento ridotto e fermo dopo l'esito.

### Caduta, presa e rialzata
Copre S16 (#66), con gli stessi valori per rigori e punizioni. Cambia solo il disegno, dallo stacco in poi. Leggi del moto, classificazione tra presa e respinta e moduli sono in architettura §2, "Tuffo, presa e rialzata (#66)". Qui ci sono pose e movimento; corporatura, tinte e bordi sono in "Aspetto delle figure" e valgono in ogni posa.

**Valori**

Il primo prototipo è quello precedente a queste scelte; il secondo le contiene, tranne il ripasso dell'ombra, provato a 0,54.

| Valore | Scelta | Primo prototipo |
|---|---|---|
| Gravità della caduta | 11 m/s² | uguale |
| Frenata di lato | 0,45 s | uguale |
| Scivolata a terra | al massimo 0,45 m | uguale |
| Rimbalzo | uno solo, `(0,12 · v)² / 2g`: circa 0,03 m | uguale |
| Pausa a terra | 0,15 s | uguale |
| Rialzata | 0,70 s, mai sotto 0,42 | uguale |
| Spostamento nel rialzarsi | 0,35 m verso i piedi | uguale |
| Gambe raccolte | più corte di 0,40 m | uguale |
| Sporgenza delle ginocchia | quella del prototipo per `\|sin θ\|`, con `θ` inclinazione del corpo dalla verticale | **sempre intera** |
| Posa d'appoggio, senza pallone | una mano a terra, 0,20 m oltre la spalla, dal lato della caduta; l'altra lungo il corpo, **braccio diritto** | **entrambi i gomiti piegati** |
| Pallone al petto | a 0,62 dell'altezza, sull'asse, davanti alla maglia | uguale |
| Mani sul pallone | ai due lati, a 0,12 m dal centro del pallone, in 0,30 s | uguale |
| Gomiti con il pallone | sporgono al massimo di 0,16 m dalla retta tra spalla e mano | **fino a 0,27 m** |
| Avambracci con il pallone | davanti al busto | **dietro** |
| Guanti | `#7DD3F5` | **bianchi** |
| Raccolta da terra, tempi | giù in 0,25 s, su in 0,50 s; il pallone sale da 0,27 s | uguale |
| Raccolta da terra, posa | chinato in avanti, alto 1,08 m | **accovacciato, alto 1,40 m** |
| Chi resta in piedi | braccia abbassate, o pallone al petto, in 0,40 s | uguale |
| Ombra, colore e opacità | `#0B2A16`, 0,40 | **0,35** |
| Ombra, semilarghezza | mezza lunghezza del corpo vista dall'alto + raggio della capsula + 0,10 m | **senza 0,10 m** |
| Ombra, profondità | 0,60 m; sullo schermo almeno 6 px | **0,44 m, senza minimo** |
| Ombra del pallone dentro quella del portiere | ripassata con opacità 0,60 | **nessun ripasso** |
| Scritta dopo una presa | 0,35 s dopo il tocco che la decide, o all'esito simulato se viene prima | **all'esito simulato** |

- **Il movimento della caduta non si tocca.** I valori sono già misurati e a vista funzionano: il portiere cade subito, si appoggia, si rialza. La gravità non può scendere, perché dopo "Barriera" S16.1 non ha margine. Rimbalzo e scivolata sono piccoli: un corpo pesa e non rotola.
- **Guanti azzurri.** Bianchi accanto al pallone bianco formano una macchia unica di tre cerchi. L'azzurro si stacca dal pallone e dalla maglia per la tinta, e il bordo scuro separa le forme anche per chi distingue male i colori. Deve restare chiaro, perché i guanti si vedono anche contro il pubblico (S15.13). Valgono sempre, anche in mira: un cambio di colore al tocco sembrerebbe un segnale.
- **Il pallone si disegna per ultimo,** davanti a guanti, braccia e maglia: è scoperto per intero. Alle misure più piccole, dove ha il diametro minimo di 8 px, può coprire quasi tutti i guanti. Si accetta: conta il pallone, e le braccia che vi convergono dicono che è tenuto.

**Pose chiave**

Sono i punti di passaggio di un movimento continuo. Quote in metri dal suolo, con la figura in piedi alta 2,10.

| Posa | Quando | Corpo | Braccia e mani | Gambe |
|---|---|---|---|---|
| 1. In volo | Allo stacco | Quello simulato, stessa velocità | Tese oltre la testa | Tese, unite |
| 2. In caduta | Fino a terra, 0,8 s al massimo | Si inclina verso l'orizzontale | Senza pallone restano tese, più corte vicino al palo. Con il pallone si richiudono in 0,30 s | Tese, unite |
| 3. A terra | 0,15 s, più il rimbalzo | Orizzontale su un fianco, asse a 0,20 | Senza pallone tese in avanti. Con il pallone, strette attorno a lui | Tese, unite |
| 4. Appoggio | Tra un quarto e metà della rialzata | Busto sollevato, testa più alta del bacino | Una mano a terra, l'altra lungo il corpo. Con il pallone, entrambe su di lui: si alza con le sole gambe | Ginocchia piegate, piedi sotto il bacino |
| 5. Si raddrizza | Seconda metà della rialzata | Torna verticale | La mano lascia terra e scende al fianco | Si distendono, una accanto all'altra |
| 6. In piedi | Fino al nuovo tiro | Come in mira | Ai fianchi | Come in mira |
| 7. In piedi con il pallone | Fino al nuovo tiro | Come in mira | Mani ai lati del pallone, gomiti vicini al corpo | Come in mira |
| 8. Chinato | Raccolta, a 0,25 s | Piegato in avanti dal bacino, visto da davanti | Tese verso terra, mani ai lati del pallone | Quasi diritte, piedi aperti |

**Ginocchia (pose 4 e 5).** Di fianco le ginocchia sporgono; quando il corpo è verticale puntano verso chi guarda, quindi di lato non sporgono. Con `θ = 0` le gambe sono quelle in piedi, solo più corte. Così si toglie l'aspetto a gambe arcuate del prototipo alla fine della rialzata. Quando le gambe cominciano a piegarsi e quando finiscono di distendersi, la forma coincide con quella tesa: nessun cambio improvviso di contorno.

**Chinato (posa 8).** Nel primo prototipo il busto resta alto e diritto e le gambe si aprono di lato: sembra seduto. Un portiere raccoglie un rasoterra piegandosi in avanti. Visto da davanti il busto si accorcia, la testa scende davanti alle spalle e le gambe restano quasi diritte. Misure con piega completa:

| Parte | Quota | Di lato |
|---|---|---|
| Piedi e ginocchia, come da piegato (`q = 1`) | piedi a 0, ginocchia a 0,32 | piedi larghi 0,52, varco di 0,18 |
| Anche | 0,60 | ±0,10 |
| Spalle | 0,86 | ±0,194 |
| Testa, davanti al busto | centro a 0,92, cima a 1,08 | sull'asse |
| Braccia, davanti a gambe e busto | dalla spalla alla mano, diritte | dalla spalla al pallone |
| Mani | alla quota del pallone | ai lati del pallone |

- Un valore `chinato`, da 0 a 1, porta ogni misura da quella che ha in quel momento a quella della tabella e ritorno. È distinto da `raccolta`, che piega le gambe di chi si rialza.
- La capsula del disegno si accorcia con la figura: cima a 1,08 m, misurata sul secondo prototipo.
- La testa scende di circa 1,07 m in 0,25 s, cioè al massimo 0,11 m per fotogramma a 60 Hz (calcolato), sotto il limite di 0,15.
- Il pallone fermato addosso a chi è rimasto al centro si prende allo stesso modo se è a terra o basso; se è già all'altezza del busto va al petto senza chinarsi.

**Ordine di disegno.** Senza pallone resta quello di "Figura del portiere". Con il pallone: gambe, pantaloncini, busto, collo, braccia, testa, guanti, pallone. Il cambio avviene a metà del movimento delle mani, dove non si nota.

**Ombra.** Serve a far capire quanto il corpo è staccato da terra. Nel primo prototipo è alta circa 2 px ed è quasi tutta coperta dalla linea di porta.
- È centrata sotto il corpo, a `z = 0`, e segue il disegno, non la simulazione. Il minimo di 6 px si misura in perpendicolare alla linea di porta, come per le linee.
- **La linea di porta si vede sopra l'ombra** e resta `#FFFFFF`, come sopra le ombre dei pali. Si ottiene ritagliando l'ombra attorno alla linea, che è già nel terreno: l'effetto è lo stesso e i bordi della linea non cambiano. Ombra del pallone, figure e pallone stanno sopra entrambe.
- In mira spunta ai lati dei piedi: è ferma, uguale a ogni tiro e non dà indizi. Nel tuffo si allunga con il corpo. Conta soprattutto in volo: a terra e in piedi la coprono quasi tutta il corpo e il bordo bianco, e va bene.
- È più chiara di quella del pallone (0,50), che deve restare la più evidente.
- **Dove le due ombre si sovrappongono** quella del pallone si ripassa con lo stesso colore e opacità **0,60**, solo dentro l'ellisse del portiere e con lo stesso ritaglio attorno alla linea. Fuori non cambia. Senza ripasso il contrasto è 1,36, e schiarire l'ombra del portiere non basta: 1,39 con 0,35 e 1,43 con 0,30. Contrasti calcolati sul prato senza fili:

  | Ripasso | Striscia scura, minimo 1,580 | Striscia chiara, minimo 1,659 |
  |---|---|---|
  | 0,54 | 1,58, senza margine | 1,69 |
  | **0,60** | **1,61** | **1,72** |

  Lo 0,54 provato dall'architetto coincide con il minimo: basterebbero i fili d'erba o un arrotondamento a scendere sotto. Lo 0,60 **va misurato sui pixel**.

**Resa delle pose (#59).** Le otto pose, i tempi e i dati che le guidano non cambiano; la figura è sempre quella di "Aspetto delle figure", con le stesse misure e tinte.

| Pose | Che cosa si deve vedere |
|---|---|
| 1, 2. In volo, in caduta | Braccia accanto alla testa, viso scoperto, due guanti distinti in punta. Capelli dalla parte della cima: la testa ruota con il corpo. L'ombra sulla divisa si sposta con continuità |
| 3. A terra | Gambe unite ma divise dalla linea interna; ginocchia nude e scarpe riconoscibili. Con il pallone, guanti ai suoi lati |
| 4, 5. Appoggio, si raddrizza | Coscia, ginocchio e calzettone formano due segmenti distinti. **Le scarpe poggiano a terra:** una caviglia che finirebbe sotto il prato si alza quanto basta, in proporzione a `raccolta` fino a 0,25 e poi per intero. Nel prototipo il piede veniva tagliato e diventava una punta |
| 6, 7. In piedi, con o senza pallone | Come in mira. Con il pallone, avambracci e guanti davanti alla maglia, viso scoperto |
| 8. Chinato | Testa davanti al busto, con i capelli in alto e il viso in basso; la linea interna separa viso e maglia |

- **Gambe raccolte.** Con `raccolta` anche, spalle, testa e mani lungo il corpo scendono tutte di `0,40 · raccolta`, a partire dalle quote di chi è disteso. Le ginocchia sporgono di lato di `0,8 · |sin θ| · √((0,49 H / 2)² − (anche / 2)²)`, con `H` da disteso; i piedi di metà.
- Con il corpo verticale le ginocchia restano entro i 0,52 m dei piedi da piegato.
- Quando chi è al centro abbassa le braccia per raccogliere, i guanti possono passare per un istante davanti a spalle e viso: li guida il movimento della #66, che non cambia. Si accetta.
- A terra con il pallone, il gomito dal lato del prato è tagliato alla quota del suolo: il braccio di sotto si vede poco e sembra schiacciato dal corpo. Si accetta, perché pallone e guanti restano visibili.
- In appoggio poggia la gamba di sotto; quella di sopra può essere ancora sollevata, finché il corpo non si raddrizza.
- Restano: pallone davanti a tutto con il suo bordo da 1,5 px, guanti distinti dal pallone.

**Misurato sul secondo prototipo** (architettura §2 e §8):

| Che cosa | Misura | Limite |
|---|---|---|
| Portiere chinato, cima della testa | 1,08 m | 1,08 m |
| Mani, spostamento massimo per fotogramma | 0,219 m | 0,25 m (S16.2) |
| Guanti contro il pubblico, 16 scene, Chromium e WebKit | S15.13 verde | 3:1 |
| Bordo del pallone tenuto contro la maglia, quattro formati, Chromium e WebKit | 10,4:1 | 3:1 (S16.14) |

Anche i fotogrammi confermano pose, ginocchia, gomiti e guanti: chinato si legge come chinato, il pallone si vede sempre e in volo l'ombra mostra il distacco da terra.

**Resta da misurare nello sviluppo**, nei quattro formati, in un rigore e in una punizione da ciascuna zona, in Chromium e WebKit:

| Che cosa | Criterio |
|---|---|
| Ombra del pallone dentro quella del portiere, con il ripasso a 0,60 | S12.4 |
| Fluidità sul codice finale: il margine minore è nella respinta su punizione, 95,9% su un minimo di 95 | S12.7, S16.23 |

Tutti gli altri criteri di S16 si verificano sul codice con i controlli della sezione 11.

### Figura dei giocatori
Ogni giocatore è disegnato nel piano della barriera, a partire dai suoi piedi in `Istantanea.barriera`, rivolto verso chi calcia. La direzione di lato è quella dal primo all'ultimo giocatore. Corporatura, divisa e bordi sono in "Aspetto delle figure". Misure in metri per chi è alto 1,80; per gli altri le quote dello scheletro si moltiplicano per `altezza / 1,80`, le larghezze e la testa no:

| Punto dello scheletro | Altezza | Di lato |
|---|---|---|
| Piedi | 0 | ±0,125 |
| Ginocchia | 0,48 | ±0,115 |
| Anche | 0,88 | ±0,095 |
| Spalle, attacco del braccio | 1,45 | ±0,198 |
| Gomiti | 1,13 | ±0,225 |
| Mani, unite davanti al bacino | 0,88 | ±0,035 |
| Testa, cima | l'altezza del giocatore | sull'asse |

**I quattro giocatori**, per posto da sinistra (S17.5). Nelle barriere da tre ci sono i primi tre. Sono sempre gli stessi:

| Posto | Altezza | Pelle: luce, ombra | Capelli: luce, ombra | `taglio` |
|---|---|---|---|---|
| 1 | 1,80 | Chiara `#F0C3A0`, `#D0A380` | Bruni `#2A1D16`, `#1A110C` | 0,32 |
| 2 | 1,76 | Molto chiara `#FFD9B8`, `#E3B08A` | Biondo scuro `#A87A3C`, `#86602C` | 0,38, più lunghi |
| 3 | 1,79 | Scura `#8A5A3C`, `#6E452C` | Neri `#14100E`, `#0A0807` | 0,26, molto corti |
| 4 | 1,75 | Olivastra `#D9A47C`, `#B9855F` | Castano ramato `#6B3F24`, `#4E2C18` | 0,34 |

- Ogni coppia differisce almeno per colore dei capelli e carnagione: si riconoscono anche dove l'altezza cambia di 1 px. Le altezze alternate evitano una fila tutta uguale.
- Ordine di disegno: gambe, pantaloncini, busto, collo, braccia, testa, mani. Avambracci e mani, di pelle, formano una V sulla maglia scura: non serve altro contorno.
- Il bordo chiaro gira attorno a tutta la figura, anche tra le gambe, e separa i giocatori vicini, che si toccano.
- **Tra due teste** si vede lo sfondo, largo circa 0,27 m: è voluto (D62).
- **Salto.** La figura sale e scende tutta insieme, senza piegarsi: sono i piedi della simulazione a muoverla. A 360 px di larghezza il salto vale circa 16-26 px e il pallone, a quella distanza, 11: il varco sotto i piedi si vede. L'ombra ferma a terra rende evidente il distacco.
- Ogni giocatore si ordina in profondità da solo rispetto al pallone, che può passargli davanti, sopra, sotto o dietro. Un pallone basso oltre la barriera può restare coperto: è corretto.
- **Portiere dietro la barriera.** Quando si tuffa da quel lato può restare in buona parte coperto. Si accetta: le profondità sono giuste, prima del tiro è scoperto per intero e l'esito lo dice il riquadro. Una barriera trasparente o una visuale più alta toglierebbero l'ostacolo che il giocatore deve valutare.
- **Pallone che cade davanti ai giocatori.** Se si ferma in aria contro la barriera dal lato di chi calcia, scende davanti ai corpi fino ai loro piedi. Si accetta: è davvero più vicino a chi guarda, e scostarlo mostrerebbe un movimento che la simulazione non ha fatto.
- **Un giocatore che finisce sul pallone** lo sposta fino a 7,3 cm in un passo. Lo spostamento è quasi tutto in profondità, perché la spinta è perpendicolare alla barriera: di lato sono circa 1,5 cm, meno di 1 px. Non serve alcun ammorbidimento, che staccherebbe il disegno dalla simulazione.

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

## 7. Esito [P, tranne "Barriera"]

Riquadro nella scena, sul prato davanti alla porta: 16 px dai lati, 12 px sopra il pannello, alto 104. Non copre porta, portiere o barriera. Fondo `#0E1B2A`, raggio 16, spazio interno 12.

A sinistra un quadrato 56 × 56, raggio 12, con icona `#0E1B2A`; a destra titolo 28 grassetto bianco e frase 16 `#C5D3E0`, al massimo su due righe.

| Esito | Titolo | Frase | Icona | Fondo icona | Segnale nella scena |
|---|---|---|---|---|---|
| Gol | "Gol!" | "Il pallone è in rete." | Pallone dentro la porta | `#5BE38A` | La rete si gonfia dove il pallone la tocca e torna a riposo in 0,8 s al massimo; se il pallone non ci arriva, resta ferma. Il pubblico alza le braccia e saltella fino al nuovo tiro o alla fine serie |
| Parata, respinta | "Parata" | "Il portiere ha deviato il pallone." | Guanto aperto | `#FFC53D` | Bordo bianco da 3 px sul portiere |
| Parata, presa | "Parata" | "Il portiere ha bloccato il pallone." | Guanto aperto, la stessa | `#FFC53D` | Lo stesso bordo, e il pallone resta tra le mani del portiere |
| Palo | "Palo" | "Il pallone ha colpito il palo o la traversa." | Angolo della porta con lampo | `#FFFFFF` | Pali e traversa dorati: luce `#FFC53D`, passaggio `#D99A1E`, ombra `#A87212`. La rete resta ferma |
| Barriera | "Barriera" | "La barriera ha deviato il pallone." | Tre sagome affiancate | `#FF9F5A` | Bordo `#FFC53D` da 3 px dietro a tutti i giocatori, all'esterno di quello chiaro. Segue la sagoma di ciascuno: si vede anche tra le teste e tra le gambe, ed è voluto |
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

- Il pubblico reagisce solo al gol, e mai prima del riquadro: così l'esultanza è un segnale chiaro e non anticipa l'esito. È un rinforzo: il gol si capisce anche senza, da pallone, titolo, frase e icona.
- Il riquadro compare insieme a `data-esito`, con una dissolvenza di 150 ms.
- **Istante dopo una presa.** Il riquadro compare 0,35 s dopo il tocco che la decide: le mani si chiudono sul pallone in 0,25-0,30 s, quindi la scritta conferma ciò che si è appena visto. Se la simulazione finisce prima, compare in quel momento. Con ogni altro esito, respinta compresa, resta alla fine della simulazione. Punteggio, bordo bianco e attesa di S7.6 partono insieme al riquadro.
- **Bordo sul portiere.** Sta dietro alla figura, 3 px oltre il suo bordo, e ne segue la sagoma in ogni posa, testa, braccia e gambe piegate comprese. Non circonda il pallone tenuto, che è davanti e ha il suo bordo scuro.
- La frase della presa sta al massimo su due righe a 320 px di larghezza, come le altre.
- Pallone, giocatori della barriera e portiere completano il movimento come in "Fine del tiro" (sezione 4).
- Il riquadro resta per tutta l'attesa di S7.6 e sparisce quando si prepara il tiro successivo. Dopo il quinto tiro, allo stesso momento compare la fine serie.
- `#FF9F5A` è il fondo definitivo di "Barriera", in `stile.css` con gli altri: senza, l'icona scura resterebbe sul riquadro scuro e non si vede.
- `data-esito` contiene il valore del tipo `Esito` ("Gol"); il punto esclamativo è solo nel titolo.

## 8. Altre schermate

### Scelta della modalità
Fondo `#0E1B2A`, tutto in colonna:
- in alto, a 32 px: titolo "Punizioni e rigori", definitivo (D22), 32, grassetto, bianco;
- al centro, nello spazio che resta: disegno di porta e pallone, decorativo, nascosto alle tecnologie assistive, alto al massimo 200. È l'unico elemento che si riduce se manca spazio;
- in basso: domanda "Cosa vuoi calciare?" (20, `#FFFFFF`), spazio 16, due pulsanti a tutta larghezza alti 112 separati da 16, margine inferiore 24 + area sicura.

| Pulsante | Titolo (24, grassetto) | Descrizione (16) |
|---|---|---|
| Primo | "Punizioni" | "Da 18 a 25 metri, con barriera e portiere" |
| Secondo | "Rigori" | "Dal dischetto, contro il portiere" |

Hanno lo stesso peso visivo: fondo `#1B2E42`, bordo `#FFC53D` da 2 px, raggio 16, testi bianco e `#C5D3E0`. Alla pressione il fondo diventa `#2A435C`. Titolo e descrizione sono allineati a sinistra, con spazio interno 16; la descrizione può andare su due righe. A 360 × 640 i pulsanti stanno a y 376-488 e 504-616, a 320 × 568 a y 304-416 e 432-544. Tutta la schermata si vede senza scorrere.

- **Spazio vuoto a 390 × 844.** Si accetta: i pulsanti restano in basso, vicino al pollice, e lo spazio in più va attorno al disegno. Con le barre del browser visibili l'altezza utile è minore e il vuoto si riduce. Ingrandire il disegno servirebbe a poco, perché lo limita la larghezza.
- **Testo ingrandito.** I testi stanno nei pulsanti fino al 130%, come nel riquadro dell'esito, anche a 320 × 568. Al 200% escono dal bordo: si accetta, perché i due pulsanti restano visibili e toccabili. Farli crescere spingerebbe "Rigori" fuori dallo schermo o richiederebbe lo scorrimento, che la schermata esclude. È un limite noto.

**Numero di versione** (S11, D34). Una riga sotto "Rigori", nel margine inferiore già previsto: nessun altro elemento si sposta o cambia misura.

| Aspetto | Valore |
|---|---|
| Testo | "Versione 1.0.0": la parola "Versione", uno spazio e il numero dichiarato nel codice, senza "v" né altro |
| Posizione | Centrata in orizzontale; striscia alta 24 tra il bordo inferiore di "Rigori" e l'area sicura inferiore. Ad aree sicure zero: y 616-640 a 360 × 640, 820-844 a 390 × 844, 544-568 a 320 × 568 |
| Carattere | 14, peso normale, interlinea fissa 24, margini zero, sempre su una riga. È la misura più piccola già usata nel gioco |
| Colore | `#7F95AB` sul fondo della schermata `#0E1B2A`: contrasto 5,6:1. Più tenue delle descrizioni, che hanno 11,4:1 |

- **Fuori dal flusso.** La riga è posizionata in assoluto dentro `#scelta`, a `bottom: env(safe-area-inset-bottom)`. Messa in colonna con gli altri elementi, spingerebbe in alto i pulsanti.
- **Area sicura.** La riga sale insieme ai pulsanti e resta sempre sopra l'indicatore di sistema.
- **Tocco.** È testo, non un comando: toccarla non fa nulla e non sposta il focus. Non si sovrappone ai pulsanti, la cui area sensibile resta intera. La distanza di 12 px della sezione 9 riguarda due comandi, quindi qui non si applica.
- **Ascoltatore di clic vuoto.** `#versione` ha un ascoltatore di clic che non fa nulla e che non va tolto: senza, WebKit e Chromium assegnano il tocco al pulsante vicino e si apre "Rigori". Non si aggiungono ruolo, `tabindex` o aspetto da pulsante.
- **Numeri lunghi.** "Versione 10.20.300" è largo circa 135 px (stima), contro i 288 disponibili a 320 px di larghezza.
- **Testo ingrandito.** L'interlinea non cresce con il testo: fino al 200% le lettere, senza discendenti, restano nella striscia e non toccano "Rigori". Al 200%, a 320 px e con un carattere di sistema largo, un numero lungo può entrare nei margini laterali: si accetta.
- **Lettori di schermo.** È un paragrafo normale, ultimo elemento della schermata: si legge dopo "Rigori", scorrendo. Non riceve il focus, non è una regione annunciata e non fa parte della descrizione di titolo o pulsanti. Rischio non verificato: per via dell'ascoltatore di clic, un lettore di schermo potrebbe annunciarla come toccabile. Si accetta, perché attivarla non ha effetto; resta da provare con VoiceOver e TalkBack.
- **Solo qui.** Nelle altre schermate non si vede e non viene letta; nell'invito per desktop e tablet non esiste.

### Fine serie
Fondo `#0E1B2A`, tutta la schermata, barra compresa:
- al centro dello spazio sopra i pulsanti: "Serie finita" (24, titolo della pagina), "3 su 5" (72, grassetto), modalità giocata "Rigori" o "Punizioni" (18, `#C5D3E0`);
- in basso, a tutta larghezza, alti 56, separati da 12, margine inferiore 24 + area sicura: "Rigioca" (fondo `#FFC53D`, testo `#0E1B2A`) e, sotto, "Cambia modalità" (fondo `#1B2E42`, bordo `#7F95AB` da 1 px, testo bianco), entrambi 20 grassetto, raggio 16.

"Rigioca" sta sopra perché è la scelta più frequente e ha il colore di "Tira". Con l'arrivo di "Cambia modalità" sale di 68 px: a 360 × 640 i due pulsanti stanno a y 492-548 e 560-616, a 320 × 568 a y 420-476 e 488-544. Rispondono a un tocco normale, non a una pressione prolungata.

### Ruota il telefono [P]
Velo opaco `#0E1B2A` su tutto lo schermo; sotto, nessun comando risponde. Al centro, leggibile anche con 320 px di altezza:
- icona di un telefono con freccia curva, 64 px;
- "Ruota il telefono" (28, grassetto, bianco);
- "Si gioca in verticale. La partita resta com'è." (18, `#C5D3E0`).

Tornando in verticale il velo sparisce senza conferme. Se la rotazione avviene durante la carica, al ritorno il pulsante è "Inattivo".

### Apri dal telefono [P]
Fondo `#0E1B2A`, colonna centrata larga al massimo 560, margini 24. Nessun canvas né pulsante.
- "Apri il gioco dal telefono" (32, grassetto, bianco);
- "Questo gioco funziona solo su smartphone. Scrivi questo indirizzo nel browser del telefono:" (18, `#C5D3E0`);
- indirizzo in un riquadro `#1B2E42`, raggio 12, spazio interno 16, testo 24 bianco a spaziatura fissa, selezionabile, che va a capo invece di uscire dal riquadro.

L'indirizzo è quello della pagina aperta, completo di `https://` e senza parametri: `location.origin + location.pathname`. Se non sta su una riga va a capo dopo una barra; una parola si spezza solo quando da sola è più larga del riquadro, come in una finestra larga 320 px.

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
| Bordo del pallone tenuto `#14202E` sulla maglia in luce (anche misurato sui pixel) / in ombra | 10,4 / 7,3 |
| Pantaloncini del portiere `#22354C` sulla maglia in luce | 7,9 |
| Bordo `#14202E` di pallone e guanti sui guanti `#7DD3F5` / sul pallone | 9,8 / 15,2 |
| Guanti `#7DD3F5` sulla striscia chiara senza fili | 3,0 |

Sul prato con i fili il contrasto cambia da punto a punto. Conta il riquadro di 8 × 8 px peggiore (S12.3), misurato sul prototipo nelle 32 scene:

| Elemento | Sulla striscia chiara senza fili, calcolato | Riquadro peggiore, misurato | Minimo |
|---|---|---|---|
| Linee e dischetto `#FFFFFF` | 5,1 | 4,28 | 3 |
| Pallone e bordo della barriera `#F4F6F8` | 4,7 | 3,95 | 3 |
| Maglia e calzettoni del portiere `#FFC53D`, a meno di 3 m dalla porta | 3,2 | 3,19 | 3 |

L'ombra del pallone ha un contrasto con il prato attorno pari in media al 106% di quello della 1.0.1, e al 102% nel punto peggiore (S12.4). Il margine della maglia è piccolo: il verde delle strisce non si può schiarire.

**Porta.** Almeno metà dello spessore di pali e traversa ha 3:1 con ciò che c'è dietro (S14.4). Sul prato ci arriva solo la fascia in luce, larga il 68%: il passaggio ha 2,7 e l'ombra 1,4. Si misura in due modi, secondo il colore:

| Pali | Metodo | Misurato, caso peggiore | Minimo |
|---|---|---|---|
| Bianchi | Quota dei pixel dello spessore che arrivano a 3:1 | 60% | 50% |
| Dorati, con "Palo" | Contrasto della fascia in luce, sui suoi pixel pieni | 3,21 | 3 |
| Dorati, con "Palo" | Larghezza della fascia in luce, come quota dello spessore; un pixel coperto in parte conta per la parte coperta | 65% | 50% |

Con "Palo" non si contano i singoli pixel. L'oro supera 3:1 di poco, quindi un pixel di bordo, coperto solo in parte, non ci arriva mai. Dove il palo è largo circa 3 px il conto scende al 45%, nelle punizioni laterali tra 320 e 390 px di larghezza: dice come cadono i pixel, non quanto si vede la fascia, che resta larga uguale. Il bianco ha margine e il problema non si pone. L'oro ha un margine piccolo, quindi `#FFC53D` non si scurisce. Il segnale non è affidato al solo colore, perché ci sono anche titolo, frase e icona. Le ombre dei pali hanno con il prato un contrasto di circa 1,8 (calcolato): sono un dettaglio, non un'informazione, e passano sotto le linee, che restano bianche. La rete è volutamente tenue: l'esito lo dicono anche il pallone e il riquadro.

**Pubblico.** Contrasto con il colore medio del riquadro di 8 × 8 px peggiore, in mira e nell'esultanza, misurato sul prototipo, quindi **senza parapetto**, in 16 scene, Chromium e WebKit:

| Elemento | Misurato, caso peggiore | Minimo |
|---|---|---|
| Pallone in aria e bordo della barriera `#F4F6F8` | 5,84 | 4,5 il pallone, 3 il bordo |
| Maglia del portiere `#FFC53D` | 4,04 | 3 |
| Guanti `#7DD3F5` | almeno 3 in tutte le scene; il valore calcolato dalla maglia è 3,8 | 3 |
| Linee della rete, con la loro opacità | 2,17; 2,16 su 4 minuti di mira | 2 |
| Pallone contro il punto più chiaro del pubblico, visi e mani compresi | 4,45 | 3 |

Mentre il pubblico ondeggia, la luminosità media di un riquadro di 40 × 40 px varia al massimo dell'8,9%, su un limite del 10%. Nell'esultanza la luminanza cambia al massimo di 0,012, contro una soglia dei lampeggi di 0,1. I margini stretti sono la rete e la variazione. Sul parapetto i contrasti calcolati sono 11,1 per il pallone, 7,6 per la maglia e 3,4 per la rete.

**Portiere e barriera (#59).** I valori in grassetto sono **misurati** sul codice dallo sviluppatore, caso peggiore. Gli altri sono calcolati, con luminanza 0,171 per il prato vicino alla porta e 0,118 per il pubblico:

| Elemento | Prato | Pubblico | Minimo |
|---|---|---|---|
| Maglia del portiere in luce `#FFC53D` | **3,19** | **4,19** | 3, su almeno metà della maglia |
| Maglia del portiere in ombra `#E0A21F` | 2,1 | 2,8 | nessuno (S17.10) |
| Guanti in luce `#7DD3F5` | 2,8 | **3,94** | 3 contro il pubblico |
| Guanti in ombra `#66C4EA` | 2,4 | **3,35** | 3 contro il pubblico |
| Filo della testa del portiere e bordo della barriera `#F4F6F8` | **3,95** | **6,10**; 11,2 sul parapetto | 3 |
| Viso del portiere `#FFD9B8` | 3,6 | 4,7 | nessuno: basta il filo |
| Capelli del portiere `#4A2E1C` | 2,6 | 2,0 | nessuno: basta il filo |
| Bordo scuro `#14202E` | 3,5; 2,8 sulla striscia scura | 2,6; 1,4 sul parapetto | nessuno |

| Dentro le figure, calcolato salvo il grassetto | Contrasto | Minimo |
|---|---|---|
| Maglia del portiere, luce / ombra | **1,42** | 1,2 (S17.3) |
| Maglia della barriera, luce / ombra | 1,32 | nessuno |
| Bordo chiaro / maglia della barriera in luce | 11,6 | nessuno |
| Capelli / viso: portiere; giocatori 1, 2, 3, 4 | 9,3; 10,1, 2,9, 3,3, 4,0 | nessuno |
| Linea interna `#8A6410` / maglia del portiere in luce | 3,4 | nessuno |
| Scarpe / calzettoni della barriera | 4,4 | nessuno |

I punti stretti sono la maglia in luce sul prato e i guanti in ombra contro il pubblico: quei colori non si scuriscono. Il giocatore biondo ha i capelli meno staccati dal viso, ma cambia anche la tinta e il bordo chiaro gira attorno a tutta la testa.

**Pallone tenuto.** Tra il bianco del pallone e l'azzurro dei guanti il contrasto è solo 1,5, e tra guanti e maglia 1,1: li separano il bordo scuro del pallone da 1,5 px, la linea scura attorno ai guanti e la tinta. Per questo il bordo del pallone non si toglie né si assottiglia. S16.14 si misura sul bordo contro la maglia.

**Ombra del portiere.** Ha con la striscia chiara un contrasto di circa 1,6 (calcolato): è un aiuto, non un'informazione necessaria. Passa sotto la linea di porta, che resta bianca. L'ombra del pallone invece serve, perché ne mostra l'altezza: dentro quella del portiere si ripassa con opacità 0,60 e ha un contrasto di 1,61 sulla striscia scura e 1,72 sulla chiara (calcolati, da misurare), sopra i minimi di S12.4.

Il viso del portiere ha quasi la stessa luminosità della maglia: li separa la linea interna `#8A6410`. I pantaloncini del portiere e la divisa della barriera, scuri, sul prato non arrivano a 3: li rendono leggibili le parti gialle vicine e il bordo chiaro, che quindi non si possono togliere.

### Movimento ridotto
Con `prefers-reduced-motion: reduce` si tolgono scia, rigonfiamento della rete e tutte le dissolvenze: i cambi sono immediati. Sul gol la rete resta a riposo e il pallone si ferma contro di essa, poi cade; pali, ombre e forma della rete sono identici. Restano pallone, fine del tiro compresa, portiere con preparazione e tuffo, barriera con il suo salto e barra della potenza, perché sono il gioco. La preparazione non si toglie: senza, il portiere resterebbe in piedi immobile e poi scatterebbe all'improvviso, e chi gioca perderebbe un'informazione che gli altri hanno. Dopo il tuffo il portiere cade negli stessi tempi, senza rimbalzo né scivolata, e resta a terra fermo fino al nuovo tiro: posa 3, con il pallone al petto dopo una presa (D50). Chi è rimasto al centro torna in piedi, porta il pallone al petto o lo raccoglie da terra come senza movimento ridotto, perché altrimenti cambierebbe posa di colpo. Guanti, ombra, frasi e istante della scritta sono gli stessi. L'erba è ferma per tutti, quindi resta identica. Il pubblico è lo stesso ma sempre fermo, anche al gol (D47): stesse persone, stessi posti, braccia abbassate. È decorativo e non si perde alcuna informazione. Nessun elemento lampeggia, nemmeno senza movimento ridotto.

### Etichette
Identificativi e nomi accessibili, utili anche ai test:

| Elemento | `id` | Ruolo e nome |
|---|---|---|
| Pallone da colpire | `pallone` | `img`, "Pallone da colpire" seguito dalla riga dell'effetto |
| Segno (elemento centrato sul punto) | `segno` | nascosto alle tecnologie assistive |
| Riga dell'effetto | `effetto` | testo |
| Barra della potenza | `potenza` | `meter`, "Potenza", valore 0-100 |
| Pulsante | `tira` | `button`, nome fisso "Tira" |
| Riquadro dell'esito | `esito` | `status`, sempre presente nel DOM, riempito alla comparsa |
| Canvas | `scena` | `img`, "Porta con portiere" o "Porta con portiere e barriera" |
| Scelte | `punizioni`, `rigori` | `button`, nome uguale al titolo; la descrizione è collegata con `aria-describedby` |
| Numero di versione | `versione` | testo |
| Fine serie | `rigioca`, `cambia-modalita` | `button`, nome uguale al testo |

- Il pubblico è decorativo: il nome del canvas non lo cita e l'esultanza non produce annunci. L'esito lo dice già il riquadro.
- Pagina con `lang="it"` e titolo "Punizioni e rigori". Ogni schermata ha un solo `h1`; in quella di tiro è nascosto alla vista: "Rigori" o "Punizioni".
- Limite noto: scegliere il punto e dosare la potenza richiede vista e tocco. Il gioco con lettore di schermo non è garantito e la spec non lo chiede.

### Focus
Regola: il focus si sposta solo quando cambia la schermata, e va al suo titolo. Tiro ed esito sono la stessa schermata, quindi per tutta la serie il gioco non lo sposta: ogni spostamento farebbe leggere il nuovo elemento e troncherebbe l'annuncio dell'esito.

| Momento | Dove va il focus | Cosa si sente |
|---|---|---|
| Caricamento della pagina | Non si sposta | La pagina dall'inizio |
| Partenza del tiro, `volo` | Resta dov'è, di solito su "Tira" | Niente |
| Comparsa dell'esito | Resta dov'è | Il riquadro `status`: titolo e frase, una volta sola |
| Nuovo tiro, dal 2 al 5 | Resta dov'è | Niente di nuovo: il riquadro si svuota senza annunci |
| Fine serie | Titolo "Serie finita" | "Serie finita", poi "3 su 5" |
| "Rigioca" | Titolo nascosto della schermata di tiro | "Rigori" o "Punizioni" |
| "Cambia modalità" | Titolo della scelta | "Punizioni e rigori" |
| Scelta di una modalità | Titolo nascosto della schermata di tiro | "Rigori" o "Punizioni" |
| "Ruota il telefono" compare / sparisce | Titolo del velo / titolo della schermata sotto | Il titolo |

- **"Tira" non perde il focus.** In `volo` ed `esito` usa `aria-disabled="true"` invece di `disabled`: un pulsante con `disabled` può perdere il focus, e il lettore ripartirebbe dall'inizio della pagina. Aspetto, tocchi ignorati e nome non cambiano; in `mira` e `carica` l'attributo non c'è.
- **Un tocco fuori dai pulsanti non toglie il focus.** Vale per pallone da colpire, scena, sfondo, pulsanti che stanno ignorando il tocco e velo di rotazione. In Chromium il focus si perde all'evento `mousedown` che segue il tocco: nel gioco e nel velo lo si annulla quando il bersaglio non è un pulsante. Un pulsante che risponde può invece prendere il focus. La regola non riguarda "Apri dal telefono", dove l'indirizzo deve restare selezionabile.
- Il titolo "Serie finita" ha `aria-describedby="risultato"`, così il punteggio si sente insieme al titolo.
- **Compromesso sul quinto tiro.** La fine serie arriva dopo l'attesa di S7.6 e nasconde "Tira", quindi il focus deve spostarsi subito. Una frase lunga può essere troncata, ma il nome dell'esito viene letto per primo e il risultato lo comprende. Non si aggiungono attese o timer.
- Numero del tiro e gol si leggono nella barra ma non sono annunciati da soli: si accavallerebbero all'esito.
- Con il velo aperto nessun altro passaggio sposta il focus. Quando si chiude, va al titolo della schermata visibile in quel momento.
- Focus visibile: contorno bianco da 3 px a 3 px di distanza sui pulsanti, solo quando si usa la tastiera, anche su "Tira" disattivato. I titoli ricevono il focus dal codice (`tabindex="-1"`) e non mostrano contorno.
- Con la tastiera si raggiungono tutti i pulsanti e si attivano le scelte, "Rigioca" e "Cambia modalità"; "Tira" richiede il tocco, come da limite noto.

## 10. Stile

- Caratteri di sistema: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; per l'indirizzo `ui-monospace, Menlo, monospace`. Interlinea 1,25.
- Cifre della potenza con `font-variant-numeric: tabular-nums`, per non far ballare il testo.
- Icone e disegni: SVG scritti nel codice, tratto pieno, senza sfumature. Nessuna immagine, font o risorsa esterna (D14).
- Nessun logo, marchio, stemma, nome di squadra o di giocatore.
- Scena: illustrazione curata, di sera (D37). La trama serve a riconoscere i materiali e resta più tenue di ciò che si deve seguire: pallone, linee, portiere e barriera. Il pubblico è la parte più scura e meno accesa.
- Colori come variabili CSS in `stile.css`; i valori della scena in un solo punto di `rendering`, quelli di strisce e fili in `rendering/prato.ts`, quelli di pali e ombre in `rendering/porta.ts`, forma e rigonfiamento della rete in `rendering/rete.ts`, colori del pubblico e parapetto in `rendering/figura-pubblico.ts`, posti e movimento in `rendering/pubblico.ts`, corporatura, tinte e giocatori in `rendering/aspetto-figure.ts`.
- Colori riservati, perché i test li riconoscono: `#FFC53D` nella scena solo per maglia e calzettoni in luce e per i segnali dorati di "Palo" e "Barriera"; `#F4F6F8` come riempimento solo per il pallone; `#0B2A16` solo per le ombre a terra.

## 11. Controlli per il tester

| Controllo | Criterio |
|---|---|
| A 360 × 640 e 390 × 844 le posizioni sono quelle della sezione 3 (tolleranza 2 px) e la pagina non scorre | S9.4 |
| Il centro di `#segno` dista al massimo 4 px dal tocco dentro la zona valida; fuori sta a 0,8 · R dal centro | S2.1, S2.2 |
| Il rettangolo di `#tira` è identico in `mira`, `carica` e `volo` | S3.3 |
| Rilascio sotto il 10% o fuori: compare "Tiro annullato", il numero del tiro non cambia | S3.3 |
| Con il dito fuori, "Rilascia per annullare" occupa due righe e non tocca il bordo, a 320 × 568, 360 × 640, 390 × 844 e 430 × 932 | S3.3 |
| Tirando senza toccare il pallone, `#effetto` mostra "Tocca il pallone" in `mira` e "Va al centro, basso" in `carica`, `volo` ed `esito`; il nome accessibile di `#pallone` coincide | S2.3 |
| Con `posa = 1`, nel tuffo e al centro, prima dello stacco: tinta dei guanti nel loro centro, a L − raggio + 0,10 e ±0,12 m dall'asse; pelle a H − 0,22 dalla base e capelli a H − 0,05, sull'asse, in luce o in ombra. Scegliere un tiro in cui il pallone non copre questi punti | S5, S17.8 |
| Fino allo stacco, per ogni `preparazione` e ogni `posa`, per le tre zone, anche con piega parziale, nessuna parte del portiere esce dalla capsula di oltre 0,10 m o va sotto terra | S5.10 |
| Portiere piegato (`preparazione = 1`, `posa = 0`): cima della testa a 1,86 m, piedi larghi 0,52 m con un varco di 0,18 m, mani a 1,15 m (tolleranza 0,01 m); i contorni sono simmetrici rispetto all'asse, l'ombra sulla divisa no | S5.10 |
| Con `preparazione = 0` e `posa = 0` le misure sono quelle della figura in piedi, tra le scarpe ci sono 0,05 m e nessuna parte sporge dalla capsula di oltre 0,07 m | S5.1, S17.6 |
| A parità di tempo, prima del tuffo la figura è identica per le tre zone; una volta piegato, resta identica fino all'inizio del tuffo | S5.10 |
| Nessuno scatto: all'inizio del tuffo, con piega completa o parziale, la figura coincide con quella dell'istante precedente. Vale per i due lati e per il centro | S5.10 |
| `data-esito` e riquadro compaiono alla fine della simulazione, senza aspettare il movimento finale di pallone e portiere; dopo una presa 0,35 s dopo il tocco che la decide, o alla fine della simulazione se viene prima. Mai prima, e fino ad allora niente bordo bianco | S7.3, S16.12 |
| Gol: il centro del pallone resta sempre dal lato interno della rete, anche mentre si gonfia; 1,5 s dopo l'esito il pallone è a terra dentro la porta | S7.1, S14.11 |
| Pali e traversa: chiari a sinistra e in alto, scuri a destra e in basso, stesso verso sui due pali; bordi interni dove li pone la simulazione (tolleranza 1 px). Vale anche con "Palo" | S14.1, S14.3 |
| Pali e traversa bianchi: almeno metà dei pixel dello spessore a 3:1 con il fondo accanto | S14.4 |
| Pali e traversa con "Palo": la fascia in luce ha almeno 3:1 con il fondo accanto, sui pixel pieni, e occupa almeno metà dello spessore. Non si contano i singoli pixel a 3:1 (sezione 9) | S14.4 |
| Con "Palo" le tre fasce sono `#FFC53D`, `#D99A1E` e `#A87212`; con gli altri esiti restano `#FFFFFF`, `#B9C6D3` e `#7F8FA1` | S14.4 |
| Ombre dei pali, nei quattro formati, in un rigore e da ciascuna zona: partono dalla base, hanno la stessa direzione (1,4 m a destra e 1,4 m dietro), sono spesse almeno 1,5 px e più scure del prato accanto; la linea di porta sopra di esse resta `#FFFFFF`. Dalla zona di sinistra si vedono oltre il bordo del palo. Si escludono i punti coperti dalla barriera | S14.2, S12.3 |
| Rete a riposo: almeno una parte si scosta di 2 px dalla griglia diritta; nessun punto davanti alla linea o fuori dalla scatola; è identica dopo 1 s; dietro la porta non ci sono sostegni | S14.5, S14.6, S14.8 |
| Gol in cui il pallone tocca la rete: si gonfia verso l'esterno entro 50 ms dal tocco, con il massimo a non più di 0,3 m dal punto toccato; torna a riposo in 0,8 s al massimo ed è ferma entro 1,5 s dall'esito. Al 50% di potenza, senza deviazioni, il massimo è di almeno 4 px | S14.9, S14.10, S14.12 |
| Rete ferma in ogni istante con "Parata", "Palo", "Barriera" e "Fuori", con un gol che non la raggiunge e con il movimento ridotto | S14.13, S14.14, S14.15 |
| Oltre la linea senza gol: dopo l'esito il pallone non è mai disegnato dentro il rettangolo della porta | S7.2 |
| Situazione C, a più di 1 m di profondità dalla visuale: un pallone ancora in aria 1,5 s dopo l'esito è disegnato con la sua ombra fino a quell'istante, poi spariscono entrambi; se è a terra restano visibili | S7.2 |
| Situazione D, presa esclusa: dopo l'esito il pallone a terra non si muove; se è in aria scende in verticale fino a terra, con x e z invariati, anche vicino alla porta. Dalla traversa scende davanti, senza attraversarla | S7.2, S16.8 |
| Prima del tiro, e tra 1,95 s dopo l'esito e il cambio di schermata o di tiro, due immagini della scena sono identiche fuori dalla zona del pubblico; con il movimento ridotto lo sono per intero | S7.3, S15.11, S15.16 |
| Pubblico, nei quattro formati, in un rigore e da ciascuna zona: sopra il parapetto è pieno da un bordo all'altro, anche dietro la rete; almeno 5 colori di abiti; stesse persone dopo "Rigioca" e dopo la rotazione | S15.1, S15.3, S15.4 |
| Parapetto, nelle stesse scene: `#22384D` con bordo superiore `#3A5068` da 1 px, da un bordo all'altro e fino al prato; alto 0,44 m nei rigori e 0,26 m nelle punizioni alla scala della tribuna (tolleranza 1 px); fermo in mira e nell'esultanza. In mira, subito sopra, nessuna testa è ridotta alla sola cima | sezione 4, S15.11, S15.12 |
| Contrasti del pubblico con il parapetto, in mira e nell'esultanza: almeno 4,5 per il pallone, 3 per maglia, guanti e bordo della barriera, 2 per la rete; ogni punto almeno 3 con il pallone; pali e traversa come in S14.4 | S15.13, S15.14, S14.4 |
| Luminosità media di ogni riquadro di 40 × 40 px, parapetto compreso, in 10 s di mira: varia al massimo del 10%. Nell'esultanza cambia di meno di 0,1 di luminanza | S15.15 |
| Ondeggiamento: almeno metà degli spettatori si muove, di 1-3 px in tutto, con un ciclo di almeno 2 s e non tutti insieme; fino all'esito non dipende dal tiro | S15.5, S15.6 |
| Gol: niente prima dell'esito; esultanza iniziata entro 0,3 s, tre quarti con le braccia alzate entro 0,6 s, saltelli di 3-10 px non simultanei; dura fino al nuovo tiro o alla fine serie, senza allungare l'attesa. Con gli altri esiti il pubblico continua a ondeggiare | S15.7, S15.8, S15.9 |
| Pubblico sempre dietro a porta, rete, pallone, scia, portiere e barriera, e mai sopra il prato, anche nell'esultanza | S15.12 |
| Con la pagina nascosta, il velo di rotazione, la scelta e la fine serie il pubblico non si anima; al ritorno riprende da dov'era | S15.18 |
| In `esito` "Tira" è visibile, disattivato e nello stesso rettangolo; toccarlo, o toccare il pallone, non cambia nulla e non abbrevia l'attesa | S3.4, S7.6 |
| Nuovo tiro e "Rigioca": punto al centro, potenza vuota, riquadro vuoto; a parità di scenario la scena, escluso il pubblico, è identica a quella di un tiro mai giocato | S7.6, S7.7 |
| Dito appoggiato prima del cambio, o doppio tocco a cavallo del cambio: nessun effetto sulla schermata nuova. Anche "Cambia modalità" sopra "Rigori", e scelta sopra pallone e "Tira" | S7.6, S7.7, S1.2 |
| Tre e cinque tocchi su "Cambia modalità", a 120 ms l'uno dall'altro: resta la scelta; dopo 300 ms di pausa un tocco su "Rigori" apre il tiro | S7.7, S1.2 |
| Scia, sui vertici disegnati: con cambi di direzione fino a 60° due tratti consecutivi hanno gli stessi due vertici in comune; oltre, il cuneo esterno è chiuso; nessun tratto è più corto di 1 px. Con un rimbalzo a terra, sul palo e sulla barriera | sezione 4 |
| Testi della scelta al 130% a 320 × 568: dentro i pulsanti, tutto visibile senza scorrere | S9.4 |
| `#versione` mostra "Versione " e il numero dichiarato nel codice, all'avvio e dopo "Cambia modalità"; non è visibile durante la serie e a fine serie, non esiste nell'invito | S11.1, S11.2, S11.3 |
| A 320 × 568, 360 × 640 e 390 × 844 `#versione` sta tutta nella finestra, su una riga, sotto "Rigori" e senza sovrapporsi ad altri elementi, anche con il testo "Versione 10.20.300" e carattere al 130%; i pulsanti restano alle y della sezione 8 (tolleranza 2 px) e la pagina non scorre | S11.1, S9.4 |
| Un tocco su `#versione`, in WebKit e in Chromium, non cambia schermata e lascia il focus dov'era; i pulsanti rispondono fino al bordo | S11.1, sezione 9 |
| "Rigioca" e "Cambia modalità" stanno alle y della sezione 8 a 360 × 640 e 320 × 568 (tolleranza 2 px) | S7.7, S9.4 |
| Linea di porta spessa almeno 1,5 px e linee frontali delle aree almeno 1 px, a 320 × 568, nei rigori e nelle punizioni da 25 m e 12 m di lato; il bordo lontano della linea di porta resta a `z = 0` | sezione 4 |
| Erba, a 320 × 568, 360 × 640, 390 × 844 e 430 × 932, in un rigore e in una punizione da ciascuna zona: i fili ci sono e il riquadro di 8 × 8 px peggiore dà almeno 3:1 con linee e dischetto, pallone, bordo della barriera e, a meno di 3 m dalla porta, maglia del portiere | S12.1, S12.3 |
| Ombra del pallone con opacità 0,50: contrasto con il prato attorno non inferiore a quello della 1.0.1 (1,659 sulla striscia chiara, 1,580 sulla scura) | S12.4 |
| Entro 1 m dal pallone, dentro una striscia e fuori da linee e dischetto: scarto tipo della luminanza almeno 0,01; luminanza media entro 0,010 da quella del colore della striscia senza fili (0,157 la chiara, 0,131 la scura). La media si fa su tutta l'area: un solo riquadro di 8 × 8 px può scostarsi di più | S13.1, sezione 4 |
| La variazione tra pixel vicini non aumenta dal pallone, a metà strada, alla porta; al pallone è almeno doppia che alla porta | S13.2 |
| In ogni coppia di strisce vicine visibili la chiara è in media più luminosa della scura; la prima davanti alla porta è scura e ognuna è larga 3 m | S13.3 |
| Il prato è identico a 1 s di distanza, dopo la rotazione e il ritorno, in una pagina nuova con lo stesso seed e con il movimento ridotto; nel volo e dopo l'esito cambia solo dove passano elementi e segnali | S13.4, S13.5, S13.6 |
| Nessun filo è disegnato sopra linee e dischetto, il cui interno resta `#FFFFFF` dove non ci sono ombre o altri elementi | sezione 4 |
| Ogni parte dei giocatori sta entro 0,10 m dalla capsula, a terra e nel salto; l'ombra resta a terra | S6.5, S6.6 |
| Esito "Barriera" a metà del salto: i giocatori scendono e sono a terra entro 0,94 s dalla partenza del tiro, con il bordo `#FFC53D` | S7.2 |
| Esito "Barriera": il fondo dell'icona è `#FF9F5A` | S7.2 |
| Ogni esito mostra titolo, frase e icona della sezione 7 | S7.2 |
| "Fuori": per ciascun valore di `data-uscita` compaiono la frase e l'icona corrispondenti; con gli altri esiti `data-uscita` è vuoto | S7.8 |
| Le quattro frasi di "Fuori", a 320 × 568, 360 × 640 e 390 × 844, con carattere largo (Verdana o DejaVu Sans) e testi del riquadro al 100% e al 130%: al massimo due righe, dentro il riquadro, che resta alto 104 | S7.8, S9.4 |
| Rigore con punto al bordo laterale, a 320 × 568, 360 × 640 e 390 × 844, su entrambi i lati: quando supera la linea il pallone è tutto nell'inquadratura e all'esterno del palo; dopo l'esito non rientra mai nel profilo della porta e la rete non si muove | S5.6, S5.8 |
| Pallone uscito di lato che torna verso la porta: non supera `\|x\| = 3,83` verso l'interno finché `z ≥ −1,5` e `y ≤ 2,50`, nemmeno se arriva al fianco appena sopra 2,50 m, e la rete resta ferma | S6.9 |
| `#effetto` dà lo stesso testo con `u = 0,4` e `u = 0,8`, a parità di `v` | S2.4 |
| Con ritardo minimo e massimo del portiere, la figura è in piedi fino alla fine del ritardo; se il tuffo non è ancora iniziato, è tutta piegata 0,15 s dopo. `posa` arriva a 1 dopo 0,2 s dall'inizio del tuffo | S5.2, S5.10 |
| Tuffo di lato, con ogni esito: dallo stacco il portiere cade senza salti, è a terra entro 0,8 s (1,25 s dall'esito se il tuffo è in corso), passa dalla posa d'appoggio ed è in piedi e fermo entro 1,9 s dall'esito | S16.1, S16.2, S16.15, S16.17 |
| A terra: un solo rimbalzo di 0,1 m al massimo e scivolata di 0,5 m al massimo; nessuna parte sotto il prato di oltre 2 cm | S16.4, S16.5 |
| Appoggio senza pallone: una sola mano a terra, dal lato della caduta; l'altro braccio è diritto lungo il corpo. Con il pallone entrambe le mani restano su di lui | S16.7, S16.15 |
| Con il corpo verticale le ginocchia non sporgono di lato oltre la larghezza dei piedi da piegato (0,52 m in tutto), in ogni posa | sezione 4, S16.15 |
| Raccolta da terra, a piega completa: cima della testa a 1,08 m, testa davanti al busto, piedi larghi 0,52 m con varco di 0,18 m, mani ai lati del pallone (tolleranza 0,01 m); poi in piedi con il pallone al petto entro 0,75 s dal tocco | S16.7, S16.16 |
| "Barriera" prima del tuffo: il portiere si raddrizza e resta in piedi, senza tuffarsi né cadere | S16.16 |
| Presa, nei quattro formati e nelle pose 3, 4, 7 e 8: il pallone è scoperto almeno per metà; il suo bordo ha almeno 3:1 con la maglia; i guanti sono `#7DD3F5` in luce, anche in mira | S16.14, sezione 9 |
| Guanti contro il pubblico, in mira e nell'esultanza, in luce e in ombra: almeno 3:1 | S15.13, S17.10 |
| Tinte di portiere e giocatori in mira, al centro di ogni pezzo, in un rigore e da ciascuna zona: quelle di "Aspetto delle figure" e "Figura dei giocatori"; parte in ombra a destra. Scarpe e ginocchia nude si vedono | S17.2, S17.3, S17.4 |
| Testa del portiere: filo `#F4F6F8` da 1,5 px attorno a viso e capelli, in mira, nel tuffo e a terra, dove la testa confina con lo sfondo e non con maglia, maniche o guanti; almeno metà di quel contorno, collo escluso, a 3:1 | S17.10 |
| Bordo della barriera `#F4F6F8` da 1,5 px, continuo attorno a ogni giocatore e tra due vicini | S17.10 |
| Durante la salita delle braccia, `posa` da 0 a 0,5, verso i due lati: i guanti non coprono il viso di oltre 0,01 m e non sporgono dalla capsula di oltre 0,10 m | S17.6, sezione 4 |
| Quota di sagoma coperta e assenza di varchi, in ogni posa e per ogni giocatore, con le soglie di S17.7 | S17.7 |
| Appoggio e raddrizzarsi: le scarpe poggiano a terra intere, non tagliate dal prato | S16.5, S17.8 |
| I quattro giocatori hanno altezza, pelle, capelli e taglio della tabella, sempre nello stesso posto | S17.5 |
| Presa: frase "Il portiere ha bloccato il pallone."; respinta: "Il portiere ha deviato il pallone.". Titolo, icona e `data-esito` uguali. A 320 × 568, con testi al 130%, al massimo due righe | S16.12, S9.4 |
| Bordo bianco: dalla comparsa del riquadro segue la figura mentre cade e si rialza, fino al nuovo tiro | S16.12, sezione 7 |
| Ombra del portiere, nei quattro formati, in un rigore e da ciascuna zona: c'è già in mira, segue il corpo disegnato, è spessa almeno 6 px e non è più scura di quella del pallone; la linea di porta sopra di essa resta `#FFFFFF`. Contrasti di linee e maglia come in S12.3 | S16.5, S12.3 |
| Ombra del pallone dentro quella del portiere, sui pixel, fuori dalla linea di porta: contrasto con l'ombra del portiere attorno almeno 1,580 sulla striscia scura e 1,659 sulla chiara; fuori dall'ellisse l'opacità resta 0,50 | S12.4 |
| Con `prefers-reduced-motion: reduce` il portiere si piega, si tuffa e cade come senza, ma non rimbalza, non scivola e non si rialza; dopo una presa resta a terra con il pallone al petto. Chi è al centro torna in piedi | S16.20, sezione 9 |
| Con il focus su "Tira" prima del tiro, resta su "Tira" in `volo`, `esito` e nel tiro successivo; se era altrove, resta dov'era | sezione 9 |
| A fine serie il focus è su "Serie finita", la cui descrizione accessibile è il risultato; dopo "Rigioca" è sul titolo nascosto del tiro | sezione 9 |
| `#esito` si riempie una volta sola per tiro e non riceve mai il focus; nessun altro elemento è una regione annunciata | sezione 9 |
| Con il velo di rotazione aperto il focus resta sul titolo del velo; alla chiusura va al titolo della schermata visibile | sezione 9 |
| In Chromium e WebKit, un tocco su pallone, scena, sfondo o velo, e il secondo tocco di un doppio tocco sulla scelta, lasciano il focus dov'era | sezione 9 |
| Dopo un tocco non si vede il contorno, da tastiera sì | sezione 9 |
| Il velo di rotazione copre i comandi e al ritorno barra e gol sono invariati | S9.3 |
| L'invito mostra l'indirizzo della pagina senza parametri | S9.2 |
| Su un telefono reale: segno leggibile sotto il pollice, comandi raggiungibili con una mano, barriera e portiere distinguibili da 25 m e 12 m di lato; salto della barriera e passaggio sotto i piedi riconoscibili | manuale |
| Sull'iPhone dell'utente, una serie per modalità: vicino al pallone si distinguono i singoli fili? Sembra erba curata, e non pelliccia o rumore? Verso la porta sfuma in modo naturale? Pallone, dischetto, linee, portiere, barriera e ombra si riconoscono senza sforzo? Si vedono scatti, soprattutto tra una punizione e l'altra? Lo stile va bene anche per porta, pubblico, giocatori e pallone? | manuale, S12.7, S12.9, S13.1, S13.7 |
| Sull'iPhone dell'utente, una serie per modalità, con almeno un gol forte e uno lento: i pali sembrano tondi? Si notano le loro ombre sull'erba, senza scambiarle per linee? La rete sembra morbida? Sul gol si vede che si gonfia dove arriva il pallone, anche nelle punizioni? Pallone e portiere restano leggibili davanti alla rete? Si vedono scatti mentre si gonfia? | manuale, S12.7, S12.9, S14.1, S14.2, S14.6 |
| Sull'iPhone dell'utente, una serie per modalità, con almeno un gol, poi 5 minuti di gioco: si riconoscono persone, e non macchie? La tribuna sembra piena? Il muretto in basso è naturale? Mentre si mira il pubblico disturba? Il pallone in aria si segue bene? Al gol si nota l'esultanza, anche nelle punizioni? Si vedono scatti? Il telefono scalda in modo evidente? | manuale, S12.7, S12.9, S15.1-S15.3, S15.7, S15.10, S15.15, S15.17, S15.19 |
| Su un telefono reale, con VoiceOver o TalkBack: l'esito dei tiri 1-4 si sente per intero | manuale |
| Su un telefono reale: un rigore calciato troppo di lato si riconosce come fuori anche senza leggere la frase | manuale |
| Su un telefono reale, l'utente gioca almeno una serie di rigori e una di punizioni, con tiri lenti e forti, e risponde: il portiere sembra ancora sapere dove va il pallone o aspettarlo in posizione? Si nota che si piega, anche da lontano? Da come si piega si indovina il lato (non si deve)? Nelle punizioni lente (potenza 20-30%), mentre aspetta piegato, sembra pronto o bloccato? Il passaggio al tuffo è naturale? | manuale, S5.10, S5.11 |
| Sull'iPhone dell'utente, una serie per modalità, con almeno una presa in tuffo, un rasoterra al centro, una respinta e un gol: la caduta sembra avere peso? La rialzata è naturale o frettolosa? Quando raccoglie da terra sembra chinarsi? Il pallone tra le mani si riconosce subito? I guanti azzurri vanno bene? Si nota l'ombra, senza che disturbi la mira? La scritta "Parata" arriva al momento giusto? Si vedono scatti? | manuale, S12.7, S12.9, S16.2, S16.15, S16.23 |
| Sull'iPhone dell'utente, una serie per modalità, con un tuffo, una parata al centro e un tiro sulla barriera: portiere e giocatori sembrano uomini veri, più di prima? I quattro della barriera sembrano persone diverse? La testa del portiere si stacca dal pubblico senza che il filo chiaro sembri un alone? Le scarpe si notano? Da lontano si distinguono subito portiere, barriera e pallone? Qualche respinta sembra avvenire nel vuoto, oltre ai due casi già accettati? Si vedono scatti? | manuale, S12.7, S12.9, S17.1-S17.3, S17.5, S17.8, S17.12, S17.25 |

# Design, §4, caduta, presa e rialzata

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

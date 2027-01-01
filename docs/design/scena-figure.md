# Design, §4, aspetto delle figure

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

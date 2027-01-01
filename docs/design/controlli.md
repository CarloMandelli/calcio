# Design, §11, controlli per il tester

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

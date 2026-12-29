# Decisioni

| Data | Domanda | Scelta | Motivo |
|---|---|---|---|
| 2026-12-26 | D01 – Quanti tiri e quale punteggio? | Serie di 5 tiri, 1 punto per gol, tiro successivo automatico dopo 2 s | Partita breve da telefono, richiama la serie dei rigori, punteggio immediato |
| 2026-12-26 | D02 – Come si ricomincia o si cambia modalità? | "Rigioca" e "Cambia modalità" a fine serie; ricaricare la pagina riporta alla scelta | Evita comandi extra durante il tiro e salvataggi |
| 2026-12-26 | D03 – Come si sceglie il punto di impatto? | Tocco o trascinamento sul pallone ingrandito, entro l'80% del raggio, con partenza dal centro | Gesto diretto e preciso; oltre l'80% il colpo sarebbe poco credibile |
| 2026-12-26 | D04 – Serve un comando di mira? | No: tiro orientato al centro della porta, deviato dal punto di impatto | Il brief prevede solo punto di impatto e potenza |
| 2026-12-26 | D05 – Come si sceglie la potenza? | Pressione prolungata su "Tira" con carica 0-100-0% in 2,4 s; annullo sotto il 10% o fuori dal pulsante | Un solo gesto, richiede abilità, evita tiri accidentali |
| 2026-12-26 | D06 – Quali velocità del pallone? | Rigori 12-30 m/s, punizioni 15-32 m/s | Valori plausibili per i due tipi di calcio, da tiro debole a forte |
| 2026-12-26 | D07 – Il tiro ha un errore casuale? | No, il caso riguarda solo partenza, barriera e portiere | L'esito dipende dall'abilità ed è riproducibile nei test |
| 2026-12-26 | D08 – Come si comporta il portiere? | Parte entro 0,3 s dal tiro, può scegliere sinistra, centro o destra, massimo 6 m/s | Imprevedibile ma umano, senza anticipare il tiro |
| 2026-12-26 | D09 – Da dove partono le punizioni? | 18-25 m dalla linea; centro ±3 m, lati 6-12 m | Fuori area e a distanza da tiro diretto, con zone ben distinguibili |
| 2026-12-26 | D10 – Come si dispongono barriera e portiere? | Barriera a 9,15 m sul palo vicino, 3 giocatori ai lati e 4 al centro, salto 0,3-0,5 m; portiere nella metà scoperta | Distanza regolamentare e disposizione abituale; il salto variabile rende rischioso il tiro sotto |
| 2026-12-26 | D11 – Quali esiti esistono? | Gol, Parata, Palo, Barriera, Fuori, in base all'ultimo contatto, entro 6 s e senza ribattute | Esiti chiari e non ambigui, ritmo rapido |
| 2026-12-26 | D12 – Quanto è difficile? | Livello unico; il tiro migliore segna il 65-85% nei rigori e il 40-70% nelle punizioni | Punizione più difficile del rigore, nessun tiro infallibile; soglie da rivedere dopo le prove |
| 2026-12-26 | D13 – Cosa si intende per smartphone? | Tocco come puntatore principale e lato corto fino a 500 px; solo verticale; ultime due versioni di Safari iOS e Chrome Android | Criterio verificabile, esclude desktop e tablet, uso a una mano |
| 2026-12-26 | D14 – Sono ammessi servizi esterni durante il gioco? | No, nessuna richiesta ad altri domini | Nessun costo né dipendenza, tutela della privacy |
| 2026-12-26 | D15 – Cosa contiene il prototipo? | Un rigore diretto con esito e "Riprova", senza scelta della modalità, serie e punteggio | Verifica presto controlli, fisica e pubblicazione |
| 2026-12-27 | D16 – Che cosa fa un pallone che torna in campo (situazione C del design) ed è ancora in aria 1,5 s dopo l'esito? | Sparisce a 1,5 s insieme all'ombra, come nella situazione B; se è a terra resta visibile | Non resta sospeso e la scena è ferma entro 2 s, quando nella serie si prepara il tiro successivo (S7.6); farlo cadere oltre 1,5 s richiederebbe un nuovo limite per un caso raro |
| 2026-12-27 | D17 – Dopo la prova, serve un comando di mira? | No, conferma definitiva di D04 per rigori e punizioni: solo il punto sul pallone | Scelta dell'utente |
| 2026-12-27 | D18 – Come si sbaglia di lato? | Colpendo il pallone vicino al bordo laterale il tiro esce accanto al palo, di 0,8 m al massimo; entro metà raggio laterale (0,4) resta in porta. Nei rigori è garantito fino al 60% di potenza; nelle punizioni deve essere possibile da ogni zona | L'utente trova poco credibile che si sbagli solo in alto. L'errore dipende dal punto scelto, non dal caso (D07). Oltre il 60% non è imposto: per uscire di lato un tiro forte dovrebbe poter raggiungere anche l'angolo, dove il portiere non arriva in tempo, e la difficoltà giudicata giusta cambierebbe |
| 2026-12-27 | D19 – Come capisce il giocatore perché il tiro è fuori? | La frase dell'esito "Fuori" dice se a sinistra, a destra, sopra la traversa o non arrivato; l'esito resta uno solo | Collega l'errore al punto scelto senza aggiungere comandi, esiti o aiuti alla mira |
| 2026-12-27 | D20 – Se un dito è già sullo schermo, un altro deve azionare "Tira" o il pallone? | No, resta ignorato | Accettato dall'utente; evita comandi involontari |
| 2026-12-27 | D21 – Difficoltà e barra della potenza vanno cambiate? | No: soglie dei rigori confermate (D12) e barra invariata (D05); la barra si può rivedere più avanti | L'utente giudica giusta la difficoltà e adatta la barra "per ora" |
| 2026-12-27 | D22 – Qual è il titolo del gioco? | "Punizioni e rigori" | Confermato dall'utente |
| 2026-12-29 | D23 – In S4.10, se il tiro colpisce il palo, qual è il punto di arrivo? | Quello in cui il pallone raggiungerebbe la linea di porta senza ostacoli, pali e traversa compresi; i rimbalzi sul terreno contano | S4.10 verifica il legame tra punto scelto e direzione del tiro; dove finisce il pallone dopo il palo dipende dal rimbalzo, non dalla mira |

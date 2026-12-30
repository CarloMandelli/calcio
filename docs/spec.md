# Specifica: minigioco punizioni e rigori

Stato: approvata dall'utente il 2026-12-26, compresa D04; aggiornata il 2026-12-27 dopo la sua prova del prototipo (vedi "Primo traguardo") e il 2026-12-30 con il tuffo a tempo del portiere, approvato dall'utente (D26) e confermato dopo la prova (D32); lo stesso giorno, dopo la consegna, aggiunto il numero di versione chiesto dall'utente (S11). Fonte: `docs/brief.md`.

**Come leggerla**
- **[P]**: il criterio fa parte del primo traguardo, il prototipo.
- **(Dnn)**: scelta del product owner che il brief non dice, motivata in `docs/decisioni.md`.
- Verifica: **U** = unit test a seed fisso, **E** = Playwright su viewport smartphone, **M** = controllo manuale.

## Il gioco in breve
L'utente sceglie punizioni o rigori e calcia una serie di 5 tiri (D01). Per ogni tiro tocca il pallone nel punto da colpire, poi tiene premuto "Tira" per caricare la potenza e rilascia. Ogni gol vale 1 punto.

## Storie e criteri di accettazione

### S1. Scelta della modalità
Come giocatore voglio scegliere tra punizioni e rigori, per giocare quello che preferisco.
1. All'avvio compaiono il titolo "Punizioni e rigori" (D22) e due scelte, "Punizioni" e "Rigori"; nessun tiro è possibile prima della scelta. (E)
2. Un solo tocco su una scelta apre il primo tiro di quella modalità. (E)
3. Ricaricando la pagina si torna alla scelta e la serie in corso si perde (D02). (E)

### S2. Punto di impatto
Come tiratore voglio scegliere dove colpire il pallone, per decidere direzione, altezza ed effetto.
1. **[P]** Toccando o trascinando sul pallone ingrandito, un segno indica il punto scelto, a non più di 4 px CSS dal dito. (E)
2. **[P]** Il punto valido sta entro l'80% del raggio del pallone; un tocco più esterno è riportato al bordo valido più vicino (D03). (U)
3. **[P]** All'inizio di ogni tiro il punto è al centro; si può cambiare finché non si preme "Tira" (D03). (E)
4. **[P]** Non esiste un comando di mira separato: il tiro è orientato verso il centro della porta e il punto di impatto ne determina la deviazione. Vale per rigori e punizioni (D04, D17). (U)

### S3. Potenza e tiro
Come tiratore voglio dosare la potenza, per scegliere tra forza e precisione.
1. **[P]** Tenendo premuto "Tira" la potenza sale linearmente da 0 a 100% in 1,2 s, poi scende a 0 in 1,2 s e ricomincia; un indicatore la mostra in tempo reale (D05). (U per la curva, E per l'indicatore)
2. **[P]** Al rilascio parte il tiro con la potenza di quell'istante. (E)
3. **[P]** Se si rilascia sotto il 10%, o con il dito fuori dal pulsante, il tiro non parte e non viene conteggiato (D05). (E)
4. **[P]** Dalla partenza del tiro alla comparsa dell'esito i comandi non hanno effetto. (E)
5. **[P]** La potenza dal 10 al 100% corrisponde linearmente a una velocità iniziale di 12-30 m/s nei rigori; **nelle punizioni** (non nel prototipo) di 15-32 m/s (D06). (U)

### S4. Fisica del pallone
Come giocatore voglio una traiettoria credibile, per imparare a controllare il tiro.
1. **[P]** Misure regolamentari: porta 7,32 × 2,44 m, raggio del pallone 0,11 m, rigore da 11 m. (U)
2. **[P]** Con aria ed effetto disattivati, il volo coincide con la parabola teorica entro l'1%. (U)
3. **[P]** Con l'aria attiva, a parità di condizioni iniziali, il pallone arriva alla linea di porta più lento che senza aria. (U)
4. **[P]** A parità di potenza, più il punto è basso più l'angolo di partenza è alto; colpendo nella metà superiore il pallone resta basso. L'angolo non decresce mai scendendo dall'alto in basso su 9 punti equidistanti. (U)
5. **[P]** Colpendo a destra il pallone va a sinistra e curva a sinistra; colpendo a sinistra avviene l'opposto, in modo speculare entro 1 cm. (U)
6. A 25 m/s su 20 m, un colpo al bordo laterale valido devia di almeno 0,5 m rispetto allo stesso tiro senza effetto; un colpo centrale di non più di 0,05 m. (U)
7. **[P]** Il pallone rimbalza su terreno, pali e traversa e dopo ogni rimbalzo la sua energia non aumenta. (U)
8. **[P]** Stesso seed e stessi comandi danno lo stesso esito; aggiornando il disegno a 30 o 60 fotogrammi al secondo, il punto di arrivo cambia al massimo di 1 cm. (U)
9. Il tiro in sé non ha errore casuale: il seed influenza solo posizione di partenza, barriera e portiere (D07). (U)
10. A parità di potenza, più il punto è laterale più il tiro si allarga: senza avversari, su 9 punti equidistanti dal centro al bordo valido, a metà altezza, la distanza tra il punto di arrivo e quello del tiro centrale non decresce mai. Qui il punto di arrivo è quello in cui il pallone raggiungerebbe la linea di porta senza ostacoli, pali e traversa compresi; i rimbalzi sul terreno contano (D18, D23). (U)

### S5. Rigori
Come tiratore voglio sfidare il portiere dal dischetto.
1. **[P]** Prima del tiro il portiere è sulla linea, al centro della porta (tolleranza 0,1 m). (U)
2. **[P]** Il portiere non si sposta prima del tiro e inizia a muoversi entro 0,3 s dalla partenza; la preparazione di S5.10 conta come movimento, il tuffo può iniziare dopo (D08, D26). (U)
3. **[P]** Su 300 seed con lo stesso tiro, sinistra, centro e destra sono scelti almeno il 10% delle volte ciascuno (D08). (U)
4. **[P]** Il corpo del portiere non supera mai 6 m/s (D08). (U)
5. **[P]** Per ciascuno dei quattro angoli della porta (riquadri di 1 × 1 m) esiste almeno una combinazione di punto e potenza che, senza portiere, segna in quel riquadro; ne esiste almeno una che manda fuori. (U)

**Sbagliare di lato (D18).** Chi colpisce il pallone troppo di lato lo manda fuori accanto al palo; chi resta entro metà della zona laterale tiene il tiro in porta. Il giocatore lo impara dal segno sul pallone: nessun errore casuale, nessun comando in più. Nei criteri 6-9 "a metà altezza" significa senza spostamento verticale dal centro; i punti si misurano in raggi del pallone.

6. Senza portiere, un colpo al bordo laterale valido (0,8 raggi, a metà altezza) passa fuori dal palo senza toccarlo, dal lato opposto a quello colpito, a ogni potenza dal 10 al 60% a passi di 10, su entrambi i lati. Oltre il 60% può uscire, ma non è richiesto. (U)
7. Senza portiere, un colpo a 0,4 raggi di lato, a metà altezza, segna a ogni potenza dal 10 al 100% a passi di 10, su entrambi i lati. (U)
8. L'errore resta credibile e visibile: senza portiere, nessun tiro della griglia di S8 supera la linea di porta con il centro del pallone a più di 0,8 m oltre il bordo interno del palo. (U)
9. Con il portiere, il colpo di S5.6 al 50% di potenza, su 300 seed e per ciascun lato, dà "Fuori" almeno il 40% delle volte e gol al massimo il 5%; se il portiere tocca il pallone resta "Parata" (S7.2). (U)

**Tuffo a tempo (D26).** Il portiere si prepara appena si calcia, poi si tuffa al momento giusto: non deve sembrare che conosca già il tiro e lo aspetti in posizione. I criteri 10-15 valgono per rigori e punizioni, alle potenze dal 10 al 100%, per i tiri che arrivano alla linea di porta. Termini:
- **preparazione**: il movimento dal calcio all'inizio del tuffo; **tuffo**: il movimento verso la zona scelta, centro compreso;
- **arrivo**: punto e istante in cui il pallone raggiungerebbe la linea di porta senza ostacoli (come in S4.10); **volo**: il tempo dal calcio all'arrivo;
- **attesa**: il tempo tra la fine del tuffo, quando corpo e mani sono fermi, e l'arrivo; è zero se il tuffo finisce dopo;
- **tiro angolato**: arrivo in porta a più di 2,5 m dal centro; **tiro centrale**: a non più di 1 m.

10. La preparazione (si piega, piccolo passo) non rivela il lato: posizione e postura, rispetto alla partenza, non dipendono dalla zona scelta né da dove va il pallone, e il corpo si sposta di lato al massimo di 0,15 m. Con un volo di almeno 0,8 s dura almeno 0,15 s; sui tiri forti può essere brevissima o mancare. (U, M)
11. Il portiere non aspetta il pallone in posizione: per ogni tiro provato, su 300 seed, l'attesa è in media al massimo di 0,10 s e mai oltre 0,20 s, qualunque zona abbia scelto. (U)
12. I tempi non sono perfetti: con un volo di almeno 0,6 s e la zona indovinata, su 300 seed dello stesso tiro, il tuffo finisce almeno 0,05 s prima dell'arrivo in almeno il 10% dei casi e almeno 0,05 s dopo in almeno un altro 10%. (U)
13. La mira è meno precisa di prima (in media 0,19 m di distanza tra punto mirato e arrivo): con la zona indovinata, la media sull'insieme dei tiri centrali della griglia di S8 supera 0,19 m; quella sull'insieme dei tiri angolati è di almeno 0,25 m e maggiore della prima. Le medie non valgono per ogni singolo tiro; il massimo sì: mai oltre 0,8 m. (U)
14. Qualche tiro gli sfugge: sull'insieme dei tiri angolati della griglia di S8, con la zona indovinata e senza barriera, segna tra il 10 e il 40% dei tiri. (U)
15. Chi indovina una zona laterale si tuffa dalla parte del pallone, anche se il tiro finisce molto fuori: per ogni tiro della griglia di S8, dalle partenze di S8.2 e dal dischetto, su 300 seed, il tuffo non va mai dal lato opposto rispetto a dove parte il portiere (D29). (U)

### S6. Punizioni
Come tiratore voglio situazioni sempre diverse, per dover adattare il tiro.
1. La partenza è a sinistra, al centro o a destra. Su 300 seed ogni zona esce tra il 25 e il 42% delle volte. (U)
2. Il pallone è a 18-25 m dalla linea di porta; rispetto al centro della porta, la zona centrale va da -3 a +3 m, quelle laterali da 6 a 12 m (D09). (U)
3. La barriera è a 9,15 m dal pallone, sulla linea tra il pallone e il palo più vicino; nella zona centrale il palo è scelto dal seed. Ha 3 giocatori nelle zone laterali e 4 al centro, alti 1,80 m (D10). (U)
4. Il portiere parte nella metà di porta non coperta dalla barriera, entro 1,5 m dal centro (D10). (U)
5. Barriera e portiere sono visibili e fermi prima del tiro. (U, E)
6. Alla partenza del tiro la barriera salta entro 0,3 s, con altezza di 0,3-0,5 m scelta dal seed; il pallone può passarle sotto (D10). (U)
7. Alla partenza del tiro il portiere si muove con i limiti di S5.2 e S5.4 e con il tuffo a tempo di S5.10-S5.15 (D26). (U)
8. Per ogni zona di partenza, a 22 m, esiste almeno una combinazione che supera la barriera e, senza portiere, segna. (U)
9. Si può sbagliare di lato anche qui: con il pallone fermo nelle tre posizioni di S8.2, senza barriera né portiere, almeno una combinazione della griglia di S8 manda fuori a sinistra della porta e almeno una a destra (D18). (U)

### S7. Esito, punteggio e serie
Come giocatore voglio sapere com'è andata, per provare a migliorare.
1. **[P]** È gol solo se tutto il pallone supera la linea tra i pali e sotto la traversa, anche dopo un tocco di palo, portiere o barriera. (U)
2. **[P]** Se non è gol, l'esito dipende dall'ultimo contatto: "Parata" (portiere), "Palo" (palo o traversa), "Barriera", altrimenti "Fuori" (D11). (U)
3. **[P]** L'esito compare entro 6 s dalla partenza del tiro; non esistono ribattute (D11). (U, E)
4. Una serie è di 5 tiri; ogni gol vale 1 punto, ogni altro esito 0 (D01). (E)
5. Durante la serie sono sempre visibili numero del tiro ("Tiro 2 di 5") e gol segnati. (E)
6. Il tiro successivo si prepara da solo 2 s dopo la comparsa dell'esito (tolleranza 0,5 s) (D01). Contano solo i secondi in cui l'esito è visibile: con la pagina in secondo piano o sotto l'invito a ruotare il telefono il conto si ferma, poi riprende da dov'era. Un tocco non abbrevia l'attesa. Lo stesso vale per il passaggio alla fine della serie dopo il quinto tiro (D25). (E)
7. Dopo il quinto tiro compaiono il risultato ("3 su 5") e le scelte "Rigioca" (stessa modalità, punteggio a zero) e "Cambia modalità" (D02). (E)
8. Con esito "Fuori" la frase del riquadro dice dov'è finito il pallone, visto da chi calcia: a sinistra della porta, a destra, sopra la traversa, oppure non è arrivato alla porta. Se è fuori sia di lato sia in alto, vale il lato. Titolo, valore dell'esito e punteggio non cambiano (D19). (U per la scelta, E per il testo)

### S8. Difficoltà
Come giocatore voglio una sfida equilibrata: un buon tiro spesso segna, ma nessun tiro segna sempre.

C'è un solo livello, uguale per tutta la serie (D12). **Metodo di misura**: si prova una griglia di 9 × 9 punti validi e potenze dal 10 al 100% a passi di 10, con 200 seed per combinazione; la combinazione migliore si rimisura su altri 1000 seed.
1. Rigori: la combinazione migliore segna tra il 65 e l'85% delle volte. (U)
2. Punizioni: per ciascuna zona, con pallone fermo a 22 m dalla linea e a -9, 0 e +9 m dal centro, la combinazione migliore segna tra il 40 e il 70% delle volte. (U)
3. Rigori: un tiro con punto al centro e potenza del 30% segna al massimo il 40% delle volte su 1000 seed. (U)
4. Rigori: nessun tiro quasi infallibile si nasconde tra i punti della griglia. Su 1000 combinazioni fuori griglia, estratte con un seed fisso tra i punti validi e le potenze dal 10 al 100%, la migliore, scelta e rimisurata con lo stesso metodo, segna al massimo l'85% delle volte (D18). (U)
5. Punizioni: con il metodo di S8.4, in ciascuna delle tre posizioni di S8.2, la migliore combinazione fuori griglia segna al massimo l'85% delle volte. Il 40-70% di S8.2 vale solo per la griglia. La misura si fa a richiesta, fuori da `npm test`, quando cambiano lancio, contatti, barriera o portiere delle punizioni, e il risultato si riporta nella card (D24). Eccezione accettata: i punti larghi al massimo 0,005 raggi del pallone in cui il tiro sfiora la barriera e la deviazione inganna il portiere (D31). (U a richiesta)

L'utente ha giudicato giusta la difficoltà dei rigori (D21) e, dopo il tuffo a tempo, quella del gioco pubblicato (D32): le soglie restano queste e si rimisurano dopo ogni modifica al tiro o al portiere. Anche il tuffo a tempo (D26) deve rispettarle tutte, S8.5 compreso.

### S9. Solo smartphone
Come visitatore da desktop voglio capire che il gioco va aperto dal telefono.
1. **[P]** Il gioco si avvia se il puntatore principale è il tocco e il lato corto dello schermo è al massimo di 500 px CSS; altrimenti, tablet compresi, compare l'invito ad aprirlo dal telefono e nessun comando di gioco (D13). (E)
2. L'invito mostra l'indirizzo della pagina in forma leggibile. (E)
3. **[P]** Si gioca in verticale. In orizzontale compare l'invito a ruotare il telefono; tornando in verticale prima del tiro la partita riprende con lo stesso punteggio (D13). (E)
4. **[P]** A 360 × 640 e 390 × 844 px CSS tutti i comandi sono visibili senza scorrere, e pulsanti e scelte misurano almeno 44 × 44 px. (E)
5. **[P]** Trascinare o tenere premuto sui comandi non provoca scorrimento, zoom o selezione di testo. (E, M)
6. Il gioco funziona nelle ultime due versioni principali di Safari per iOS e Chrome per Android (D13). (E con i motori WebKit e Chromium, M su un telefono reale)

### S10. Pubblicazione
Come utente voglio aprire il gioco da un indirizzo pubblico.
1. **[P]** L'indirizzo GitHub Pages del repository risponde 200 in HTTPS e, su viewport smartphone, permette di completare un tiro. (E)
2. **[P]** Tutte le risorse si caricano da quell'indirizzo senza errori 404 né errori in console. (E)
3. **[P]** Durante il gioco non parte alcuna richiesta verso altri domini (D14). (E)

### S11. Numero di versione
Come proprietario del gioco voglio leggere la versione nella schermata iniziale, per controllare quale è stata rilasciata.

Richiesta dell'utente del 2026-12-30, successiva alla consegna. La versione ha la forma `x.y.z`: maggiore, minore, patch. Per **soli documenti** si intendono i commit che toccano solo `docs/**`, `**/*.md` e `.claude/**`, cioè i file che non fanno partire la pubblicazione.
1. La schermata di scelta della modalità mostra la versione in forma `x.y.z`, per intero e senza scorrere a 360 × 640 e 390 × 844 px CSS, senza coprire titolo e scelte. Si vede all'avvio e dopo "Cambia modalità". (E)
2. La versione non compare durante la serie, a fine serie né nell'invito per desktop e tablet (D34). (E)
3. La versione mostrata è quella dichiarata nel codice da cui è fatta la build: il numero si scrive in un solo punto. (E) Dopo ogni pubblicazione, l'indirizzo di S10.1 mostra la versione dichiarata nel commit pubblicato di main. (M)
4. Un commit che contiene almeno un file diverso dai documenti aumenta di 1 la patch, e il nuovo numero fa parte dello stesso commit: da 1.0.9 si passa a 1.0.10, senza riporto sulla minore. (U, su un repository di prova)
5. Un commit di soli documenti lascia invariati la versione e tutti i file diversi dai documenti. (U, su un repository di prova)
6. L'aumento automatico non cambia mai maggiore e minore, che si modificano solo a mano; dopo una modifica a mano, l'aumento riparte dal numero scritto. (U, su un repository di prova)
7. La versione di partenza è 1.0.0: il primo commit di codice con l'aumento attivo porta a 1.0.1 (D35). (M)

I numeri pubblicati possono non essere consecutivi: una card può avere più commit (D36).

## Primo traguardo: prototipo
Un rigore giocabile e pubblicato su Pages. Raggiunto e provato dall'utente il 2026-12-27. Comprendeva tutti e soli i criteri **[P]**, con due comportamenti provvisori (D15), da non verificare più una volta sostituiti:
- la pagina apriva direttamente un rigore, senza scelta della modalità;
- dopo l'esito compariva "Riprova", che preparava un nuovo rigore, senza punteggio né serie.

I due comportamenti non fanno parte del gioco completo: la serie (S7.4-S7.7) sostituisce "Riprova", la scelta della modalità (S1) sostituisce l'apertura diretta su un rigore.

### Prova dell'utente, 2026-12-27
Sul proprio iPhone, con Safari; modello e versione di iOS non indicati.
- S9.5, controllo manuale: superato. Trascinare sul pallone e tenere premuto "Tira" non provoca scorrimento, zoom o selezione.
- S9.3: l'invito in orizzontale si legge bene.
- Confermati: mira dal solo punto sul pallone (D17), secondo dito ignorato (D20), difficoltà e, per ora, barra della potenza (D21), titolo (D22).
- Da cambiare: nei rigori non si può sbagliare di lato, ed è poco credibile. Lo coprono S4.10, S5.6-S5.9, S6.9, S7.8 e S8.4, che non fanno parte del prototipo.
- S9.6, controllo manuale: il prototipo dei rigori funziona in Safari su un iPhone reale. Il gioco completo è stato provato il 2026-12-30 (vedi sotto).

## Prova dell'utente su rigori e punizioni, 2026-12-30
- Da cambiare: "il portiere inizia a muoversi subito dopo il calcio e, quando azzecca la posizione sembra che lo sappia e rimanga proprio in attesa del pallone". Misurato sul codice: con la zona indovinata aspetta in posizione da 0,16 a 0,87 s nei rigori e da 0,43 a 1,45 s nelle punizioni dal centro a 22 m.
- Approvato dall'utente per entrambe le modalità: preparazione che non rivela il lato, tuffo al momento giusto, errore sui tempi, mira meno precisa. Lo coprono S5.2, S5.10-S5.14 e S6.7 (D26).
- Confermati nella prova successiva, sulla versione pubblicata con il tuffo a tempo: "ora il portiere sembra naturale, la difficoltà va bene". Nessuna modifica richiesta (D32).
- Punizioni confermate sull'iPhone ("sì, le punizioni vanno bene"): serie completata; porta, portiere e barriera ben visibili da lontano.
- S9.5, controllo manuale: superato in entrambe le modalità. Anche nelle punizioni la pagina resta ferma mentre si trascina e si tiene premuto "Tira".
- S9.6, controllo manuale: superato su iPhone con iOS 27.2. **Limite dichiarato alla consegna**: il gioco non è stato provato su un telefono Android reale; Android è coperto solo dai test automatici con Chromium (D33).
- Ancora senza risposta, ma non bloccano la consegna: utilità del tiro sopra la barriera e modello di telefono.

## Fuori ambito
Il brief non li chiede; aggiungerli richiede l'approvazione dell'utente.
- Giocare come portiere, multigiocatore, squadre o tornei.
- Livelli di difficoltà selezionabili, ribattute, tempo limite per tirare.
- Record salvati, classifiche, account, statistiche d'uso.
- Audio e vibrazione, installazione come app, uso senza rete.
- Lingue diverse dall'italiano.
- Versione giocabile su desktop o tablet.

# Specifica: minigioco punizioni e rigori

Stato: approvata dall'utente il 2026-12-26, compresa D04; aggiornata il 2026-12-27 dopo la sua prova del prototipo (vedi "Primo traguardo") e il 2026-12-30 con il tuffo a tempo del portiere, approvato dall'utente (D26) e confermato dopo la prova (D32); lo stesso giorno, dopo la consegna, aggiunti il numero di versione (S11) e la scena più realistica (S12-S16) chiesti dall'utente. Il 2026-12-31 l'utente ha approvato portiere e barriera più realistici (S17) e la divisione in due card. Il 2027-01-02, provato il nuovo aspetto (#59), ha approvato lo stacco senza filo chiaro, la rimozione dei bordi d'esito e movimenti più morbidi (S7.9, S17.26, S18). Fonte: `docs/brief.md`.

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
2. **[P]** Il portiere non si sposta prima del tiro e inizia a muoversi entro 0,3 s dalla partenza; la preparazione di S5.10 conta come movimento, il tuffo può iniziare dopo (D08, D26). Con la card del movimento sul posto (S17) il disegno può muoversi sul posto in mira (S17.13-S17.19); nella simulazione il portiere resta fermo. (U)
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
5. Barriera e portiere sono visibili e fermi prima del tiro. Con la card del movimento sul posto (S17) diventa: sono visibili e restano al loro posto; nella simulazione sono fermi, il disegno si muove solo come in S17.13-S17.18, e con il movimento ridotto è fermo. (U, E)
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
6. Il tiro successivo si prepara da solo 2 s dopo la comparsa dell'esito (tolleranza 0,5 s) (D01). Contano solo i secondi in cui l'esito è visibile: con la pagina in secondo piano o sotto l'invito a ruotare il telefono il conto si ferma, poi riprende da dov'era. Un tocco non abbrevia l'attesa. Lo stesso vale per il passaggio alla fine della serie dopo il quinto tiro (D25). Con la #66, dopo una presa il conto parte dall'esito anticipato (S16.12). (E)
7. Dopo il quinto tiro compaiono il risultato ("3 su 5") e le scelte "Rigioca" (stessa modalità, punteggio a zero) e "Cambia modalità" (D02). (E)
8. Con esito "Fuori" la frase del riquadro dice dov'è finito il pallone, visto da chi calcia: a sinistra della porta, a destra, sopra la traversa, oppure non è arrivato alla porta. Se è fuori sia di lato sia in alto, vale il lato. Titolo, valore dell'esito e punteggio non cambiano (D19). (U per la scelta, E per il testo)
9. Con "Parata", presa o respinta, e con "Barriera" non compare alcun bordo, alone o cambio di colore attorno a portiere e giocatori: le figure sono disegnate come prima del riquadro. L'esito lo dicono titolo, frase e icona del riquadro, invariati, oltre a ciò che fanno pallone e figure. I segnali di "Gol" e "Palo" restano quelli di prima (D66). (E)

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

## Scena più realistica
Richiesta dell'utente del 2026-12-30, successiva alla consegna. Si realizza in quest'ordine: erba (S13), porta (S14), pubblico (S15, #58), caduta e presa del portiere (S16, #66), portiere e barriera (#59 per l'aspetto; poi, dopo la prova del 2027-01-02, la card dello stacco e dei bordi d'esito, la card dei movimenti morbidi e la #69 del movimento sul posto, D60, D70), pallone (#61). Lo stile è un'**illustrazione curata**: disegno con luci, ombre e trama, pulito e leggibile su schermo piccolo; non quasi fotografico (D37). Resta sera.

**Formati**: 320 × 568, 360 × 640, 390 × 844 e 430 × 932 px CSS. **Versione di confronto**: 1.0.1, tag `v1.0.1`. **A riposo**: com'è la rete prima del tiro.

### S12. Regole comuni della scena
Come giocatore voglio una scena più bella che si legga bene come prima, per continuare a valutare il tiro. Ogni card della scena rispetta tutti questi criteri, per ciò che modifica.
1. Ogni miglioria è presente sia nei rigori sia nelle punizioni, da tutte e tre le zone di partenza, in ogni formato. (E)
2. La simulazione non cambia: a parità di modalità, seed e comandi, esito, istante dell'esito e posizioni simulate di pallone, portiere e barriera sono identici alla versione di confronto. Il criterio riguarda la simulazione, non il disegno, che con la #66 se ne stacca come dice S16.21, né l'istante in cui l'esito compare sullo schermo dopo una presa (S16.12). I test di S4-S8 passano senza modificare soglie o valori attesi della simulazione. (U)
3. Contrasto con il prato di almeno 3:1, in ogni formato e in entrambe le modalità, per: linee del campo e dischetto, pallone, maglia del portiere. Il colore del prato è la media di ogni riquadro di 8 × 8 px CSS accanto all'elemento, ombre comprese; vale il riquadro peggiore. Con la #59, per la maglia ombreggiata vale S17.10. Per i giocatori della barriera vale solo S17.10: la soglia di 3:1 sul loro bordo è superata (D67). (E)
4. L'ombra del pallone resta distinguibile, perché ne mostra l'altezza: il suo contrasto con il prato attorno non è inferiore a quello della versione di confronto. (E)
5. Inquadratura, spessori minimi delle linee, comandi e segnali dell'esito restano quelli attuali; il segnale del gol cambia come dice S14, con la #58 si aggiunge l'esultanza del pubblico (S15.7) e i bordi attorno alle figure con "Parata" e "Barriera" sono tolti (S7.9). (E)
6. Nessuna risorsa esterna: S10.2 e S10.3 restano validi. (E)
7. Il gioco resta fluido. In Chromium con processore rallentato 4 volte, a 390 × 844 con densità 3, dalla mira a 2 s dopo un gol, almeno il 95% degli intervalli tra fotogrammi dura al massimo 20 ms; se nella stessa prova la versione di confronto non ci arriva, la sua percentuale non peggiora di oltre 5 punti. Si misura per entrambe le modalità, a richiesta, e il risultato si riporta nella card. (E a richiesta) Sull'iPhone dell'utente, in una serie per modalità, non si vedono scatti. (M)
8. La scena funziona nei browser di S9.6, senza errori in console. (E con WebKit e Chromium)
9. L'utente, sul proprio iPhone, trova la scena coerente con lo stile scelto e riconosce senza sforzo pallone, linee, portiere e barriera in entrambe le modalità. (M)

### S13. Erba
Come giocatore voglio un prato che sembri erba, per sentirmi in campo.
1. Vicino al pallone fermo si distinguono i singoli fili d'erba. (M) Nel prato entro 1 m dal pallone, dentro una sola striscia, la luminosità varia da punto a punto: non è una tinta piatta. (E)
2. I fili sfumano con la distanza: dentro una sola striscia, la variazione di luminosità tra pixel vicini non aumenta passando dal pallone, a metà strada, alla linea di porta, e accanto al pallone è almeno doppia che alla linea di porta. (E)
3. Le strisce del taglio restano: parallele alla porta, larghe 3 m, alternate in due verdi. In ogni coppia di strisce vicine visibili, il colore medio di quella chiara è più luminoso di quello della scura. (E)
4. L'erba non si muove e non sfarfalla: prima del tiro, due immagini della scena a 1 s di distanza hanno il prato identico; durante il volo e dopo l'esito cambia solo dove passano pallone, scia, giocatori, ombre e segnali. Con la card del movimento sul posto (S17) il confronto prima del tiro esclude la zona delle figure. (E)
5. A parità di scenario e di formato il prato è sempre lo stesso, anche dopo "Rigioca" e dopo aver ruotato il telefono e averlo rimesso in verticale. (E)
6. Con il movimento ridotto l'erba è identica. (E)
7. Non ci sono zone consumate, luci da stadio o bordi delle strisce sfumati: l'utente non li ha scelti (D38). (M)

**Prova dell'utente sull'erba, 2026-12-30**: versione 1.0.3, sul proprio iPhone. Risposta alle domande su stile, leggibilità e scatti: "l'erba va bene, nessuno scatto, procedi con la porta". Il giudizio è generale, senza distinguere rigori e punizioni. Vale per l'erba: S12.7 e S12.9 si ripetono per ogni card della scena.
- S12.7, controllo manuale: superato, nessuno scatto.
- S12.9, controllo manuale: superato; stile confermato anche per le card successive (D42), nessun problema di leggibilità segnalato.
- S13.1 e S13.7, controllo manuale: superati in base al giudizio generale "l'erba va bene"; l'utente non ha commentato a parte i singoli fili né l'assenza di zone consumate, luci da stadio e bordi sfumati.

### S14. Porta
Come giocatore voglio una porta che sembri vera e una rete che reagisca al gol, per godermi il tiro riuscito.

**Pali**
1. Pali e traversa appaiono tondi: nello spessore, a pallone lontano, si distinguono una parte in luce e una in ombra, con la luce dallo stesso lato su entrambi i pali. (E, M)
2. Ogni palo proietta la propria ombra sul prato: parte dalla sua base, ha la stessa direzione per i due pali e non si confonde con una linea del campo. Dove l'ombra incrocia una linea vale ancora S12.3. (E, M)
3. La porta mantiene le misure di S4.1: i bordi interni di pali e traversa sono dove li pone la simulazione, con tolleranza di 1 px CSS. (E)
4. Almeno metà dello spessore di pali e traversa ha un contrasto di almeno 3:1 con ciò che c'è dietro, cielo, tribuna o prato. Con esito "Palo" il segnale attuale resta riconoscibile. (E)

**Rete a riposo**
5. La rete è morbida: pende e si incurva tra i punti in cui è fissata. In ogni formato e in entrambe le modalità almeno una parte si scosta di 2 px CSS o più dalla rete a griglia diritta. (E)
6. La rete parte da pali e traversa, arriva a terra e non entra nella porta davanti alla linea. Non si aggiungono sostegni dietro la porta (D39). (U, M)
7. Attraverso la rete si vede il fondo. La rete non passa mai davanti a portiere, linea di porta o pallone che le stanno davanti. (E)
8. Prima del tiro la rete è ferma; dietro, il pubblico può muoversi (S15.11). (E)

**Rete sul gol**
9. Quando, dopo un gol, il pallone tocca la rete, questa si gonfia verso l'esterno; il punto di massimo spostamento è a non più di 0,3 m da quello toccato. Vale per fondo, fianchi e tetto. (U)
10. Il rigonfiamento sostituisce l'ondeggiamento attuale, comincia entro 50 ms dal tocco, per ogni gol in cui il pallone tocca la rete, e si vede: al massimo sposta la rete di almeno 4 px CSS per un gol al 50% di potenza che arriva al fondo senza aver toccato prima palo, traversa, portiere o barriera, in ogni formato e in entrambe le modalità. Dopo una deviazione lo spostamento può essere minore, perché il pallone può arrivare quasi fermo (D43). (U, E)
11. Il pallone non attraversa la rete: durante e dopo il rigonfiamento il suo centro resta dal lato interno, poi cade a terra dentro la porta. È tollerata un'uscita rara e breve (D44): il centro supera la rete di non più di 2 cm e per non più di 40 ms in tutto, in non più di 1 gol ogni 5.000, su almeno 25.000 gol a seed fissi che comprendono entrambe le modalità. Con il movimento ridotto nessuna tolleranza. (U)
12. La rete torna a riposo, o resta appena appoggiata al pallone, ed è ferma entro 1,9 s dalla comparsa dell'esito: il tiro successivo (S7.6) comincia con la rete a riposo. (U, E)
13. Se è gol ma il pallone non raggiunge la rete, la rete resta a riposo. (U)
14. Con "Parata", "Palo", "Barriera" e "Fuori" la rete resta a riposo in ogni istante, anche se il pallone finisce contro l'esterno della rete, che continua a non attraversare. (U, E)

**Movimento ridotto**
15. Con `prefers-reduced-motion: reduce` la rete non si gonfia e resta a riposo anche sul gol; pali, ombre e forma della rete sono identici e il pallone si ferma comunque dentro la rete. (E)

**Prova dell'utente sulla porta, 2026-12-30**: versione 1.0.7, sul proprio iPhone. Risposta alle domande su rete a riposo e sul gol, fianco della rete che sporge oltre il palo, pali tondi e ombre, fluidità: "la porta va bene, nessuno scatto, chiudi la card 62". Il giudizio è generale, senza distinguere rigori e punizioni. Vale per la porta: S12.7 e S12.9 si ripetono per ogni card della scena.
- S12.7, controllo manuale: superato, nessuno scatto.
- S12.9, controllo manuale: superato in base al giudizio generale; nessun problema di stile o leggibilità segnalato.
- S14.1, S14.2 e S14.6, controllo manuale: superati in base al giudizio generale "la porta va bene"; l'utente non ha commentato a parte pali, ombre e rete. Nessuna modifica chiesta per il fianco della rete che sporge oltre il palo.

### S15. Pubblico
Come giocatore voglio una tribuna piena che si muove ed esulta ai miei gol, per sentirmi in uno stadio.

Card #58. Criteri approvati dall'utente il 2026-12-30, sulla base di un riassunto: "ok approvo i criteri del pubblico, procedi" (D45-D47). Le misure in px sono px CSS e valgono in ogni formato e in entrambe le modalità. **Ondeggiare**: spostarsi di poco sul posto, avanti e indietro. **Zona del pubblico**: la parte della scena in cui si vede la tribuna, anche attraverso la rete, compreso lo spazio raggiunto da braccia e saltelli.

**Aspetto**
1. Dietro la porta e ai suoi lati, da un bordo all'altro della scena, la tribuna è piena di spettatori: non si vedono zone vuote più larghe di uno spettatore. Si vede anche attraverso la rete. Ai piedi della tribuna è ammesso un parapetto liscio e fermo, senza scritte né marchi, alto al massimo 12 px nei rigori e 8 px nelle punizioni: la tribuna piena si controlla sopra di esso, e per il parapetto valgono i contrasti di S15.13 e S15.14 (D48). (E, M)
2. Si riconoscono persone, con testa e busto, in proporzione con la distanza della tribuna, e non una trama di macchie. (M)
3. Gli abiti hanno almeno 5 colori diversi, scuri e poco accesi, mescolati senza formare scritte, disegni o blocchi di tifoseria. Non ci sono bandiere, striscioni, scritte o marchi (D45). (E per i colori, M)
4. A parità di scenario e di formato gli spettatori sono gli stessi, con gli stessi posti e colori, anche dopo "Rigioca" e dopo aver ruotato il telefono e averlo rimesso in verticale. (E)

**Movimento**

5. In mira, durante la carica e durante il tiro il pubblico ondeggia: ogni spettatore che si muove si sposta in tutto di 1-3 px, con un ciclo di almeno 2 s. Si muove almeno metà degli spettatori, non tutti insieme. (U, E)
6. Il pubblico non dà indizi: fino alla comparsa dell'esito il movimento non dipende da punto scelto, potenza, traiettoria, zona del portiere o esito. (U)
7. Al gol esulta: entro 0,3 s dalla comparsa dell'esito, e mai prima, comincia ad alzare le braccia e a saltellare; entro 0,6 s almeno tre quarti degli spettatori hanno le braccia alzate. I saltelli sono alti 3-10 px e non tutti insieme. (U, E)
8. L'esultanza dura fino al tiro successivo, circa 2 s, senza allungare l'attesa di S7.6. Il nuovo tiro comincia con il pubblico che ondeggia. Dopo il quinto tiro è uguale e finisce quando compare la fine serie, dove il pubblico non si vede (D46). (E)
9. Con "Parata", "Palo", "Barriera" e "Fuori" non c'è alcuna reazione: continua a ondeggiare come in S15.5 fino al tiro successivo o alla fine della serie (D46). (U, E)
10. Il movimento è continuo: nessuno scatto quando si passa da mira a tiro, da tiro a esito e da ondeggiare a esultare. (U, M)

**Che cosa resta fermo**

11. Si muove solo il pubblico. Prima del tiro, e da 1,95 s dopo l'esito fino al cambio di tiro o di schermata, due immagini della scena sono identiche fuori dalla zona del pubblico. Dentro la zona, pali, traversa, rete, portiere e barriera non cambiano posizione né forma: attraverso la rete cambia solo ciò che c'è dietro. Con la card del movimento sul posto (S17) portiere e barriera si muovono sul posto in mira e nella carica: prima del tiro il confronto esclude anche la zona delle figure; da 1,95 s dopo l'esito, e sempre con il movimento ridotto, sono ferme come qui richiesto. (E, U per la rete)
12. Il pubblico sta sempre dietro a porta, rete, pallone, scia, portiere e barriera, anche mentre esulta, e non copre il prato. (E)

**Leggibilità**

13. Contro il pubblico, fermo o in movimento, il contrasto con il colore medio di ogni riquadro di 8 × 8 px della zona, nel caso peggiore, è di almeno: 4,5:1 per il pallone in aria; 3:1 per maglia e guanti del portiere; 2:1 per le linee della rete. Per pali e traversa vale S14.4; con la #59, per la maglia ombreggiata vale S17.10. Per i giocatori della barriera vale solo S17.10 (D67). (E)
14. Nessun punto del pubblico, visi e mani compresi, si può scambiare per il pallone: ciascuno ha con il pallone un contrasto di almeno 3:1. (E)
15. Il pubblico non distrae dalla mira: finché ondeggia, la luminosità media di ogni riquadro di 40 × 40 px della zona varia al massimo del 10%, e niente lampeggia, neppure durante l'esultanza. (E) L'utente, sul proprio iPhone, mira e segue il pallone in aria senza essere disturbato. (M)

**Movimento ridotto**

16. Con `prefers-reduced-motion: reduce` il pubblico è lo stesso ma resta fermo in ogni momento, anche al gol: prima del tiro, e da 1,95 s dopo l'esito, due immagini dell'intera scena sono identiche (D47). (E)

**Fluidità e consumo**

17. S12.7 vale con il pubblico in movimento; la misura comprende almeno 5 s di mira prima del tiro. (E a richiesta, M)
18. Con la pagina in secondo piano, sotto l'invito a ruotare il telefono, nella scelta della modalità e a fine serie il pubblico non viene animato. Al ritorno sul tiro riprende da dov'era, senza scatti; l'esultanza si ferma e riprende insieme al conto di S7.6 (D47). (E)
19. In mira il gioco non tiene occupato il telefono: nelle condizioni di S12.7 il lavoro del processore occupa in media al massimo il 25% del tempo, su 10 s senza toccare lo schermo. Misurato: 9,9% nei rigori e 7,2% nelle punizioni; il risultato si riporta nella card. (E a richiesta) Dopo 5 minuti di gioco l'iPhone dell'utente non scalda in modo evidente. (M)

**Regole comuni.** Valgono tutti i criteri di S12. In particolare la simulazione resta identica alla 1.0.1 (S12.2), con il pubblico in movimento e con il movimento ridotto, e il pubblico non richiede risorse esterne (S12.6). Non c'è audio (D46).

**Prova dell'utente sul pubblico, 2026-12-31**: versione 1.0.12, sul proprio iPhone. Le domande riguardavano pubblico e movimento, distrazione in mira, esultanza e scatti, parapetto, leggibilità e calore del telefono, su circa 5 minuti di gioco. Alla domanda "l'hai provato sull'iPhone nella 1.0.12? Se va bene, chiudo la scheda" ha risposto: "si chiudi la scheda". Il giudizio è generale: non ha commentato i singoli punti, né distinto rigori e punizioni.
- S12.7 e S15.17, controllo manuale: superati in base al giudizio generale; nessuno scatto segnalato.
- S12.9, controllo manuale: superato in base al giudizio generale; nessun problema di stile o leggibilità segnalato.
- S15.1, S15.2, S15.3 e S15.10, parti manuali: superate in base al giudizio generale; l'utente non ha commentato a parte tribuna, persone, colori, movimento e parapetto. Il parapetto resta (D48).
- S15.15, parte manuale: superata in base al giudizio generale; nessun disturbo segnalato in mira o con il pallone in aria.
- S15.19, parte manuale: superata in base al giudizio generale; nessun calore evidente segnalato.

### S16. Caduta, presa e rialzata del portiere
Come giocatore voglio che il portiere cada a terra, trattenga il pallone quando lo ha fermato e si rialzi, perché il tuffo sembri vero.

Card #66. Criteri approvati dall'utente il 2026-12-30, sulla base di un riassunto: "ok approvo i criteri del tuffo, procedi" (D49, D50). Richiesta: "quando il portiere si butta rimane a mezz'aria. Non mi sembra naturale" (refusi corretti); poi "per il tuffo cambiamo solo quello che si vede dopo l'esito"; infine, saputo che l'esito compare dopo il tocco, "va bene B": il disegno cambia già dal tocco o dalla fine del tuffo (D49). Simulazione, esiti, punteggio e difficoltà non cambiano; l'istante in cui compare l'esito cambia solo nella presa, dove è anticipato (S16.12). Vale per rigori e punizioni. Soglie riviste con le misure del prototipo (D51-D53). Raccolta da terra, pallone fermato e scritta anticipata sono stati accettati dall'utente il 2026-12-31: "va bene così, continua con il pubblico" (D51, D54). Termini:
- **in volo**: il portiere ha iniziato un tuffo laterale e non è a terra;
- **a terra**: il corpo poggia sul prato, disteso o su un fianco;
- **tocco**: il contatto tra portiere e pallone nella simulazione; contatti a meno di 0,10 s l'uno dall'altro sono un solo tocco, che vale dal primo;
- **stacco**: l'istante da cui il disegno del portiere non segue più la simulazione. È il tocco; con più tocchi, l'ultimo entro 0,20 s dalla fine del tuffo; in una presa, il tocco che la decide; senza tocchi, la fine del tuffo. Per non cadere sul pallone il portiere può aspettare in aria ancora un po'. Lo stacco non arriva mai più di 0,20 s dopo la fine del tuffo, attesa compresa (D52);
- **tiro lento**: al tocco il pallone va al massimo a 15 m/s; **tiro centrale**: al tocco va al massimo a 22 m/s ed è a non più di 1 m, in orizzontale, dal centro del corpo del portiere;
- **presa**: la parata in cui il portiere trattiene il pallone, secondo S16.6. Ogni altra parata è una **respinta**.

**Caduta**
1. Dallo stacco, con ogni esito, un portiere in volo prosegue il movimento, cade e arriva a terra entro 0,8 s. Se l'esito compare a tuffo in corso, è a terra entro 1,25 s dall'esito. Non resta mai fermo in aria per più di 0,20 s, il tempo in cui può aspettare il pallone (S5.11) o evitare di cadergli sopra. (U, E)
2. Nessuno scatto: allo stacco posizione, inclinazione e velocità del corpo sono quelle dell'istante prima, se si stava muovendo; se era fermo in aria comincia subito a cadere. La comparsa dell'esito non produce salti nel movimento. Dallo stacco al nuovo tiro, in 1/60 di secondo, nessuna parte del corpo si sposta di oltre 0,15 m, con due eccezioni: testa e piedi fino a 0,20 m nei primi 0,1 s, perché proseguono la velocità del tuffo; mani fino a 0,25 m in ogni momento (D52). (U, M)
3. La caduta è plausibile: in discesa accelera verso il basso tra 7 e 13 m/s², il corpo non supera 7,5 m/s e non sale oltre 0,1 m sopra il punto più alto previsto dal tuffo. (U)
4. A terra ammortizza: risale al massimo di 0,1 m, una volta sola, e scivola al massimo di 0,5 m nella direzione del tuffo. (U)
5. Nessuna parte va sotto il prato di oltre 2 cm. Caduta e scivolata non lo portano attraverso un palo più di quanto lo fosse già allo stacco, non lo portano dietro la linea di porta e non muovono la rete. Nella presa mani e pallone, che stanno più avanti del corpo, possono passare davanti al palo, mai attraverso. Il portiere ha un'ombra a terra che lo segue: c'è già in mira, per non comparire di colpo, non è più scura di quella del pallone e rispetta S12.3 e S12.4 (D53). (U, E)

**Pallone**

6. C'è presa solo se l'esito è "Parata" e vale almeno uno dei due casi seguenti; altrimenti c'è respinta (D51). (U)
   - **Pallone bloccato**, quando valgono tutte queste condizioni:
     - il tiro è lento o centrale;
     - il pallone tocca mani, braccia o busto e arriva frontale: la sua direzione forma al massimo 45° con la perpendicolare al corpo nel punto toccato. Chi è rimasto al centro prende anche il pallone che gli arriva sulle gambe: è la **raccolta da terra**. Il tocco di testa non vale;
     - quel tocco è l'ultimo contatto del tiro: dopo, nella simulazione, il pallone non tocca più portiere, pali, traversa o barriera e non supera la linea di porta.
   - **Pallone fermato**: l'ultimo contatto è del portiere e, nella simulazione, il pallone si ferma lì vicino, a non più di 0,6 m dal punto toccato e di 0,45 m dal piano della porta. Gli 0,6 m si misurano in pianta, cioè in orizzontale: l'altezza del tocco non conta (D56).
7. Nella presa il pallone disegnato, dal tocco che la decide, non segue più quello simulato: resta a contatto con mani o busto, arriva al petto con un movimento continuo e vi resta fino al nuovo tiro. Chi è in volo lo tiene mentre cade e si rialza; chi è in piedi lo porta al petto senza cadere; nella raccolta si china, lo prende da terra con le mani e si raddrizza. L'ombra segue il pallone disegnato. La scia no: dal tocco che decide la presa non si allunga più, si dissolve entro 0,2 s senza sparire di colpo e non ricompare fino al nuovo tiro (D55). (U, E)
8. Nella respinta, e con ogni altro esito, il pallone disegnato segue la simulazione fino all'esito; dopo prosegue dalla posizione e con la velocità che ha, cade a terra e rotola, oppure esce. Non viene raccolto e non resta mai fermo in aria. Resta la regola di D16: se torna in campo ed è ancora in aria 1,5 s dopo l'esito, sparisce. (U, E)
9. Pallone e portiere disegnati restano coerenti: il pallone non entra nel corpo di oltre 2 cm e non rimbalza dove il portiere non c'è più. Prima dell'esito sono tollerate eccezioni in non più di 1 tiro ogni 1.000 per modalità, sulla griglia di S8. Dopo l'esito, senza presa, sono tollerate eccezioni rare entro i limiti che seguono (D61, D63). Si misurano con `npm run test:prese` su almeno 400.000 tiri per modalità, generati come nel gioco, a seed fissi, contando solo il pallone visibile; le frequenze sono sul totale dei tiri della modalità e i tre limiti valgono ciascuno per conto suo (U a richiesta):
   - oltre i 2 cm: nei gol in non più di 1 tiro ogni 1.000; con tutti gli altri esiti insieme in non più di 1 tiro ogni 10.000;
   - oltre 0,10 m, con qualsiasi esito: in non più di 1 tiro ogni 5.000, e mai oltre 0,30 m;
   - oltre i 2 cm per più di 0,30 s in tutto il tiro, negli esiti diversi dal gol: in non più di 1 tiro ogni 50.000. La profondità di questi casi non ha un limite a parte: valgono quelli del punto precedente.

   Nella presa nessuna eccezione. (U)
10. Con esito "Parata" il pallone non si vede mai entrare in porta: se è davanti alla linea ci resta, compreso quello tenuto; se l'ha superata fuori dai pali, prosegue all'esterno. (U, E)
11. Il disegno non anticipa un esito sbagliato: a ogni presa segue sempre "Parata". Se dopo il tocco il pallone finisce in porta, sul palo o sulla barriera, si vede una respinta; anche se torna sul portiere, a meno che poi si fermi lì (pallone fermato, S16.6). (U)
12. Nella presa l'esito compare quando il pallone è bloccato: 0,35 s dopo il tocco che la decide (tolleranza 0,05 s), oppure nell'istante in cui finisce il tiro simulato, se viene prima. Non compare mai dopo l'istante di oggi, né prima che il pallone sia tra le mani o contro il corpo. Con la respinta e con tutti gli altri esiti compare nello stesso istante di oggi. Il riquadro compare sempre insieme all'esito, mai prima, e non c'è alcun bordo sul portiere (S7.9, D66); dopo una parata i gol segnati non cambiano e il numero del tiro avanza con il tiro successivo (D54). Valore e titolo restano "Parata"; con la presa la frase è "Il portiere ha bloccato il pallone.", con la respinta quella attuale. (U, E)
13. La presa si vede davvero: in ciascuna modalità, tra le parate della griglia di S8 su tiri lenti o centrali, almeno la metà è una presa. Misurato sul prototipo: 85-88% nei rigori e 90% nelle punizioni, con raccolta da terra e pallone fermato (D51). (U a richiesta)
14. Nella presa il pallone si riconosce: almeno metà resta scoperta e il suo bordo ha un contrasto di almeno 3:1 con la maglia. (E)

**Rialzata**

15. Con ogni esito il portiere caduto si rialza dov'è: con il pallone dopo una presa, a mani vuote negli altri casi. Può cominciare anche prima che compaia l'esito. Il movimento passa da una posizione d'appoggio, dura almeno 0,4 s e non ha scatti. (U, M)
16. Chi è rimasto al centro o si era solo piegato non cade: dallo stacco, o dall'esito se non si è tuffato, torna in piedi con le braccia abbassate, o con il pallone al petto dopo una presa. (U)
17. Entro 1,9 s dalla comparsa dell'esito, anticipata o no, il portiere è in piedi e fermo, con qualsiasi esito. L'attesa di S7.6 resta di 2 s dalla comparsa: dopo una presa anche il tiro successivo, o la fine della serie, arriva prima di altrettanto. Il nuovo tiro comincia con il portiere alla sua partenza. Dopo il quinto tiro vale lo stesso, prima della fine serie. (U, E)

**Gol e barriera**

18. Con il gol il portiere cade e si rialza mentre la rete si gonfia: S14.9-S14.13 restano validi e il portiere non tocca né il pallone in rete, salvo la tolleranza di S16.9, né la rete. (U, E)
19. La barriera non cambia nella simulazione: completa il salto come oggi e resta ferma (D40). Il disegno del salto può flettersi come in S18 e poi resta fermo. (U)

**Movimento ridotto**

20. Con `prefers-reduced-motion: reduce` il portiere in volo cade a terra dallo stesso stacco e negli stessi tempi, senza ammortizzare né scivolare, e vi resta fermo fino al nuovo tiro, con il pallone al petto dopo una presa. Non si rialza. Presa e respinta sono le stesse (D50). (U, E)

**Regole comuni**

21. Valgono tutti i criteri di S12. La scelta tra presa e respinta serve solo al disegno: legge la simulazione e non la modifica, non usa altro caso e a parità di tiro è sempre la stessa. Il confronto con la 1.0.1 (S12.2) e i criteri su movimento del portiere e difficoltà (S5, S6, S8) riguardano la simulazione. Il disegno coincide con la simulazione fino allo stacco per il portiere, e fino al tocco di una presa, o altrimenti all'esito, per il pallone (con S17 fanno eccezione lo scostamento del movimento sul posto, S17.14 e S17.19, e le sporgenze di S17.6; con la card dei movimenti morbidi anche gli scostamenti di posa di S18, entro i suoi limiti). L'esito mostrato è sempre quello simulato; solo nella presa compare prima che la simulazione finisca (S16.12), senza cambiarla. (U)
22. Da 1,95 s dopo l'esito la scena è ferma, pubblico escluso (S15.11). Con la pagina in secondo piano o sotto l'invito a ruotare il telefono il movimento si ferma e poi riprende insieme al conto di S7.6. (E)
23. S12.7 vale anche misurando fino a 2 s dopo una parata con caduta. (E a richiesta) L'utente, sul proprio iPhone, trova naturali caduta, presa e rialzata in entrambe le modalità e non vede scatti. (M)

### S17. Portiere e barriera più realistici
Come giocatore voglio che portiere e barriera sembrino uomini veri, leggermente vivi mentre miro, per sentirmi davanti ad avversari e non a sagome.

**Criteri approvati dall'utente il 2026-12-31**, sulla base di un riassunto, insieme alla divisione in due card: "si aprovo i criteri di portiere e barriera e la divisione in due schede" (D57-D60). Richiesta dell'utente: "portiere e barriera con uomini più realistici", "leggermente animati" (D37, D40). Il 2026-12-31 ha scelto i colori ("teniamo questi colori": portiere giallo, barriera blu scuro) e il livello di dettaglio ("per ora migliorali ma tieni semplici": niente lineamenti del viso né numeri). Il resto nasce come proposta del progetto, approvata con il riassunto. Le soglie numeriche sono **provvisorie** fino al prototipo. Dopo il prototipo, il 2026-12-31 l'utente ha scelto tra le opzioni proposte "Figura realistica" per il portiere rimasto al centro e "Teste vere" per la barriera, e S17.7 è stato precisato (D62). Le quote del 65% e dell'80% non gli sono state mostrate: sono soglie del progetto, ricavate dalle misure del prototipo (71,1% e 86,1%). Anche la sovrapposizione del pallone che passa accanto (S17.7, D64) è una scelta del progetto non mostrata all'utente. Vale per rigori e punizioni, in ogni formato. Card, in quest'ordine (D60, D70): **aspetto** (#59, S17.1-S17.12, realizzata), **stacco delle figure e bordi d'esito** (card nuova: S17.4, S17.10, S17.26, S7.9), **movimenti morbidi** (card nuova, S18) e **movimento sul posto** (#69, S17.13-S17.23); le regole comuni valgono per tutte. Termini:
- **figura**: il disegno del portiere o di un giocatore della barriera; **sagoma**: la forma con cui la simulazione calcola i contatti, che non cambia;
- **posa ferma**: la posa senza movimento sul posto, quella con il movimento ridotto;
- **zona delle figure**: la parte della scena che una figura può occupare in mira muovendosi, bordo compreso.

**Aspetto (#59)**

1. Proporzioni da uomo adulto: la testa, capelli compresi, è alta tra 1/8 e 1/6,5 dell'altezza della figura in piedi; le spalle sono più larghe dei fianchi; braccia, gambe e busto si distinguono; con le braccia lungo il corpo le mani arrivano tra bacino e metà coscia. (U, M)
2. Ogni figura ha capelli, distinguibili dal viso, e divisa composta da maglia, pantaloncini, calzettoni e scarpe. Non ci sono lineamenti del viso, numeri, nomi, scritte, stemmi o marchi. (M)
3. La divisa e la pelle hanno un volume: una parte in luce e una in ombra, con la luce da sinistra come sui pali (S14.1). Sulla maglia del portiere il contrasto tra le due è almeno di 1,2:1, a 390 × 844 nei rigori. (E, M)
4. Restano i colori attuali: portiere con maglia e calzettoni gialli e pantaloncini scuri, barriera con maglia blu scuro, guanti del portiere azzurri come nella #66, anche in mira. Per lo stacco di S17.26 le tinte si possono schiarire, restando riconoscibili: ciascuna si scosta di non più di 10° di tonalità da quella della 1.0.21 e la maglia in luce della barriera resta scura, con luminanza relativa al massimo di 0,10 (oggi circa 0,03) (D67). (E, M)
5. I giocatori della barriera hanno la stessa divisa e differiscono tra loro in almeno due di questi aspetti: capelli (colore o taglio), carnagione, altezza (almeno 0,03 m). La cima della testa sta tra 1,75 e 1,80 m dai piedi. A ogni tiro, anche dopo "Rigioca" e dopo aver ruotato il telefono, il giocatore in un dato posto è lo stesso; il portiere è sempre lo stesso. (U, M)

**Figura e contatti (#59)**

6. In piedi, piegato, in salto, in tuffo e al centro, fino allo stacco (S16), nessuna parte sporge dalla sagoma di oltre 0,10 m, movimento sul posto compreso, né va sotto il prato. (U)
7. Il pallone non sembra rimbalzare nel vuoto né passare attraverso, salvo i due casi accettati con D62 e quello accettato con D64. Ogni figura copre una quota della propria sagoma non inferiore a quella della 1.0.12 meno 5 punti, tranne il portiere rimasto al centro: almeno 65% a braccia alzate e 80% a metà movimento. Dentro la figura, e tra due giocatori vicini, non si apre alcun varco in cui un pallone stia per intero dentro le sagome senza toccare le figure, salvo quelli che ci sono già nella 1.0.12; lo spazio tra due teste sopra le spalle, che esce dalle sagome, è ammesso. Il pallone disegnato non entra nella sagoma più di quanto ammetta S16.9. Il pallone può però sovrapporsi per un attimo alle parti della figura che sporgono dalla sagoma (S17.6), per esempio spalla o gomito del portiere in tuffo (D64). Si misura su almeno 40.000 tiri per modalità, come nel gioco e a seed fissi, con portiere e barriera insieme; ogni tiro conta una volta sola e la profondità di un tiro è la massima raggiunta. Due conteggi, con limiti entrambi obbligatori: (a) **passa accanto**, il caso in cui il pallone sembra attraversare la figura: tiri in cui il pallone si sovrappone a una figura e in tutto il tiro non ne tocca mai la sagoma; sono non più di 2 ogni 100, e quelli oltre 0,05 m non più di 5 ogni 1.000; (b) **tutte le sovrapposizioni**: i tiri di (a) più quelli in cui il pallone si sovrappone a una figura prima di toccarne la sagoma, contando per questi gli istanti prima del tocco; sono non più di 3 ogni 100, quelli oltre 0,05 m non più di 5 ogni 1.000 e nessuno supera 0,10 m. (U)

**Pose di S16 (#59)**

8. Il nuovo aspetto vale in tutte le pose di S16: in volo, in caduta, a terra, in appoggio, nel raddrizzarsi, in piedi, con il pallone e nella raccolta. Capelli, divisa, colori e proporzioni restano gli stessi; allo stacco e tra una posa e l'altra la figura non cambia di colpo. Le ginocchia non si aprono di lato con il corpo verticale. (U, M)
9. S16.1-S16.23 restano validi senza allargare le soglie, in particolare spostamento massimo per fotogramma, prato, coerenza col pallone, pallone tenuto riconoscibile (S16.14) e tempi della rialzata. (U, E)

**Leggibilità e ombre (#59)**

10. Leggibilità contro prato, pubblico e parapetto, con il metodo di S12.3 e S15.13 (media di ogni riquadro di 8 × 8 px accanto, vale il peggiore) (D67). Soglie dei punti b-d **provvisorie** fino al prototipo. (E)
    - (a) Hanno almeno 3:1 la parte in luce della maglia del portiere, che è almeno metà della maglia, e i guanti contro il pubblico.
    - (b) Ogni giocatore della barriera si stacca dallo sfondo di almeno 2:1 su almeno due terzi del contorno.
    - (c) La testa del portiere si stacca di almeno 2:1 su almeno metà del contorno, e anche su almeno metà della sola parte di contorno con i capelli.
    - (d) Dove due giocatori vicini si toccano o si coprono, su almeno metà del tratto comune si vede il confine: passando dall'uno all'altro la luminosità cambia di almeno 1,5:1.

    Il contorno si misura con i pixel della figura entro 2 px dal bordo. Il modo di ottenere il risultato lo sceglie il designer. La soglia precedente, 3:1 con un bordo continuo, è superata: contro il prato e insieme contro il pubblico, un blu scuro la raggiunge solo con un filo quasi bianco.
11. Ogni figura ha un'ombra a terra che ne segue la posizione: ferma sotto la barriera durante il salto, sotto il corpo del portiere come in S16.5. Nessuna è più scura di quella del pallone, che resta distinguibile (S12.4). (E)
12. L'utente, sul proprio iPhone, trova portiere e barriera più realistici di prima, riconosce i giocatori come persone diverse e distingue senza sforzo portiere, barriera e pallone, anche nel caso peggiore delle punizioni. (M)

**Stacco senza filo chiaro (card nuova)**

26. Nessuna figura appare ritagliata da un bordo bianco, né i giocatori della barriera né la testa del portiere, in nessuna posa (D65):
    - nessun tratto di contorno ha luminanza relativa oltre 0,6 se il materiale subito all'interno non è altrettanto chiaro; (E)
    - in ogni giocatore e nella testa del portiere il contorno più chiaro del materiale subito all'interno (oltre 1,5:1) è al massimo due terzi del totale, quindi non gira tutt'attorno; (E)
    - l'utente, sul proprio iPhone, non vede più bordi bianchi e continua a distinguere senza sforzo barriera sul prato, giocatori vicini tra loro e testa del portiere contro il pubblico, riconoscendo giallo e blu scuro. (M)

    S17.6 e S17.7 restano validi: lo stacco non allarga le figure oltre quei limiti.

**Movimento sul posto (#69)**

13. In mira e durante la carica ogni figura, portiere compreso, respira e sposta il peso da un piede all'altro. Il movimento continua dopo "Tiro annullato". (E)
14. I piedi e le ombre restano fermi. Rispetto alla posa ferma, testa e busto non si scostano di oltre 0,04 m in alcuna direzione e le mani di oltre 0,06 m. (U)
15. Si vede appena, ma si vede: in 10 s di mira la testa di ogni figura si sposta in tutto di almeno 1 px CSS, in ogni formato e in entrambe le modalità. Ogni ciclo dura tra 2 e 6 s e nessuna parte del corpo supera 0,10 m/s. (U, E)
16. Ognuno per conto suo: due figure non si muovono mai all'unisono, perché i loro cicli differiscono di almeno 0,2 s o sono sfasati di almeno un quarto di ciclo. (U)
17. Il movimento non rivela nulla: dipende solo dal tempo e da quale figura è, non da punto scelto, potenza, zona del portiere, altezza del salto o esito. A parità di istante è identico per le tre zone del portiere. Nella media di qualunque intervallo di 10 s il portiere non pende da un lato di oltre 0,01 m. (U)
18. Al proprio posto: nel muoversi la barriera non copre mai un portiere che in posa ferma è scoperto per intero. (U, E)
19. **Dalla mira al tiro**: il movimento sul posto non continua dopo la partenza. Lo scostamento dalla posa ferma si annulla entro 0,15 s, senza scatti (al massimo 0,02 m in 1/60 s dovuti allo scostamento), sovrapponendosi a preparazione o salto. Poi si vedono solo preparazione, tuffo e salto approvati, nella forma di S18, che partono negli stessi istanti di oggi. (U)
20. **Barriera dopo la partenza**: salta come oggi (S6.6), con la flessione di S18; atterrata, o completato il salto dopo l'esito "Barriera" (S16.19), resta ferma fino al nuovo tiro. Il portiere dopo la partenza segue S5 e S16 e, rialzato, resta fermo fino al nuovo tiro. (U, E)
21. Al nuovo tiro il movimento riprende partendo dalla posa ferma, senza scatti. (U)
22. Con `prefers-reduced-motion: reduce` le figure hanno lo stesso aspetto e in attesa sono ferme in ogni momento. Preparazione, tuffo, salto e caduta restano (S16.20, S18.7): prima del tiro, e da 1,95 s dopo l'esito, due immagini dell'intera scena sono identiche. (E)
23. Il movimento si ferma con la pagina in secondo piano, sotto l'invito a ruotare il telefono e dove la scena non si vede, poi riprende da dov'era, senza scatti. (E)

**Regole comuni (tutte le card di S17)**

24. Valgono tutti i criteri di S12. Figure e movimento servono solo al disegno: a parità di modalità, seed e comandi la simulazione è identica alla 1.0.1 (S12.2), con o senza movimento ridotto, e i test di S4-S8 non cambiano soglie. (U)
25. S12.7 vale con le figure in movimento, compresi almeno 5 s di mira, e il processore in mira resta entro il 25% di S15.19. (E a richiesta) L'utente, sul proprio iPhone, non vede scatti e, per il movimento, lo avverte senza esserne distratto mentre mira. (M)

**Prova dell'utente sull'aspetto, 2027-01-02**: versione 1.0.21, sul proprio iPhone. Parole sue:
- "i giocatori sono diversi tra di loro e va bene";
- "vorrei sapere perchè intorno alle figure dei giocatori della barriera c'è un bordo bianco. Ed anche intorno alla testa del portiere"; sul bordo con "Parata": "non capisci perchè debba comparire il bordo bianco intorno al portiere";
- "i movimenti sono coerenti ma non troppo plastici. Le sezioni del corpo sono rigide";
- "non ci sono scatti";
- pallone sopra una spalla o respinto nel vuoto: "no".

Esito: superati S17.5 (parte manuale), S12.7 (nessuno scatto) e il controllo a occhio di S17.7. S17.12 è superato per la varietà dei giocatori; su realismo e distinzione dal pallone non c'è un commento a parte. Bordi e rigidità passano alle due card nuove (S17.26, S7.9, S18), approvate con "si, approvo tutte le tue proposte".

### S18. Movimenti più morbidi di portiere e barriera
Come giocatore voglio che i corpi si flettano come quelli di persone, perché tuffo, caduta e salto non sembrino fatti di pezzi rigidi.

Card nuova, prima della #69 (D68). Approvato dall'utente il 2027-01-02: busto che si flette, giunture morbide e parti che non partono tutte insieme in tuffo, presa, caduta, rialzata e salto; cambia solo il disegno. Le misure e le soglie dei criteri sono scelte del progetto non ancora mostrate all'utente (D69) e **provvisorie** fino al prototipo. Vale per rigori e punizioni, in ogni formato. Le misure sono nel piano della figura; 1/60 s è un fotogramma.

1. Cambia solo il disegno: a parità di modalità, seed e comandi la simulazione è identica alla 1.0.1 (S12.2), con gli stessi esiti e la stessa difficoltà, e i test di S4-S8 non cambiano soglie. Restano agli stessi istanti di prima inizio di preparazione, tuffo e salto, stacco, esito, presa e tempi della rialzata. (U)
2. Nessun indizio sul lato prima di oggi: fino all'istante in cui oggi comincia il tuffo, la posa disegnata non dipende da zona scelta, traiettoria o esito, e nessuna parte si muove di lato prima di quanto faccia nella 1.0.21. S5.10 resta valido. (U)
3. Il busto si flette, non è un blocco diritto: tra la sua parte bassa e quella alta si forma un angolo di almeno 10°, almeno una volta nel tuffo laterale, nella caduta e nella rialzata; nella presa e nella raccolta il busto si curva verso il pallone o si piega in avanti. (U, M)
4. Giunture morbide: nel tuffo laterale e nel salto gomiti o ginocchia si piegano almeno una volta di 15° o più; nessuna giuntura cambia di oltre 15° in 1/60 s, salvo dove il movimento della 1.0.21 è già più rapido, e lì non peggiora; a ogni fotogramma tra le parti del corpo non si vedono stacchi, vuoti o spigoli che sporgono. Le ginocchia non si aprono di lato con il corpo verticale (S17.8). (U, M)
5. Non tutto insieme: all'inizio di tuffo, caduta, rialzata e salto, tra la prima e l'ultima parte (testa, mani, bacino, piedi) a muoversi passano tra 0,05 e 0,15 s. Le parti in ritardo si muovono dopo, mai prima dell'istante di oggi. Dove i piedi seguono la simulazione, come nel salto, il ritardo riguarda le altre parti. (U)
6. Salto della barriera: durante salto e atterraggio la distanza tra piedi e cima della testa varia di almeno 0,05 m, perché il corpo si raccoglie e si distende; i piedi restano quelli della simulazione e i quattro giocatori non sono obbligati a muoversi allo stesso modo, ma il movimento non dipende da punto scelto, potenza o esito. Alla fine tornano in posa e restano fermi. (U)
7. Con `prefers-reduced-motion: reduce` le pose di tuffo, presa, caduta e salto hanno la stessa flessione, senza assestamenti o oscillazioni aggiunti; S16.20 e S17.22 restano validi. (U, E)
8. I limiti attuali non si allargano: sporgenze e coperture di S17.6 e S17.7, rimisurate con le pose nuove; spostamento per fotogramma, prato, fisica della caduta, contatti tra pallone e figure, pallone tenuto riconoscibile e tempi di S16.1-S16.18; S17.9. (U, E)
9. Fluidità: S12.7, S16.23 e il 25% di processore in mira di S15.19 restano validi, misurati su una serie per modalità con tuffi, prese e salti. (E a richiesta)
10. Prova sull'iPhone, confrontando con la 1.0.21: in almeno una serie di rigori e una di punizioni l'utente trova tuffo, presa, caduta, rialzata e salto più plastici, non vede più sezioni rigide né scatti, e non ha l'impressione di capire prima il lato del tuffo. (M)

### Da definire: pallone
Portiere e barriera sono definiti in S17 e S18: finché una card non è realizzata, per ciò che la riguarda valgono i criteri attuali. Il pubblico (#58) è definito in S15, caduta, presa e rialzata del portiere (#66) in S16.

Il pallone (#61) ha per ora solo lo stile: illustrazione curata (D37, D42). I criteri si scrivono quando si definirà la card.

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

# Stato
Fase: feedback dell'utente sul portiere, poi verifica finale (#17)
Card corrente: #53 (PR #54; D29 e D30 decisi, architetto corregge la mira sui palloni molto fuori, poi sviluppatore e tester)
Tentativi: 0
Blocchi: nessuno
Ordine: #53, prova dell'utente, #17
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20), #4 (PR #21), #5 (PR #22), #6 (PR #23), #7 (PR #24), #8 (PR #25), #26 (PR #28), #9 (PR #29), #27 (PR #30), #10 (PR #31), #11 (PR #32), #33 (PR #38), #34 (PR #40), #35 (PR #41), #36 (PR #42), #12 (PR #43), #13 (PR #44), #14 (PR #45), #15 (PR #46), #37 (PR #48), #16 (PR #49), #47 (PR #50), #51 (PR #52)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira).
- S8 per i rigori è rispettato dopo la #35 (S8.1 69,6%, S8.3 33,2%, S8.4 68,4%); S8.2 si misura nella #14, soglie da non allargare.
- Titolo "Punizioni e rigori" confermato dall'utente; fine serie 2 s dopo il quinto esito.
- La #17 si chiude solo dopo la suite E2E sul sito pubblicato; S9.6 su telefono reale spetta all'utente.
- Da valutare con l'utente quando le punizioni saranno giocabili (#16): il tiro migliore è al 100% di potenza accanto alla barriera (55-56%); sopra la barriera serve il 20-30% di potenza e si segna al massimo il 42-44%, è facile scoprirlo?; leggibilità di porta e portiere da lontano.
- Non alzare la probabilità di lettura del portiere nei rigori: S5.3 ha un minimo di 10,3% (soglia 10%). Su 1000 blocchi di 300 seed il minimo è 9,0% (10 blocchi sotto il 10%): il test a seed fisso passa, ma non c'è margine.
- Facoltativo per l'utente: con VoiceOver l'esito dei tiri 1-4 si sente per intero (#37, non blocca).
- Prova dell'utente sul telefono (iPhone, Safari), 2026-12-27: gesti corretti, invito orizzontale leggibile, mira dal solo punto sul pallone confermata, difficoltà giusta, barra per ora bene così, secondo dito che non risponde accettato. Da cambiare: nei rigori si deve poter sbagliare anche di lato (oggi mai, su 120.000 tiri a caso).
- CI: otto job in parallelo, circa 4 minuti, timeout di 8 minuti per job: se un'installazione lenta lo supera si rilancia il job.
- Dopo il deploy della #36 l'utente riprova il gioco: uscita di lato e scatto del portiere, ora più rapido, mai guardato a schermo.
- Id nel Project delle card nuove: #33 PVTI_lAHOAPLM184BxONHzhVdHp8, #34 PVTI_lAHOAPLM184BxONHzhVdHsk, #35 PVTI_lAHOAPLM184BxONHzhVdHvw, #36 PVTI_lAHOAPLM184BxONHzhVdHzs, #37 PVTI_lAHOAPLM184BxONHzhVdH3o, #47 PVTI_lAHOAPLM184BxONHzhWUJ4U, #51 PVTI_lAHOAPLM184BxONHzhWbFCs, #53 PVTI_lAHOAPLM184BxONHzhWdcy0.
- Dalla #33 in poi le PR di soli documenti non hanno controlli CI: non aspettarli.
- Da far provare all'utente dopo la #36: al bordo, tra il 10 e il 30% di potenza, il portiere tocca il 64-71% dei tiri che uscirebbero ("Parata" invece di "Fuori"); la spec lo ammette.
- S6.1 e S5.3 passano sui seed fissi 0-299 con poco margine: cambiare l'ordine delle estrazioni casuali può farli fallire.
- Tempi: S8.2 dura 17-38 s per zona in CI, job unit 93-135 s. Se un test di difficoltà supera 60 s o unit diventa il job più lento si torna dall'architetto.
- Prova dell'utente, 2026-12-30: il portiere parte subito dopo il calcio e, quando indovina la parte, sembra saperlo e aspetta il pallone in posizione. Misura: resta fermo 0,16-0,87 s nei rigori e 0,43-1,45 s nelle punizioni da 22 m. L'utente ha approvato il "tuffo a tempo", punti 1-4, per rigori e punizioni: preparazione con piccolo passo che non rivela il lato; tuffo che arriva quasi insieme al pallone; errore sui tempi; mira meno precisa, soprattutto sui tiri angolati. Difficoltà nei limiti attuali (S8). Sui tiri forti può ancora partire quasi subito.
- S8.2 fuori griglia (D24): dai lati alcune punizioni segnano fino al 76%, accettato per ora; S8.5 (massimo 85%) si misura a richiesta, fuori da npm test. Alla prova della #16 chiedere all'utente: punizioni troppo facili, giuste o difficili rispetto ai rigori? trovato un tiro che segna quasi sempre? utile tirare sopra la barriera? Se troppo facili, card per l'architetto sul confine di zona a 1 m. Architettura §8 e §10 da completare con S8.5, senza urgenza.
- Difetti minori: tre si correggono nella #51, gli altri accettati dal designer (design §4, §7, §8).
- Per la #17: il controllo di errori, 404 e richieste esterne (s10-percorso-completo) va applicato anche alle serie intere delle due modalità.
- Prova delle punizioni chiesta all'utente il 2026-12-30 (sito online con la #16): in attesa di risposte su difficoltà, tiro infallibile, tiro sopra la barriera, visibilità, salto, versione di iOS, prova su Android.
- S8.5 misurata dall'architetto: 71,9 / 57,8 / 74,2% (limite 85%). Da sinistra il tiro migliore è quasi al centro del pallone al 43% di potenza: facile da scoprire, da chiedere all'utente e da riportare al product-owner se trova le punizioni facili.
- Per la #17: la serie intera di punizioni dura fino a 27,6 s in CI su WebKit, contro i 30 accettati in architettura §9 (limite del test 60): attenzione ad aggiungere registraProblemi.
- Tuffo a tempo, misure su prototipo: S8.1 72,9%, S8.2 55,6/55,0/55,3%, S8.3 33,9%, S8.4 72,2%, S8.5 55,0/55,4/53,9%; attesa del portiere 0,05 s in media. Media dei gol su tutta la griglia: rigori da 30,8 a 35,8%, punizioni da 11-14 a 14-17%.
- Prova dell'utente dopo la #53, da chiedere anche: con "Barriera" il portiere tuffato dietro i giocatori sembra sparire? la posa finale dei tuffi bassi (gambe in aria) è naturale? (se no, card a parte). Il tester controlli il tuffo al centro, non presente nelle schermate.

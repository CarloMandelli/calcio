# Stato
Fase: sviluppo dopo il feedback sul prototipo
Card corrente: #15 (PR #46, in prova dal tester; product-owner, designer e architetto allineano i documenti alla serie)
Tentativi: 0
Blocchi: nessuno
Ordine: #15, #37, #16, #17. In parallelo la prova dell'utente sull'iPhone di #35 e #36 (non blocca): il feedback va al product-owner
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20), #4 (PR #21), #5 (PR #22), #6 (PR #23), #7 (PR #24), #8 (PR #25), #26 (PR #28), #9 (PR #29), #27 (PR #30), #10 (PR #31), #11 (PR #32), #33 (PR #38), #34 (PR #40), #35 (PR #41), #36 (PR #42), #12 (PR #43), #13 (PR #44), #14 (PR #45)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira).
- S8 per i rigori è rispettato dopo la #35 (S8.1 69,6%, S8.3 33,2%, S8.4 68,4%); S8.2 si misura nella #14, soglie da non allargare.
- Titolo "Punizioni e rigori" confermato dall'utente; fine serie 2 s dopo il quinto esito.
- La #17 si chiude solo dopo la suite E2E sul sito pubblicato; S9.6 su telefono reale spetta all'utente.
- Da valutare con l'utente quando le punizioni saranno giocabili (#16): il tiro migliore è al 100% di potenza accanto alla barriera (55-56%); sopra la barriera serve il 20-30% di potenza e si segna al massimo il 42-44%, è facile scoprirlo?; leggibilità di porta e portiere da lontano.
- Non alzare la probabilità di lettura del portiere nei rigori: S5.3 ha un minimo di 10,3% (soglia 10%). Su 1000 blocchi di 300 seed il minimo è 9,0% (10 blocchi sotto il 10%): il test a seed fisso passa, ma non c'è margine.
- Da guardare a schermo: linea di porta sottile (circa 0,5 px nel rigore, 0,35 px nelle punizioni a 22 m); se poco leggibile il designer fissa uno spessore minimo.
- Focus da tastiera (design §9): card #37, dopo la serie.
- Prova dell'utente sul telefono (iPhone, Safari), 2026-12-27: gesti corretti, invito orizzontale leggibile, mira dal solo punto sul pallone confermata, difficoltà giusta, barra per ora bene così, secondo dito che non risponde accettato. Da cambiare: nei rigori si deve poter sbagliare anche di lato (oggi mai, su 120.000 tiri a caso).
- CI in parallelo: circa 4 minuti; il deploy parte solo a sei job verdi (unit e cinque E2E). E2E lunghi: al massimo sei tiri per test (architettura §9).
- Dopo il deploy della #36 l'utente riprova il gioco: uscita di lato e scatto del portiere, ora più rapido, mai guardato a schermo.
- Id nel Project delle card nuove: #33 PVTI_lAHOAPLM184BxONHzhVdHp8, #34 PVTI_lAHOAPLM184BxONHzhVdHsk, #35 PVTI_lAHOAPLM184BxONHzhVdHvw, #36 PVTI_lAHOAPLM184BxONHzhVdHzs, #37 PVTI_lAHOAPLM184BxONHzhVdH3o.
- Dalla #33 in poi le PR di soli documenti non hanno controlli CI: non aspettarli.
- Da far provare all'utente dopo la #36: al bordo, tra il 10 e il 30% di potenza, il portiere tocca il 64-71% dei tiri che uscirebbero ("Parata" invece di "Fuori"); la spec lo ammette.
- S6.1 e S5.3 passano sui seed fissi 0-299 con poco margine: cambiare l'ordine delle estrazioni casuali può farli fallire.
- Per la #16, da guardare a schermo: spinta laterale fino a 7,3 cm in un passo quando un giocatore finisce sul pallone; esito a mezz'aria accanto alla barriera; colore #ff9f5a di "Barriera" da aggiungere in stile.css.
- Tempi: S8.2 dura 17-38 s per zona in CI, job unit 93-135 s. Se un test di difficoltà supera 60 s o unit diventa il job più lento si torna dall'architetto.
- L'utente ha chiesto come decide il portiere (2026-12-29): spiegato; nessuna modifica richiesta. Se dopo la prova sembra indovinare troppo, passare al product-owner.
- S8.2 fuori griglia (D24): dai lati alcune punizioni segnano fino al 76%, accettato per ora; S8.5 (massimo 85%) si misura a richiesta, fuori da npm test. Alla prova della #16 chiedere all'utente: punizioni troppo facili, giuste o difficili rispetto ai rigori? trovato un tiro che segna quasi sempre? utile tirare sopra la barriera? Se troppo facili, card per l'architetto sul confine di zona a 1 m. Architettura §8 e §10 da completare con S8.5, senza urgenza.

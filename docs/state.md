# Stato
Fase: sviluppo dopo il feedback sul prototipo (in pausa su richiesta dell'utente, 2026-12-27)
Card corrente: #34 (In Progress, ramo card/34 senza codice: lo sviluppatore è stato fermato all'inizio, va rilanciato da capo)
Tentativi: 0
Blocchi: nessuno. Alla ripresa controllare che la corsa 52066157139 su main (unione PR #38) abbia pubblicato il sito: ultimo criterio della #33 ancora da confermare
Ordine: #34, #35, #36, poi prova dell'utente (non blocca), #12, #13, #14, #15, #37, #16, #17
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20), #4 (PR #21), #5 (PR #22), #6 (PR #23), #7 (PR #24), #8 (PR #25), #26 (PR #28), #9 (PR #29), #27 (PR #30), #10 (PR #31), #11 (PR #32), #33 (PR #38)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira).
- S8 per i rigori è rispettato (S8.1 69,5%, S8.3 33,2%); S8.2 si misura nella #14, soglie da non allargare.
- Titolo "Punizioni e rigori" confermato dall'utente; fine serie 2 s dopo il quinto esito.
- La #17 si chiude solo dopo la suite E2E sul sito pubblicato; S9.6 su telefono reale spetta all'utente.
- Da valutare con l'utente quando le punizioni saranno giocabili: il tiro migliore è rasoterra accanto alla barriera, non sopra; leggibilità di porta e portiere da lontano.
- Difetto minore, non bloccante: dopo un tocco del portiere il pallone può restare immobile sulla traversa fino a 5 s, poi "Palo" (2 tiri su 177.000 a caso, mai sulla griglia). Esempio: creaScenario rigori seed 64, u 0.11938560817940023, v -0.6195986403421782, potenza 0.3239363290480973. Architettura §10 dice che non succede: da correggere.
- Non alzare la probabilità di lettura del portiere nei rigori: S5.3 ha un minimo di 10,3% (soglia 10%). Su 1000 blocchi di 300 seed il minimo è 9,0% (10 blocchi sotto il 10%): il test a seed fisso passa, ma non c'è margine.
- Per la #14: npm test è già a 26 s in locale e 37 s di Vitest in CI; circa 0,3 ms per tiro, più dei tempi stimati in architettura §8. Tre scenari di punizioni potrebbero allungarlo molto.
- Da guardare a schermo: linea di porta sottile (circa 0,5 px nel rigore, 0,35 px nelle punizioni a 22 m); se poco leggibile il designer fissa uno spessore minimo.
- Focus da tastiera (design §9): card #37, dopo la serie.
- Prova dell'utente sul telefono (iPhone, Safari), 2026-12-27: gesti corretti, invito orizzontale leggibile, mira dal solo punto sul pallone confermata, difficoltà giusta, barra per ora bene così, secondo dito che non risponde accettato. Da cambiare: nei rigori si deve poter sbagliare anche di lato (oggi mai, su 120.000 tiri a caso).
- CI in parallelo dalla #33: circa 4 minuti; il deploy parte solo a cinque job verdi.
- Dopo il deploy della #36 l'utente riprova il gioco: uscita di lato e scatto del portiere, ora più rapido, mai guardato a schermo.
- Id nel Project delle card nuove: #33 PVTI_lAHOAPLM184BxONHzhVdHp8, #34 PVTI_lAHOAPLM184BxONHzhVdHsk, #35 PVTI_lAHOAPLM184BxONHzhVdHvw, #36 PVTI_lAHOAPLM184BxONHzhVdHzs, #37 PVTI_lAHOAPLM184BxONHzhVdH3o.
- Dalla #33 in poi le PR di soli documenti non hanno controlli CI: non aspettarli.

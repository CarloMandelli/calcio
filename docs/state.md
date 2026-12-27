# Stato
Fase: prova del prototipo da parte dell'utente
Card corrente: #11 (PR #32 unita, suite sul sito verde: 388 superati, 12 saltati). Si chiude dopo S9.5 su telefono reale
Tentativi: 0
Blocchi: in attesa della prova dell'utente sul telefono; il feedback va al product-owner
Ordine: feedback sul prototipo, poi #12-#17
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20), #4 (PR #21), #5 (PR #22), #6 (PR #23), #7 (PR #24), #8 (PR #25), #26 (PR #28), #9 (PR #29), #27 (PR #30), #10 (PR #31)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira).
- S8 per i rigori è rispettato (S8.1 69,5%, S8.3 33,2%); S8.2 si misura nella #14, soglie da non allargare.
- Titolo provvisorio "Punizioni e rigori"; fine serie 2 s dopo il quinto esito.
- #11 e #17 si chiudono solo dopo la suite E2E sul sito pubblicato; S9.5 e S9.6 su telefono reale spettano all'utente.
- Da valutare con l'utente quando le punizioni saranno giocabili: il tiro migliore è rasoterra accanto alla barriera, non sopra; leggibilità di porta e portiere da lontano.
- Difetto minore, non bloccante: dopo un tocco del portiere il pallone può restare immobile sulla traversa fino a 5 s, poi "Palo" (2 tiri su 177.000 a caso, mai sulla griglia). Esempio: creaScenario rigori seed 64, u 0.11938560817940023, v -0.6195986403421782, potenza 0.3239363290480973. Architettura §10 dice che non succede: da correggere.
- Non alzare la probabilità di lettura del portiere nei rigori: S5.3 ha un minimo di 10,3% (soglia 10%).
- Per la #14: npm test è già a 26 s in locale e 37 s di Vitest in CI; circa 0,3 ms per tiro, più dei tempi stimati in architettura §8. Tre scenari di punizioni potrebbero allungarlo molto.
- Da guardare a schermo: linea di porta sottile (circa 0,5 px nel rigore, 0,35 px nelle punizioni a 22 m); se poco leggibile il designer fissa uno spessore minimo.
- Da provare sul telefono reale: segno leggibile sotto il pollice; con un dito già appoggiato altrove il pallone da colpire non risponde (solo puntatore primario, architettura §7).
- Da provare sul telefono reale: con un dito sul pallone, "Tira" premuto con un altro dito non risponde (solo puntatore primario). Se dà fastidio, chiedere al product-owner.
- Focus da tastiera deciso in design §9 (a "Riprova" dopo l'esito, a "Tira" al nuovo tiro) ma non realizzato: serve una card dopo il prototipo.
- Da valutare con l'utente alla prova del prototipo: nei rigori non si può mai sbagliare di lato, i "Fuori" passano tutti sopra la traversa (120.000 tiri a caso). Rispetta S5.5, ma può rendere il gioco meno credibile.
- CI lenta: job di 8-9 minuti, quasi tutti di E2E. Valutare con l'architetto come accorciarli prima delle punizioni (#12-#17).

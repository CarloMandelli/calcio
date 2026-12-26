# Stato
Fase: sviluppo (traguardo: prototipo)
Card corrente: #8 (tester), PR #25, branch card/8; in parallelo designer (design.md: braccia nel tuffo, fine del tiro, testi) e architetto (architettura.md: pallone appoggiato al portiere)
Tentativi: 0
Blocchi: nessuno
Ordine: #1-#17 in ordine di numero; il prototipo finisce con la #11, la #5 si lavora subito dopo la #4
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20), #4 (PR #21), #5 (PR #22), #6 (PR #23), #7 (PR #24)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira). L'intestazione "bozza da approvare" di docs/spec.md va aggiornata dal product-owner al prossimo intervento.
- S8 per i rigori è rispettato (S8.1 69,5%, S8.3 33,2%); S8.2 si misura nella #14, soglie da non allargare.
- Titolo provvisorio "Punizioni e rigori"; fine serie 2 s dopo il quinto esito.
- #11 e #17 si chiudono solo dopo la suite E2E sul sito pubblicato; S9.5 e S9.6 su telefono reale spettano all'utente.
- Da valutare con l'utente quando le punizioni saranno giocabili: il tiro migliore è rasoterra accanto alla barriera, non sopra; leggibilità di porta e portiere da lontano.
- Difetto minore aperto dalla #3 (src/fisica/contatti.ts), non bloccante: pallone quasi fermo sopra la traversa affonda lentamente (mai visto con comandi reali). Quello su terreno e palo nello stesso passo è corretto nella PR #21.
- Non alzare la probabilità di lettura del portiere nei rigori: S5.3 ha un minimo di 10,3% (soglia 10%).
- Difetto minore aperto dalla #4, non bloccante: il pallone che ricade sul portiere in tuffo ci resta appoggiato e scivola piano (44 tiri su 231.000). Esempio: seed 19, u 0,4, v -0,6, potenza 0,3. Causa probabile: componente tangente x 0,2 a ogni passo (architettura §4). Da rivalutare a schermo con il prototipo.
- Per la #14: npm test è già a 26 s in locale e 37 s di Vitest in CI; circa 0,3 ms per tiro, più dei tempi stimati in architettura §8. Tre scenari di punizioni potrebbero allungarlo molto.
- Da guardare a schermo: linea di porta sottile (circa 0,5 px nel rigore, 0,35 px nelle punizioni a 22 m); se poco leggibile il designer fissa uno spessore minimo.
- Da provare sul telefono reale: segno leggibile sotto il pollice; con un dito già appoggiato altrove il pallone da colpire non risponde (solo puntatore primario, architettura §7).

# Stato
Fase: sviluppo (traguardo: prototipo)
Card corrente: #5 (tester), PR #22, branch card/5
Tentativi: 0
Blocchi: nessuno
Ordine: #1-#17 in ordine di numero; il prototipo finisce con la #11, la #5 si lavora subito dopo la #4
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20), #4 (PR #21)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira). L'intestazione "bozza da approvare" di docs/spec.md va aggiornata dal product-owner al prossimo intervento.
- S8 va misurato appena esistono portiere (#5) e barriera (#14): margini di 6-7 punti, soglie da non allargare.
- Titolo provvisorio "Punizioni e rigori"; fine serie 2 s dopo il quinto esito.
- #11 e #17 si chiudono solo dopo la suite E2E sul sito pubblicato; S9.5 e S9.6 su telefono reale spettano all'utente.
- Da valutare con l'utente quando le punizioni saranno giocabili: il tiro migliore è rasoterra accanto alla barriera, non sopra; leggibilità di porta e portiere da lontano.
- Difetto minore aperto dalla #3 (src/fisica/contatti.ts), non bloccante: pallone quasi fermo sopra la traversa affonda lentamente (mai visto con comandi reali). Quello su terreno e palo nello stesso passo è corretto nella PR #21.
- Per la #5: margini più stretti S5.3 (circa 2 punti) e S8.1 verso il basso (circa 4 punti); alzare la probabilità di lettura del portiere li riduce entrambi. S8.3 si misura sui seed 1000-1999.
- Difetto minore aperto dalla #4, non bloccante: il pallone che ricade sul portiere in tuffo ci resta appoggiato e scivola piano (44 tiri su 231.000). Esempio: seed 19, u 0,4, v -0,6, potenza 0,3. Causa probabile: componente tangente x 0,2 a ogni passo (architettura §4). Da rivalutare a schermo con il prototipo.
- Per la #14: npm test è già a 26 s in locale e 37 s di Vitest in CI; circa 0,3 ms per tiro, più dei tempi stimati in architettura §8. Tre scenari di punizioni potrebbero allungarlo molto.

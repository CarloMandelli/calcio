# Stato
Fase: sviluppo (traguardo: prototipo)
Card corrente: #4 (architetto conferma le scelte su §5, poi tester), PR #21, branch card/4
Tentativi: 0
Blocchi: nessuno
Ordine: #1-#17 in ordine di numero; il prototipo finisce con la #11, la #5 si lavora subito dopo la #4
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira). L'intestazione "bozza da approvare" di docs/spec.md va aggiornata dal product-owner al prossimo intervento.
- S8 va misurato appena esistono portiere (#5) e barriera (#14): margini di 6-7 punti, soglie da non allargare.
- Titolo provvisorio "Punizioni e rigori"; fine serie 2 s dopo il quinto esito.
- #11 e #17 si chiudono solo dopo la suite E2E sul sito pubblicato; S9.5 e S9.6 su telefono reale spettano all'utente.
- Da valutare con l'utente quando le punizioni saranno giocabili: il tiro migliore è rasoterra accanto alla barriera, non sopra; leggibilità di porta e portiere da lontano.
- Difetto minore aperto dalla #3 (src/fisica/contatti.ts), non bloccante: pallone quasi fermo sopra la traversa affonda lentamente (mai visto con comandi reali). Quello su terreno e palo nello stesso passo è corretto nella PR #21.
- Per l'architetto: precisare in §4 se l'effetto cala durante il rotolamento. Nel codice resta, nel prototipo spariva: 37 combinazioni negli angoli bassi invece di 33.

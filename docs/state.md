# Stato
Fase: scena più realistica e animata (D37-D64); online la versione 1.0.21 con le nuove figure di portiere e barriera (suite E2E sul sito verde: 838 superati, 12 saltati)
Card corrente: #59 (aspetto di portiere e barriera), PR #71 unita, tester OK; si chiude dopo la prova dell'utente sull'iPhone. Poi #69, che parte solo quando l'utente lo dice
Tentativi: 0
Blocchi: nessuno. Dichiarato alla consegna: Android non provato su telefono reale, coperto solo dai test automatici con Chromium (D33); lettori di schermo reali non provati
Ordine: #59 (prova dell'utente), #69 (movimento sul posto), #61, #67 (effetti sonori), #63 (icona: risposte dell'utente già nella card); le ultime tre in New
Card finite: #1 (PR #18), #2 (PR #19), #3 (PR #20), #4 (PR #21), #5 (PR #22), #6 (PR #23), #7 (PR #24), #8 (PR #25), #26 (PR #28), #9 (PR #29), #27 (PR #30), #10 (PR #31), #11 (PR #32), #33 (PR #38), #34 (PR #40), #35 (PR #41), #36 (PR #42), #12 (PR #43), #13 (PR #44), #14 (PR #45), #15 (PR #46), #37 (PR #48), #16 (PR #49), #47 (PR #50), #51 (PR #52), #53 (PR #54), #17 (PR #55), #56 (PR #57), #60 (PR #64), #62 (PR #65), #58 (PR #68), #66 (PR #70)
Note:
- Specifica approvata dall'utente il 2026-12-26, compresa D04 (nessun comando di mira).
- S8 per i rigori è rispettato dopo la #35 (S8.1 69,6%, S8.3 33,2%, S8.4 68,4%); S8.2 si misura nella #14, soglie da non allargare.
- Titolo "Punizioni e rigori" confermato dall'utente; fine serie 2 s dopo il quinto esito.
- La #17 si chiude solo dopo la suite E2E sul sito pubblicato; S9.6 su telefono reale spetta all'utente.
- Da valutare con l'utente: difficoltà delle punizioni (tiro migliore 55,0-55,6% per zona dopo la #53); il tiro sopra la barriera si scopre ed è utile? (42-44% al 20-30% di potenza prima della #53, non rimisurato); leggibilità di porta e portiere da lontano.
- Non alzare la probabilità di lettura del portiere nei rigori: S5.3 ha un minimo di 10,3% (soglia 10%). Su 1000 blocchi di 300 seed il minimo è 9,0% (10 blocchi sotto il 10%): il test a seed fisso passa, ma non c'è margine.
- Facoltativo per l'utente: con VoiceOver l'esito dei tiri 1-4 si sente per intero (#37, non blocca).
- Prova dell'utente sul telefono (iPhone, Safari), 2026-12-27: gesti corretti, invito orizzontale leggibile, mira dal solo punto sul pallone confermata, difficoltà giusta, barra per ora bene così, secondo dito che non risponde accettato. Da cambiare: nei rigori si deve poter sbagliare anche di lato (oggi mai, su 120.000 tiri a caso).
- CI: otto job in parallelo, circa 4 minuti, timeout di 8 minuti per job: se un'installazione lenta lo supera si rilancia il job.
- Dopo il deploy della #36 l'utente riprova il gioco: uscita di lato e scatto del portiere, ora più rapido, mai guardato a schermo.
- Id nel Project delle card nuove: #33 PVTI_lAHOAPLM184BxONHzhVdHp8, #34 PVTI_lAHOAPLM184BxONHzhVdHsk, #35 PVTI_lAHOAPLM184BxONHzhVdHvw, #36 PVTI_lAHOAPLM184BxONHzhVdHzs, #37 PVTI_lAHOAPLM184BxONHzhVdH3o, #47 PVTI_lAHOAPLM184BxONHzhWUJ4U, #51 PVTI_lAHOAPLM184BxONHzhWbFCs, #53 PVTI_lAHOAPLM184BxONHzhWdcy0.
- Dalla #33 in poi le PR di soli documenti non hanno controlli CI: non aspettarli.
- Da far provare all'utente dopo la #36: al bordo, tra il 10 e il 30% di potenza, il portiere tocca il 64-71% dei tiri che uscirebbero ("Parata" invece di "Fuori"); la spec lo ammette.
- S6.1 e S5.3 passano sui seed fissi 0-299 con poco margine: cambiare l'ordine delle estrazioni casuali può farli fallire.
- Tempi in CI: S8.2 16-50 s per zona (limite 60), job unit 103-203 s, job WebKit più lento 206-258 s (limite 300). Oltre i limiti si torna dall'architetto.
- Prova dell'utente, 2026-12-30: il portiere parte subito dopo il calcio e, quando indovina la parte, sembra saperlo e aspetta il pallone in posizione. Misura: resta fermo 0,16-0,87 s nei rigori e 0,43-1,45 s nelle punizioni da 22 m. L'utente ha approvato il "tuffo a tempo", punti 1-4, per rigori e punizioni: preparazione con piccolo passo che non rivela il lato; tuffo che arriva quasi insieme al pallone; errore sui tempi; mira meno precisa, soprattutto sui tiri angolati. Difficoltà nei limiti attuali (S8). Sui tiri forti può ancora partire quasi subito.
- Difetti minori: tre si correggono nella #51, gli altri accettati dal designer (design §4, §7, §8).
- Per la #17: il controllo di errori, 404 e richieste esterne (s10-percorso-completo) va applicato anche alle serie intere delle due modalità.
- Prova delle punizioni chiesta all'utente il 2026-12-30 (sito online con la #16): in attesa di risposte su difficoltà, tiro infallibile, tiro sopra la barriera, visibilità, salto, versione di iOS, prova su Android.
- Per la #17: la serie intera di punizioni dura fino a 27,6 s in CI su WebKit, contro i 30 accettati in architettura §9 (limite del test 60): attenzione ad aggiungere registraProblemi.
- Tuffo a tempo, misure sul codice (#53): S8.1 72,9%, S8.2 55,6/55,0/55,3%, S8.3 33,9%, S8.4 72,2%, S8.5 55,0/55,4/53,9%, ricerca fitta 55,0/55,8/56,0%.
- Prova dell'utente dopo la #53, da chiedere anche: con "Barriera" il portiere tuffato dietro i giocatori sembra sparire? la posa finale dei tuffi bassi (gambe in aria) è naturale? (se no, card a parte). Il tester controlli il tuffo al centro, non presente nelle schermate.
- Punizioni al 100% di precisione, già presenti prima della #53: sfiorando l'ultimo giocatore della barriera alcuni punti larghi 0,001-0,005 raggi segnano sempre; con un errore realistico del dito il 23-27%. Accettato (D31).
- Da chiedere all'utente: portiere immobile oltre 1 s nelle punizioni lente; braccia alzate anche sui palloni rasoterra al centro.
- Id nel Project della #56: PVTI_lAHOAPLM184BxONHzhWg35c. Si chiude dopo il deploy, annotando nella card la versione mostrata dal sito e il commit pubblicato.
- Versione (S11): i commit di codice aumentano la patch con `.githooks/pre-commit`, attivato da `npm ci` o `npm install`; con file di codice si usa `git add` e poi `git commit`, mai `git commit <file>`.
- Kanban: la colonna New (opzione 87913283), creata dall'utente, contiene schede con poche informazioni. Non si sviluppano: prima si definiscono con l'utente, il product-owner scrive i criteri e poi passano in Todo.
- Id nel Project: #58 PVTI_lAHOAPLM184BxONHzhWh7yc, #59 PVTI_lAHOAPLM184BxONHzhWh73g, #60 PVTI_lAHOAPLM184BxONHzhWh7_M, #61 PVTI_lAHOAPLM184BxONHzhWh8EE.
- Tag v1.0.1 sul commit pubblicato 5ba3ade, chiesta dall'utente come milestone.
- Id nel Project della #62: PVTI_lAHOAPLM184BxONHzhWiTHc.
- Id nel Project della #63: PVTI_lAHOAPLM184BxONHzhWjNlo. Oggi il gioco non ha un'icona; da chiedere all'utente dove va, soggetto e nome breve per la schermata Home.
- Id nel Project: #66 PVTI_lAHOAPLM184BxONHzhWnd4w, #67 PVTI_lAHOAPLM184BxONHzhWpfQw. Per la #66: misurare la quota di prese e il ritardo della scritta dopo una presa; se si nota, chiedere all'utente.
- Modelli, scelta dell'utente del 2026-12-31: product-owner e pianificatore usano Sonnet 5.6, gli altri agenti Opus 5.6. Per i compiti brevi si avviano agenti nuovi invece di riprendere quelli con conversazioni lunghe.
- Id nel Project: #59 PVTI_lAHOAPLM184BxONHzhWh73g, #69 PVTI_lAHOAPLM184BxONHzhWzKUw. Modelli scritti nei file degli agenti (opus e sonnet).
- L'utente vuole che sia l'orchestratore a dirgli quando aprire una nuova chat, solo a lavoro fermo e salvato.
- Per la #69, dall'architetto: margini stretti di S17.7 (0,2 punti in piedi, 0,5 da piegato e per il giocatore 4) e di S17.6 (0,03 m in piedi, 0,018 da piegato, meno degli 0,06 di S17.14 per le mani): misurare subito, se non reggono decide il product-owner. `copia` in disegno-figure.ts ridisegna tutta la barriera per ogni giocatore: da sistemare lì.
- Prova della #59, da chiedere all'utente: figure più realistiche e giocatori diversi tra loro; portiere, barriera e pallone distinti, anche nelle punizioni; tuffo, presa e rialzata coerenti; scatti; bordo bianco attorno alla testa con "Parata"; pallone che sembra passare sopra una spalla (D64, scelta del progetto) o respinto nel vuoto (D62). Difetti minori accettati dal designer: gomito di sotto tagliato a terra con il pallone, guanti davanti al viso nella raccolta.
- Prova della #59 sull'iPhone, risposte dell'utente del 2027-01-02: giocatori diversi tra loro, va bene; nessuno scatto; nessun pallone sopra la spalla o respinto nel vuoto; movimenti coerenti "ma non troppo plastici. Le sezioni del corpo sono rigide"; chiede perché ci sia il bordo bianco attorno ai giocatori della barriera e alla testa del portiere, e non capisce perché debba comparire quello attorno al portiere con "Parata". Spiegato il motivo. Approvato dall'utente il 2027-01-02: (1) sostituire il bordo sottile di barriera e testa del portiere con uno stacco meno artificiale; (2) togliere i bordi dell'esito con "Parata" e "Barriera"; (3) nuova card per movimenti più morbidi in tuffo, presa, rialzata e salto, prima della #69. In corso: criteri dal product-owner, da mostrare all'utente prima dello sviluppo. La #59 resta aperta, la #69 non parte.

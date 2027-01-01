# Architettura, §8, test della scena e dell'erba

### Scena più realistica (#60)
**Leggere il prato.** I test E2E non usano comandi nascosti: prima di aprire la pagina `addInitScript` avvolge `CanvasRenderingContext2D.prototype.drawImage` e conserva la sorgente quando la destinazione è `#scena`. È il terreno vero, con prato e linee ma senza rete, figure e ombre. Un controllo confronta con `#scena` i suoi pixel lungo i lati e in fondo, dove non c'è altro, per provare che è proprio ciò che si vede. Restano da escludere solo linee e dischetto, con la geometria di `proiezione.ts` e 3 px di margine. L'aiuto sta in `tests/supporto/prato.ts`.

**Definizioni.** Luminosità è la luminanza relativa WCAG, da 0 a 1. La media di un riquadro si fa sulle luminanze, non sui valori RGB: è la scelta più severa, perché dà un prato più chiaro.

| Criterio | Dove | Come |
|---|---|---|
| S12.1, S12.3 | `s13-prato.spec.ts` | Tutti i riquadri 8 × 8 px CSS di solo prato, a passi di 1 px: il più chiaro con `z < 3 m` contro la maglia, il più chiaro in assoluto contro linee, pallone e bordo della barriera. Copre ogni posizione, anche in volo. Le ombre scuriscono il prato e aumentano questi contrasti |
| S12.2 | `s12-confronto.test.ts` (U) | Vedi "Confronto con la 1.0.1" |
| S12.4 | `s13-prato.spec.ts` | Ombra calcolata sui pixel del prato con il colore e l'opacità della scena, contro l'anello attorno, in molti punti di una sola striscia. Minimo: i contrasti della 1.0.1, **1,659** sulla striscia chiara e **1,580** sulla scura. In più, una punizione vera con il pallone fermo: 1,58 nella 1.0.1, 1,70 nel prototipo |
| S12.5, S12.6 | test esistenti | `s9-scena-disegnata`, `s9-linee`, `s10-percorso-completo` |
| S12.7 | `tests/a-richiesta/fluidita.spec.ts` | Vedi "Fluidità" |
| S12.8 | tutta la suite | Due motori, `registraProblemi` |
| S13.1 | `s13-prato.spec.ts` | Scarto tipo della luminanza entro 1 m dal pallone, dentro la sua striscia: almeno 0,01 (prototipo 0,033, prato piatto 0). La luminanza media resta entro 0,010 da quella della striscia senza fili |
| S13.2 | `s13-prato.spec.ts` | Media di `\|ΔL\|` tra pixel del canvas vicini in orizzontale, in tre zone: entro 1 m dal pallone, striscia a metà strada, striscia 0-3 m davanti alla porta, a 0,3 m dai bordi |
| S13.3 | `s13-prato.spec.ts` | Media di ogni striscia, fuori dalle linee. "Visibile" è una striscia alta almeno 2 px CSS al centro della scena. Dove c'è spazio si confronta anche il solo mezzo metro ai due lati del confine: prova che cade ogni 3 m |
| S13.4 | `s13-prato.spec.ts` | Terreno e `#scena` identici a 1 s di distanza, con `toDataURL`. Un gol per modalità, controllato due volte dopo il tiro, con la rete in movimento e a scena ferma: il terreno è lo stesso e nessun pixel del prato in `#scena` cambia fuori da dove passano pallone, scia, ombra, figure e rete |
| S13.5, S13.6 | `s13-prato.spec.ts` | Terreno identico dopo orizzontale e ritorno, in una pagina nuova con lo stesso seed e con `reducedMotion: 'reduce'`. "Rigioca" cambia scenario nelle punizioni: il confronto si fa nei rigori, in `s7-serie`, che confrontava già la scena dopo "Rigioca" con quella iniziale: nessuna serie e nessun controllo in più |
| Una sola preparazione per scenario | `s13-terreno.test.ts` (U) | `creaStrato` con un canvas finto: stessa chiave, un solo disegno; ogni voce della chiave cambiata, uno nuovo. Prova anche il caso senza contesto e, su `disegnaPrato`, che i fili si ripetano uguali e siano sempre più tenui verso la porta |

I confronti di immagini valgono solo nello stesso motore e nella stessa corsa: Chromium e WebKit arrotondano i bordi in modo diverso. Niente immagini di riferimento nel repository.

**Tempi in CI.** `s13-prato` ha 20 test per motore: uno per scena (quattro formati, un rigore e tre zone, 16 in tutto), uno per modalità per S13.4-S13.6 e uno con gol per modalità. Terreno e scena si leggono con una sola `getImageData` ciascuno. I test nuovi hanno spostato i confini delle parti WebKit: vedi i pesi al §9.

**Confronto con la 1.0.1.** `tests/unit/s12-confronto.test.ts` confronta la simulazione con `tests/supporto/confronto-1.0.1.json`, generato **una volta** dal codice della tag e mai rigenerato da quello corrente. Serve a tutte le card della scena.
- Contenuto: per modalità, seed 0-9 e otto comandi, cioè 160 tiri con esito, uscita, istante dell'esito e posizioni di pallone, portiere e giocatori alla partenza, ogni 0,25 s e all'esito. Numeri arrotondati a 10⁻⁶ e confrontati con tolleranza 2,1 · 10⁻⁶, per non dipendere dall'ultima cifra di Node o del processore. 124 kB.
- I tiri registrati comprendono tutti gli esiti possibili di ciascuna modalità; il test lo controlla.
- La funzione che scrive la traccia è la stessa che la rilegge, in `tests/supporto/confronto.ts`. Per generare il file si estrae la tag con `git archive v1.0.1` in una cartella temporanea e si esegue lì: i comandi sono in testa a `confronto.ts`.
- **[E30]** Nel prototipo, con 480 tiri, le due tracce sono uguali e il calcolo dura meno di 0,1 s.
- Un cambio voluto della simulazione, in futuro, richiede una decisione del product owner, non un file rigenerato.

**Fluidità (S12.7).** `npm run test:fluidita`, solo Chromium e solo in locale: in CI la macchina varia troppo.
1. Si estrae la tag con `git archive v1.0.1` in una cartella temporanea, con un collegamento a `node_modules`, e si compila con `vite build`. Le due versioni si servono su porte diverse; alla fine i server si chiudono e la cartella si cancella.
2. 390 × 844, densità 3, `Emulation.setCPUThrottlingRate` 4, orologio vero. Un tiro che segna anche con ±10 punti di potenza, perché la pressione rallentata non è precisa. Sono: rigori seed 4, punto (0; 0), 45%; punizioni seed 1, punto (0,3; 0,3), 55%.
3. Si registrano gli istanti di `requestAnimationFrame` dalla mira, 1 s prima di "Tira", fino a 2 s dopo l'esito, **senza** il fotogramma che prepara il tiro successivo. Il test pretende l'esito "Gol".
4. Cinque giri alternati, 1.0.1 e nuova. Conta la mediana delle percentuali di intervalli fino a 20 ms. Un giro solo non basta: vedi sotto. Nulla deve girare insieme alla prova.

Soglia: 95%; se la 1.0.1 non ci arriva nella stessa prova, al massimo 5 punti meno di lei (S12.7).

| Mediana, 1.0.1 → nuova | Rigori | Punizioni |
|---|---|---|
| Prototipo **[E30]**, sette giri | 100 → 100% | 96,6 → 97,6% |
| Codice della #60, sviluppatore | 99,6 → 99,6% | 95,9 → 96,2% |
| Codice della #60, tester | 98,4 → 98,4% | 91,4 → 94,1% |

- L'erba non peggiora la fluidità in nessuna delle tre prove.
- Nelle punizioni il 95% non è garantito nemmeno per la 1.0.1: dipende dalla macchina e da cos'altro è acceso. Nella prova del tester vale la seconda parte di S12.7. Si confrontano quindi solo valori della stessa prova, mai quelli di prove diverse.
- Un giro solo non basta: nel prototipo uno è sceso all'87,4%, gli altri sei stavano tra 96,2 e 98,0.

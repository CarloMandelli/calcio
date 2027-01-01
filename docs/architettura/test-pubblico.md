# Architettura, §8, test del pubblico

### Pubblico (#58) [E32]
**Isolare il pubblico.** Lo strato del pubblico è l'unica immagine copiata su `#scena` larga quanto la scena che non arriva in fondo. `tests/supporto/pubblico.ts` avvolge `drawImage`, come `osservaTerreno`, prima di aprire la pagina, e offre due aiuti:
- `osservaPubblico`: conserva lo strato e la scena subito dopo la copia, prima di rete e figure. Serve per colori, contrasti e luminosità;
- `senzaPubblico`: salta la copia. La scena che resta contiene tutto il resto, porta e portiere davanti alla tribuna compresi, e si confronta pixel per pixel come prima.

`osservaTerreno` riconosce il terreno perché arriva in fondo alla scena, non più dalla sola larghezza.

| Criterio | Dove | Come | Prototipo |
|---|---|---|---|
| S15.1 | `s15-pubblico.test.ts` (U), `s15-pubblico.spec.ts` | U: in ogni fila la distanza tra due vicini è minore di una figura e la fila copre la scena da un bordo all'altro. E: nessun tratto orizzontale di solo fondo più largo di uno spettatore, sotto la prima fila di teste; si legge anche tra i fili della rete | a vista |
| S15.3 | `s15-pubblico.spec.ts` | Almeno 5 abiti distinti tra i colori letti, tutti entro i limiti di luminanza | 10 abiti |
| S15.4 | `s15-pubblico.spec.ts` | Strato identico con movimento ridotto (tempo 0) in una pagina nuova e dopo la rotazione; "Rigioca" nei rigori, in `s7-serie` | identico |
| S15.5 | `s15-pubblico.test.ts` (U) | `posa` su 60 s, arrotondata ai pixel. E: lo strato cambia in mira, carica e volo | 79% si muove, di 1-2 px, ciclo minimo 2,4 s; mai più del 57% nello stesso verso |
| S15.6 | `s15-pubblico.test.ts` (U) | Stesso tempo, punti ed esiti diversi: `Vista.pubblico` uguale fino all'esito | per costruzione |
| S15.7 | `s15-pubblico.test.ts` (U), `.spec.ts` | U: all'istante 0 tutto a zero; quote e altezze nel tempo. E: un gol per modalità, strato uguale fino all'esito a parità di tacca e diverso entro 0,3 s | primi a 0,05 s; braccia alzate 94% a 0,6 s; salti 3,5-9 px |
| S15.8, S15.9 | `s15-pubblico.spec.ts`, `s7-serie` | `esultanza` solo con "Gol"; attesa di S7.6 invariata; dopo il quinto tiro nessun disegno | 2,01 s |
| S15.10 | `s15-pubblico.test.ts` (U) | Tra due tacche successive nessuno si sposta più di quanto permettono salto e ampiezza, anche a cavallo dell'esito | - |
| S15.11 | `s15-pubblico.spec.ts` | Scena vera: a 1 s di distanza e da 1,95 s dopo l'esito, nessun pixel cambia fuori dalla fascia. Con `senzaPubblico`: immagini identiche dappertutto | 0 pixel |
| S15.12 | `s15-pubblico.spec.ts` | Nessun pixel del prato cambia; pallone, maglia, pali e rete hanno il loro colore davanti al pubblico durante l'esultanza | 0 pixel |
| S15.13 | `s15-pubblico.spec.ts` | Tutti i riquadri di 8 × 8 px dello strato, a passi di 1 px, in mira e nell'esultanza. Per la rete, il suo colore steso con opacità 0,60 su quei pixel, in media sul riquadro | tabella sotto |
| S15.14 | `s15-pubblico.spec.ts` | Il pixel più chiaro dello strato contro il pallone | tabella sotto |
| S15.15 | `s15-pubblico.spec.ts` | Media di ogni riquadro di 40 × 40 px della tribuna, senza il cielo sopra, su 10 s: (massimo − minimo) / massimo. Dove la tribuna è più bassa di 40 px il riquadro è alto quanto lei. Nell'esultanza nessun riquadro cambia di 0,1 di luminanza: è la soglia dei lampeggi WCAG | tabella sotto |
| S15.16 | `s15-pubblico.spec.ts` | Movimento ridotto: immagini identiche e nessun disegno in 5 s di mira; strato identico al gol | sì |
| S15.17, S15.19 | `tests/a-richiesta/fluidita.spec.ts` | Vedi sotto | sì |
| S15.18 | `s15-pubblico.spec.ts` | Disegni contati in scelta, a fine serie, sotto il velo e con la pagina nascosta (`nascondi`); al ritorno lo strato è quello di prima, o quello della tacca seguente | 0 disegni in 5 s di velo; con la pagina nascosta solo il fotogramma già chiesto |

**Misure**, peggiore di 16 scene (quattro formati, un rigore e tre zone), un gol ciascuna:

| | Soglia | Chromium | WebKit |
|---|---|---|---|
| S15.13 pallone, e bordo della barriera (3) | ≥ 4,5 | 5,86 | 5,84 |
| S15.13 maglia | ≥ 3 | 4,05 | 4,04 |
| S15.13 rete | ≥ 2 | 2,18 | 2,17 |
| S15.14 punto più chiaro | ≥ 3 | 4,47 | 4,45 |
| S15.15 variazione in mira, su 10 s | ≤ 10% | 8,9% | 8,8% |
| S15.15 variazione nell'esultanza, luminanza | < 0,1 | 0,012 | 0,012 |

- Su 4 minuti di mira, in Chromium: rete 2,16, maglia 3,99, variazione 8,2%. I margini stretti sono rete e variazione.
- I guanti, azzurri dalla #66, hanno 3,8 (calcolato), con S15.13 verde in tutte le scene. Con "Palo" la luce dorata ha lo stesso colore della maglia, quindi S14.4 vale; i pali bianchi hanno più contrasto che sul prato.

**Fluidità (S15.17) e processore (S15.19).** A `npm run test:fluidita` si aggiungono 5 s di mira prima di "Tira", al posto di 1, e una prova nuova:
- stesse condizioni di S12.7, 10 s di mira senza toccare lo schermo;
- `Performance.getMetrics` del protocollo di Chromium: aumento di `TaskDuration` diviso per la durata. È il tempo occupato del **processo della pagina, filo principale**, dove senza scheda grafica sta anche il disegno del canvas;
- non si somma il tempo di tutti i processi: il rallentamento simulato da solo ne occupa circa l'80%, anche a gioco fermo.

| [E32] | Rigori | Punizioni | Soglia |
|---|---|---|---|
| Fluidità, 1.0.1 → prototipo, mediana di 3 giri | 99,8 → 98,4% | 97,7 → 98,1% | ≥ 95% |
| Solo i 2 s dopo il gol, prototipo | 92,9% | 92,9% | nessuna |
| Processore in mira, rallentato 4 volte | 9,9% | 7,2% | ≤ 25% |
| Lo stesso, senza rallentamento | 7,2% | 7,1% | - |
| Processore in mira, 1.0.1 e 1.0.7 | 0% | 0% | - |

| Codice della #58, tester, mediana | Rigori | Punizioni |
|---|---|---|
| Fluidità, 1.0.1 → nuova | 100 → 98,4% | 97,9 → 98,1% |
| Solo i 2 s dopo il gol, nuova | 93,8% | 93,8% |
| Processore in mira, rallentato 4 volte | 8,8% | 7,6% |

I 5 s di mira alzano la percentuale totale. Con 1 s, come nelle prove della #60 e della #62, i rigori starebbero a circa il 96,6% (calcolato). Il costo sta nell'esultanza insieme al rigonfiamento della rete. Restano manuali scatti e calore sull'iPhone. La soglia del 25% si può confermare.

**Aiuti che valgono per tutta la scena.**
- `senzaPubblico` prima di aprire la pagina in ogni confronto di scena ferma: resta l'uguaglianza esatta di tutta l'immagine, senza tolleranze né zone ritagliate. S15.11 si prova a parte sulla scena vera.
- `disegni.ts` e `osservaPali` non registrano il ridisegno della sola fascia, che riconoscono da un `clip` senza regola su `#scena`.
- In 1 s di mira nessun disegno intero e al massimo 12 della fascia; a fine serie nessuno.
- `s14-porta` controlla anche la rete **davanti al pubblico**: `cercaRete`, in `tests/supporto/porta.ts`, cerca i fili a riposo dove devono passare e confronta ogni pixel con ciò che ha dietro, lo strato del pubblico sopra l'orizzonte e il terreno sotto. In basso, in alto e, nei rigori, davanti agli spettatori deve riconoscerne più del 95%. Nelle punizioni la visuale è più alta della porta e dietro la rete c'è solo il prato: quei punti devono essere zero.
- Il limite dei ridisegni della fascia è `ridisegniMassimi(ms)`, in `tests/supporto/pubblico.ts`: 12 al secondo **più uno**, perché il primo può cadere subito dopo l'inizio del conteggio. Lo usano `s15-pubblico`, `s7-esito`, `s7-fine-tiro` e `s7-serie`.
- Il parapetto si controlla in `s15-pubblico.spec.ts`; S15.1 si misura sopra di esso.

**Tempi in CI.** 377 test per motore, da 354. I pesi sono stati ricalcolati e WebKit ha una parte in più: vedi §9.

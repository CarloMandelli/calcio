# Architettura, §2, erba

### Erba (#60) [E30]
Copre S12 e S13. Cambia solo `rendering`: fisica, avversari, simulazione, `gioco` e scenario restano uguali.

**Visuale.** Resta ferma da `mira` a `esito` (design §4): nel codice dipende solo da modalità, partenza e misura della scena, mai dal tiro. Durante il tiro può cambiare solo la misura, se si ruota il telefono. Il prato si prepara quindi una volta e poi si copia.

**Tecnica.** Quattro passaggi, nell'ordine:
1. le strisce piatte della 1.0.1, con i bordi netti;
2. sopra, i fili: triangoli semitrasparenti in quattro verdi, due più chiari e due più scuri del prato, **uguali per tutte le strisce**. Le strisce restano perché cambia solo ciò che sta sotto;
3. le linee e il dischetto, sopra i fili: bordi e spessori minimi non cambiano;
4. con la #62, le ombre dei pali (S14.2), ferme anch'esse, tra i fili e le linee.

Regole dei fili:
- Si procede per righe dello schermo, dall'orizzonte in giù. Altezza, larghezza e distanza tra i fili sono in metri per `s = p.scalaSuolo(y)`, i pixel per metro del suolo a quella riga: `(y − yOrizzonte) / altezzaVisuale`. La funzione sta in `Proiezione`.
- L'opacità si moltiplica per `forza = min(1; (s / scala al pallone) ^ sfumatura)`: piena dal pallone in giù, sempre minore verso la porta. Sotto 0,05 i fili non si disegnano.
- A ogni gruppo di quattro fili vicini si dà un filo per colore, in ordine casuale. Con un ordine fisso si vedevano diagonali; con colori del tutto casuali nascerebbero macchie chiare, che peggiorano S12.3.
- Fili della stessa fascia (6 px o una riga) e dello stesso colore stanno in un solo tracciato con un solo `fill`.
- Casualità: `creaCasuale` di `comune` con un seme **costante** scritto in `prato.ts`, creato a ogni preparazione. È un generatore separato: non legge il seed del tiro e non consuma estrazioni della simulazione. Stesso scenario e stesso formato danno quindi lo stesso prato.

Scartati: fili disegnati a ogni fotogramma (30-60 ms ciascuno); una trama a immagine ripetuta (è una risorsa in più e in prospettiva sfarfalla); rumore per pixel (non dà fili riconoscibili).

**Moduli.**

| File | Che cosa fa |
|---|---|
| `rendering/prato.ts`, nuovo | `disegnaPrato`: strisce, e fili, con i loro colori e misure (design §4, "Erba") |
| `rendering/strato.ts` | Conserva l'immagine di prato e linee e la rifà quando serve. Dalla #62 vale per un rettangolo qualunque: vedi "Porta" |
| `rendering/scena.ts` | Cielo e tribuna, poi la copia del terreno, poi il resto. Disegna le linee sul terreno e compone la chiave. `OPACITA_OMBRA` vale per pallone e giocatori |
| `rendering/proiezione.ts` | `scalaSuolo(y)` |
| `main.ts` | Crea gli strati in `avviaGioco` e li passa a ogni disegno |

- L'immagine ha la densità della scena, al massimo 2, e contiene solo le righe da `floor(yOrizzonte · densità)` in giù; sopra è trasparente. Si copia a coordinate intere e scala 1, con `setTransform(1, 0, 0, 1, 0, 0)`: nessuna sfocatura.
- `copia` prende le misure del canvas nascosto dall'area e gli dà la stessa trasformazione della scena, spostata di altrettanto: `disegna` usa le coordinate di sempre.
- Se il canvas nascosto non dà un contesto, `disegna` lavora direttamente sulla scena, a ogni fotogramma.
- Vincoli dei test esistenti, che osservano il canvas: il cielo resta la **prima** cosa disegnata, con un solo `createLinearGradient` per fotogramma; la preparazione viene dopo e non usa `createLinearGradient` né `translate`, né i colori `#F4F6F8`, `#0B2A16`, `#FFC53D` nei riempimenti.

**Quando si rifà.** La chiave è: modalità, `x` e `z` della partenza, larghezza e altezza della scena in px CSS, larghezza e altezza del canvas in pixel (cioè la densità). Si conserva una sola immagine.

| Evento | Preparazioni |
|---|---|
| Scelta della modalità | 1 |
| Nuovo rigore, "Rigioca" nei rigori | 0: la partenza è la stessa |
| Nuova punizione | 1, all'inizio della dissolvenza |
| Carica, volo, esito, movimento ridotto | 0 |
| Rotazione e ritorno | 2, una sotto il velo; l'immagine finale è identica |

**Costo [E30]**, su un Mac M1 Max; **non misurato su iPhone**.

| Preparazione | 320 × 568 | 390 × 844 | 430 × 932 |
|---|---|---|---|
| Chromium, senza scheda grafica | 21-25 ms | 33-46 ms | 42-58 ms |
| WebKit, dopo la prima | 15-18 ms | 14-23 ms | 17-25 ms |

- La primissima preparazione in WebKit dura 140-170 ms, motore da avviare compreso: cade sul tocco della modalità.
- In Chromium rallentato 4 volte sono 120-230 ms. Sull'iPhone la stima è di pochi fotogrammi **[S]**, durante la dissolvenza, quando non si muove altro. Se l'utente vede uno scatto tra una punizione e l'altra, il rimedio è preparare il terreno successivo durante l'attesa dell'esito, con una seconda immagine.
- Memoria: al massimo circa 3 MB, a 430 × 932.
- JavaScript: da 16,9 a 17,6 kB gzip.
- Per fotogramma una copia sostituisce il disegno di strisce e linee: vedi la fluidità al §8.

**Card successive.** L'ordine degli strati è: cielo, tribuna, **terreno (fermo)**, rete, ombre, poi figure e pallone per `z`.
- Pubblico (#58): si disegna tra cielo e terreno, vedi "Pubblico". Il terreno è trasparente sopra l'orizzonte e non va rifatto.
- Porta (#62, S14): vedi "Porta". Le ombre dei pali entrano nel terreno, prima delle linee; rete e pali restano dopo.
- Figure e pallone (#59, #61): non toccano il terreno. Le loro ombre restano fuori, perché si muovono.
- Ciò che si anima non deve entrare nella chiave: rifarebbe il prato a ogni fotogramma.

**Valori e limiti.** Il designer ha confermato quelli del prototipo (design §4, "Erba") e sono nel codice. Se ne cambia uno si rimisurano S12.3, S12.4 e S13.1-S13.3. Gli altri valori "provati" lo sono solo a 390 × 844 in Chromium, uno alla volta o quasi.

| Valore | Nel codice | Limiti tecnici |
|---|---|---|
| Strisce | `#2E7D46`, `#2A7341` | Come nella 1.0.1 |
| Fili chiari, opacità | `#6FB95A`, `#57A352`; 0,42 | fino a 0,60 provato |
| Fili scuri, opacità | `#0F4526`, `#17522D`; 0,55 | fino a 0,80 provato. Chiari e scuri devono compensarsi: la media delle strisce resta quella del colore sotto |
| Altezza, larghezza | 0,055 m, 0,011 m | altezza fino a 0,075 provata |
| Distanza tra i fili | 0,021 m, minimo 2 px | dimezzarla quadruplica i fili; con 0,030 m e 2,5 px la preparazione cala del 40% |
| Variazione dell'altezza, inclinazione | da 0,6 a 1,2 volte; ±0,45 volte l'altezza | liberi |
| `sfumatura` | 1 | da 0,7 a 1,5 provati; S13.2 chiede un rapporto di almeno 2 e con 0,7 è 3,9 a 390 × 844 |
| Opacità dell'ombra | 0,50; nella 1.0.1 era 0,45 | vedi sotto |

- **Luminosità massima.** Luminanza relativa media di ogni riquadro di 8 × 8 px: al massimo **0,171** dove può stare dietro o accanto al portiere (`z < 3 m`), per i 3:1 della maglia; 0,273 altrove, per pallone e bordo della barriera; 0,300 per le linee. Il verde chiaro delle strisce vale 0,157 e lo scuro 0,131: vicino alla porta il margine è del 9%, quindi lì i fili devono restare tenui.
- **Luminosità minima.** Scurire il prato abbassa il contrasto dell'ombra (S12.4).
- **Ombra.** Con opacità 0,45 il contrasto medio resta quello della 1.0.1, ma nei punti peggiori scende al 96%. Con 0,50 è in media il 106% e mai sotto il 102%. Vale anche per le ombre dei giocatori, che usano la stessa funzione.

**Misure del prototipo [E30]**: quattro formati, rigori e punizioni da sinistra, centro e destra, Chromium e WebKit, 32 scene.

| Criterio | Soglia | Ottenuto |
|---|---|---|
| S12.3 maglia, `z < 3 m` | ≥ 3 | 3,19-3,22 |
| S12.3 linee, su tutto il prato | ≥ 3 | 4,28-4,83 |
| S12.3 pallone e bordo della barriera, su tutto il prato | ≥ 3 | 3,95-4,46 |
| S12.4 ombra, rapporto con la 1.0.1, punto peggiore | ≥ 1 | 1,02 |
| S13.1 scarto tipo della luminanza vicino al pallone | > 0 | 0,033-0,041 |
| S13.2 variazione al pallone, a metà, in porta | mai crescente | sempre calante, per esempio 27,4; 8,3; 5,2 millesimi |
| S13.2 rapporto pallone / porta | ≥ 2 | 4,5-11,5 |
| S13.3 striscia chiara / scura, coppia peggiore | > 1 | 1,13 |
| S13.4, S13.5, S13.6 | identico | identico dopo 1 s, dopo la rotazione e con movimento ridotto |

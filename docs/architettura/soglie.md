# Architettura, §10, verifica delle soglie

## 10. Verifica delle soglie

**[V]** Le soglie provate sono rispettate. "P27" è spiegato in `etichette.md` e vale con le regole della #35. I valori del portiere e di S8 in questa prima tabella sono quelli **precedenti al tuffo a tempo**: gli attuali sono in "Tuffo a tempo: prima e dopo". "Codice" indica una misura su `src/`, con i parametri delle sezioni 4 e 5; "prototipo" una prova usa e getta con le stesse formule, non ripetuta sul codice. Il prototipo azzerava l'effetto nel rotolamento ed estraeva i valori casuali in un altro ordine: le sue percentuali possono spostarsi di qualche punto. I coefficienti sono valori plausibili, non misure reali.

| Criterio | Soglia | Ottenuto | Fonte |
|---|---|---|---|
| S4.2 | entro 1% | errore trascurabile (circa 10⁻¹³ m) | prototipo |
| S4.3 | più lento con aria | 19,8 contro 23,0 m/s | prototipo |
| S4.4 | mai decrescente | 0; 1,3; 2,5; 3,8; 5; 11,3; 17,5; 23,8; 30° | prototipo |
| S4.5 | speculare entro 1 cm | differenza 0 | prototipo |
| S4.6 | ≥ 0,5 m; ≤ 0,05 m | 1,91 m; 0 m | codice, PR #43 |
| S6.1 | 25-42% per zona | sinistra 37,0%, centro 30,7%, destra 32,3% | codice, PR #43 |
| S5.2 | si muove entro 0,3 s | a 0,3 s il centro si è spostato di almeno 0,25 m | codice |
| S5.3 | ≥ 10% ciascuna | 12,3% sui seed 0-299 del test; più basso su altri blocchi, vedi sotto | codice e P27, uguali |
| S4.10 | mai decrescente | vero a ogni potenza | P27 |
| S5.5 | almeno una per angolo e una fuori | angoli bassi 66 per lato, alti 7 per lato (prima 37 e 2); fuori 64 di lato e 132 sopra | P27 |
| S5.6 | fuori senza palo, 10-60% | fuori su entrambi i lati a **tutte** le potenze, 10-100%; `\|x\|` 4,13-4,34 m, serve più di 3,89 | P27 |
| S5.7 | gol, 10-100% | gol a tutte le potenze; `\|x\|` 1,12-1,74 m, come oggi | P27 |
| S5.8 | ≤ 0,8 m oltre il palo | 0,68 m | P27 |
| S5.9 | fuori ≥ 40%, gol ≤ 5% | fuori 100%, gol 0%, su entrambi i lati | P27 |
| S6.8 | almeno una per zona | seed 0: 224, 272 e 224 (sinistra, centro, destra) senza toccare la barriera; in ogni zona almeno una le passa sopra sui seed 0-9 | P29 |
| S6.9 | almeno una a sinistra e una a destra | sinistra/destra: 194/229 da −9 m, 165/165 dal centro, 229/194 da +9 m | codice, PR #43, e P29 |
| S7.3 | entro 6 s | massimo 5 s, il limite del §4; ci arrivano 64 tiri su 40.040 | codice |
| S8.1 | 65-85% | 69,6% (prima 69,5%) | P27 |
| S8.2 | 40-70% | sinistra 54,8%, centro 55,9%, destra 56,1% | codice, PR #45, uguale a P29 |
| S8.3 | ≤ 40% | 33,2% (invariato) | P27 |
| S8.4 | ≤ 85% | 68,4%; 69,1% su altre 10.000 combinazioni | P27 |
| S8.5 | ≤ 85% | sinistra 71,9%, centro 57,8%, destra 74,2% | codice della #47, metodo della spec (§8) |

S8.3 si misura sui seed 1000-1999, come la seconda misura di S8.1.

### Tuffo a tempo: prima e dopo [P30]
**Confermato sul codice dalla #53**: S8.1-S8.5 danno gli stessi numeri del prototipo. La tabella sopra e le percentuali in "Altre misure" valgono per il portiere precedente, dove non è scritto altro. "Prima" è rimisurato sul codice della #51 con gli stessi programmi e dà gli stessi numeri. Griglia di S8; tempi e mira su 300 seed.

| Criterio | Soglia | Prima | Dopo |
|---|---|---|---|
| S5.2 | si muove entro 0,3 s, mai prima | 0,02-0,06 s | 0,02-0,06 s |
| S5.3 | ≥ 10% per zona | 12,3% | 12,3%, stesse estrazioni |
| S5.4 | ≤ 6 m/s | 6 | 6 |
| S5.9 | fuori ≥ 40%, gol ≤ 5% | 100%, 0% | 100%, 0% |
| S5.10, di lato | ≤ 0,15 m | nessuna preparazione | 0 m |
| S5.10, durata con volo ≥ 0,8 s | ≥ 0,15 s | 0 | 0,15 s il minimo |
| S5.11, attesa media del tiro peggiore | ≤ 0,10 s | 0,92 rigori; 3,22 punizioni | 0,055; 0,050 |
| S5.11, attesa massima | ≤ 0,20 s | 0,97; 3,34 | 0,13; 0,13 |
| S5.12, almeno 0,05 s prima | ≥ 10% in ogni tiro | sempre | 50% rigori; 34% punizioni |
| S5.12, almeno 0,05 s dopo | ≥ 10% in ogni tiro | 0% | 14% rigori; 15% punizioni |
| S5.13, media dei tiri centrali | > 0,19 m | 0,16; 0,17 | 0,22; 0,23 |
| S5.13, media dei tiri angolati | ≥ 0,25 m | 0,16; 0,17 | 0,28; 0,29 |
| S5.13, massimo | ≤ 0,8 m | 0,57 | 0,58 |
| S5.14 | 10-40% | 4,2 rigori; 3,9-4,5 punizioni | 19,8; 22,0-24,1 |
| S6.4, S6.5, S6.7 | come S5 | rispettati | rispettati |
| S7.3, durata | ≤ 6 s | 5 s | 5 s |
| S7.3, pallone sospeso | ≤ 0,1 s | 0,063 s | 0,063 s |
| S4.7 | energia mai in aumento | 0 casi | 0 casi su 46.200 tiri |
| S8.1 | 65-85% | 69,6% | 72,9% |
| S8.2 sinistra, centro, destra | 40-70% | 54,8; 55,9; 56,1% | 55,6; 55,0; 55,3% |
| S8.3 | ≤ 40% | 33,2% | 33,9% |
| S8.4 | ≤ 85% | 68,4% | 72,2% |
| S8.5 sinistra, centro, destra | ≤ 85% | 71,9; 57,8; 74,2% | 55,0; 55,4; 53,9% |

- Su altri 4000 seed: S8.1 73,8%, S8.3 34,3%, S8.2 56,0; 55,2; 55,3%.
- **Difficoltà media.** Su tutta la griglia i gol passano dal 30,8 al 35,8% nei rigori e dall'11-14 al 14-17% nelle punizioni: il tiro migliore cambia poco, i tiri qualsiasi segnano un po' di più. È l'effetto voluto da S5.14.
- **Tiro facile da sinistra**, (−0,095; −0,134; 43%): dal 71,9 al 42,0%. Con il metodo di S8.5 le punizioni fuori griglia non superano più il 70%, il caso di D24 (D27).
- **Ricerca fitta** attorno alle migliori, sul codice (#53): sinistra 55,0%, centro 55,8%, destra 56,0%; rigori 73,3%. La punizione migliore resta più difficile del rigore migliore, come vuole D12.
- **Punti che segnano sempre (D31).** Nelle punizioni, sfiorando l'ultimo giocatore della barriera, il pallone cambia direzione e inganna il portiere, che prevede l'arrivo senza ostacoli. Caso noto: da (9; 22), punto (−0,2177; −0,0678) al 90,92% di potenza. Questi punti sono larghi 0,001-0,005 raggi, al massimo mezzo pixel, ed esistevano già prima della #53: né la griglia né le 1000 combinazioni di S8.5 li trovano. Con un errore realistico del dito e del tempo segnano il 23-27%. Accettati; si riesamina se l'utente trova un tiro che segna quasi sempre o se una modifica li rende più larghi di 0,005 raggi
- **S5.12 è al limite come S5.3.** Dipende dal blocco di seed: nel 2-3% dei blocchi da 300 qualche tiro scende sotto il 10% di tuffi in ritardo, con un minimo del 6,7%. Il 14-15% della tabella vale per i seed 0-299 del test. Non abbassare `PROBABILITA_TARDI`.
- **Punizioni da altre partenze**: S5.12 è rispettato su tutti i 13.860 tiri dal 60% di potenza in su, da 36 partenze tra 18 e 25 m. È il caso più stretto, perché il portiere ha più strada: `VOLO_PREPARAZIONE` non può partire da 0,60 s.
- **Tiri forti.** La preparazione non si interrompe con un salto: il tuffo parte dalla piega raggiunta. Nei rigori con la zona indovinata dura in media 0,09 s al 100% e 0,30 s al 50%; è sotto un fotogramma nel 15% dei casi al 100%, mai al 50%. Le mani si spostano al massimo di 0,30 m per fotogramma, prima 0,32.
- **Sensibilità.** Tuffi in ritardo dal 15 al 25%: S8.2 e S8.5 salgono fino a 6 punti, i rigori quasi non cambiano. Errore centrale e verticale da 0,16 a 0,20 m: S8.3 arriva a 39,1%.

### Tiri molto fuori: prima e dopo S5.15
Misurato il 2026-12-30 su una copia del ramo `card/53`, cambiando solo la riga di `mira` (§5); poi nel codice con la stessa card. Nessuna difficoltà da ritarare.

| Criterio | Prima | Dopo |
|---|---|---|
| S5.15, tuffi dal lato opposto, 300 seed | 39.443, in 356 tiri della griglia su 2.310 (punizioni); 0 nei rigori | 0 |
| S5.9 | fuori 100%, gol 0% | uguale |
| S5.11 media e massima | 0,055 e 0,129 s | uguali |
| S5.12 in anticipo, tiro peggiore | 50% rigori; 42% punizioni | 50%; 31% |
| S5.12 in ritardo, tiro peggiore | 14%; 17% | uguali |
| S5.13 | §10, "Tuffo a tempo" | uguale: riguarda solo tiri in porta |
| S5.14 rigori; sinistra, centro, destra | 19,8; 22,5; 24,1; 22,0% | uguali |
| S8.1, S8.3, S8.4 | 72,9; 33,9; 72,2% | uguali |
| S8.2 sinistra, centro, destra | 55,6; 55,0; 55,3% | uguali |
| S8.5 sinistra, centro, destra | 55,0; 55,4; 53,9% | uguali |

Esiti sulla griglia, 100 seed per tiro:

| | Gol | Parata | Fuori | Palo | Barriera |
|---|---|---|---|---|---|
| Rigori, prima | 27.049 | 28.800 | 19.250 | 1.901 | - |
| Rigori, dopo | 27.049 | 29.115 | 18.935 | 1.901 | - |
| Punizioni, prima | 36.431 | 40.918 | 120.599 | 6.237 | 26.815 |
| Punizioni, dopo | 36.428 | 41.045 | 120.473 | 6.240 | 26.814 |

- Qualche "Fuori" diventa "Parata": 315 in più nei rigori (1,6% dei fuori) e circa 126 nelle punizioni. Sono palloni che passano a 3,9-4,3 m dal centro, appena oltre il palo, dove ora arrivano le mani. Il tiro che cambia di più passa da 246 a 217 "Fuori" su 300.
- I 3 gol in meno nelle punizioni sono palloni che entravano dopo un tocco.

### Altre misure

**S5.3 è un criterio al limite.** Sui tiri lenti la lettura arriva a 0,55 e ogni zona non letta esce in media il 15% delle volte. Su 300 seed il minimo oscilla: 12,3% sui seed 0-299 del test, 10,3% nella misura indipendente su molti blocchi riportata in `docs/state.md`. Su 1000 blocchi disgiunti **[P27]** la mediana è 13,0%, il minimo 9,0% e 10 blocchi stanno sotto il 10%. Il test a seed fisso è quindi valido, ma non c'è margine: `L` non va alzata, e cambiare i seed o l'ordine delle estrazioni può farlo fallire. Le regole nuove danno gli stessi numeri.

**Sopra il 60% di potenza [P27].** L'uscita di lato funziona allo stesso modo fino al 100%. Il ritocco al portiere (§5) serve a questo: con il portiere del prototipo, S8.4 darebbe 99,1%. I tiri dell'80, 90 e 100% che arrivano a 3,45 m dal centro segnerebbero il 77, 94 e 100% delle volte. Lasciando invariato il portiere, l'uscita di lato andrebbe limitata a circa il 75% di potenza. Con il ritocco, la media dei gol sulle combinazioni con `|u| ≤ 0,4` resta 36,98%, identica a prima. Su 20.000 tiri a caso i gol passano dal 39,6 al 37,2%, i pali dall'1,4 al 2,6% e i fuori di lato da 0 all'1,2%.

**Punizioni e S6.9 [P27].** La formula del §4 senza aggiunta basta: da ogni partenza oltre 160 combinazioni escono da ciascun lato, e S4.10 vale. Le card #12-#14 non cambiano progetto. Provata con i 18,5° dei rigori, S8.2 resta uguale ma i tiri larghi finiscono fino a 13,4 m oltre il palo invece di 8,5.

**S8.2 prima del tuffo a tempo**, con il portiere della #35 e `L = 0,40`; i valori attuali sono sopra. S8.2 e "altri seed" (4000 seed diversi da quelli del test, stessa combinazione) sono misurati sul codice, PR #45; le colonne con altri valori di `L` sono P29.

| Zona | Migliore `(u; v; potenza)` | S8.2 | Altri seed | `L = 0,20` | `L = 0,30` | `L = 0,50` |
|---|---|---|---|---|---|---|
| sinistra | (−0,2; 0,6; 100%) | 54,8% | 56,1% | 65,6% | 60,3% | 49,9% |
| centro | (−0,2; 0,6; 100%) | 55,9% | 58,4% | 66,5% | 61,8% | 51,3% |
| destra | (0,2; 0,6; 100%) | 56,1% | 55,8% | 66,7% | 61,8% | 51,9% |

- **Fuori griglia, prima della #53**, dai lati si segnava di più: 4 e 6 combinazioni su 1000 oltre il 70%, nessuna dal centro, e con una ricerca fitta 76,3% da sinistra, 59,3% dal centro e 75,7% da destra (card #14). Era il limite accettato in D24. La causa era il confine a 1,0 m misurato dal centro della porta e non dal portiere: corretta nella #53 (§5), quindi vale D27.
- `L` è un comando prevedibile: con quel portiere 0,1 in più toglieva circa 5 punti, e tra 0,20 e 0,50 S8.2 restava nella soglia. Con il tuffo a tempo va rimisurato.
- Dai lati la combinazione migliore passava **di fianco** alla barriera, verso la metà del portiere: a regolare la difficoltà lì è il portiere, non la barriera. Dal centro passa di fianco o sotto, secondo il palo coperto.
- Con barriera e portiere, sulla griglia dalle tre partenze con seed 0-9 (23.100 tiri): durata massima 5 s, pallone sospeso al massimo 0,063 s, mai più di un passo immobile, energia mai in aumento. Gol dopo un tocco della barriera: 7 dal centro, nessuno dai lati; il test di S7.1 parte quindi dal centro o da un pallone preparato.
- I rigori non cambiano: 0 differenze su 27.700 tiri rispetto al ramo `card/12`.

**Pallone bloccato sulla traversa: risolto nella #34.** Prima, su un comando noto (seed 64, in `s7-traversa.test.ts`), il pallone restava immobile sulla traversa da 1,48 s a 5 s, poi "Palo". La velocità restava 1,85 m/s, ma la **posizione** non cambiava: `urtaPorta` riportava il pallone al punto del tocco, all'inizio del passo, e il passo si ripeteva identico. Con le regole "Appoggio" e "Incrocio" del §4 il caso noto scivolava giù e finiva "Palo" a 4,15 s; dalla #53, con lo stesso seed, tocca il portiere.

| Prova (PR #40 e card #34) | Palloni | Bloccati prima | Bloccati dopo |
|---|---|---|---|
| Messi a mano sull'incrocio | 723.575 | 80 | 0 |
| Tiri veri verso la parte alta della porta, con la sola regola "Appoggio" | 5.802.590 | 38 su 1.203.780 | 0 |

- L'energia non aumenta in nessuna di queste prove sull'incrocio.
- Sulla griglia di S8, seed 0-29, esito, tempo, arrivo e ultimo contatto sono identici a prima. Fuori griglia cambiano 25 tiri su 2.400.000, uno da "Palo" a "Parata": il pallone, liberato, arriva al portiere.
- `s7-traversa.test.ts` controlla lo spostamento, non la velocità: nessun pallone in aria può spostarsi meno di 10⁻⁶ m per più di 5 passi di seguito.

Altre prove **[V]**, fatte prima delle regole nuove:
- Velocità del pallone, codice: su 231.000 rigori della griglia (300 seed) e 320.000 fuori griglia, il pallone non resta mai in aria sotto 0,3 m/s per più di 0,08 s. Lo stesso vale per 320.000 tiri dalle partenze delle punizioni, con il portiere spostato di 0,3-1,0 m e senza barriera; velocità di tiro e lettura erano quelle dei rigori.
- Punizioni da sinistra e dal centro, prototipo: stessa prova, massimi 59% e 52%.
- Effetto nel rotolamento, codice: conservarlo o azzerarlo non cambia S8.1 e S8.3; gli angoli bassi passano da 37 a 33 combinazioni per lato.
- Passo, codice: tra 240 e 960 Hz, a porta vuota e senza tocchi di palo, il punto di arrivo cambia in mediana di 0,02 mm. Dopo i rimbalzi può cambiare di più: 36 mm al 99° percentile, 89 mm al massimo. Nessun esito cambia. `DT` è fisso e non dipende dai fotogrammi, quindi S4.8 non ne risente; cambiarlo richiede di rimisurare S8.

Non provati, perché spettano all'utente: punizioni complete e tuffo a tempo su un telefono reale, prestazioni su telefono, Chrome su Android. La suite E2E intera sul sito pubblicato è superata (§8).

### Regolare la difficoltà
Lo sviluppatore verifica S8 appena portiere o barriera cambiano, S8.5 compreso (§8). Ordine di intervento:
1. probabilità di lettura `L`, separata per rigori e punizioni;
2. nelle punizioni, probabilità di un tuffo in ritardo (`PROBABILITA_TARDI`), entro S5.12;
3. errore di mira del portiere, entro S5.13 e S5.14;
4. ritardo, entro S5.2 e S8.4.

Non toccare le velocità di S3.5 né aggiungere errore al tiro. Margini stretti con il tuffo a tempo: S5.3 (nessuno in pratica), S5.12 in ritardo (4 punti sui seed del test, nessuno in pratica), S5.13 (0,03 m), S8.3 (6 punti), S5.8 (0,12 m), S5.6 (0,24 m). Alzare `L` abbassa S5.3 e S8.1.

Ritardo e accelerazione del portiere proteggono S8.4: con ritardo 0,02-0,08 s la migliore fuori griglia saliva al 78%, e con accelerazione 60 m/s² all'85,5% (misure con il portiere della #35, quando S8.4 era al 68,4%; ora è al 72,2%, quindi il margine è minore). Non rallentarlo senza rimisurare S8.4.

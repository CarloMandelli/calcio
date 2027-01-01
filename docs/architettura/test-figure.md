# Architettura, §8, test di portiere e barriera

### Portiere e barriera: aspetto (#59) [E34]
`tests/supporto/sagome.ts` misura copertura, sporgenza e varchi nel piano della figura e contiene le pose della tabella del §2, con i valori della 1.0.12 scritti come numeri. `tests/supporto/figure.ts` porta le figure sullo schermo e sceglie i punti da leggere: il più interno di ogni pezzo visibile, in luce e in ombra, e quelli lungo i bordi.

| Criterio | Dove | Come |
|---|---|---|
| S17.1, S17.2 | `s17-figure.test.ts` (U) | Dai contorni, in piedi, per il portiere e i quattro giocatori: testa con i capelli, spalle contro fianchi, quota delle mani, divisa completa, ginocchio e scarpa scoperti |
| S17.3 | `s17-figure.test.ts` (U), `s17-figure.spec.ts` | U: la fascia in ombra sta a destra nei pezzi verticali, è meno di metà della maglia e cambia senza scatti mentre il corpo ruota di 360°. E: contrasto sui pixel del busto a 390 × 844, rigori |
| S17.2, S17.4 | `s17-figure.spec.ts` | In mira, nei quattro formati, rigore e tre zone: tinta di ogni pezzo in luce e in ombra. Le tinte attese sono scritte nel test |
| S17.5 | `s17-figure.test.ts` (U), `s7-serie`, `s6-punizioni` | U: ogni coppia differisce in due aspetti; il posto decide il giocatore, da ogni partenza e nel salto. E: carnagione di ciascuno, anche nel tiro successivo |
| S17.6, S17.7 | `s17-figure.test.ts` (U) | Copertura, sporgenza e varchi nelle pose della tabella e nel tuffo a sei valori di `posa`; sporgenza, prato e varchi su tiri veri fino allo stacco. In piedi sporge al massimo di 0,07 m. Una prova toglie un braccio e metà busto e pretende che il varco si trovi |
| S17.6, S17.7 sul pallone che passa accanto (D64) | `s17-tocco.test.ts` (U) | 4.000 tiri per modalità. Nel tuffo: mai oltre 0,10 m, per non più di due fotogrammi, e il pallone respinto è sulla figura. In tutto il tiro, portiere e barriera: i limiti di S17.7 |
| S17.7, campione intero (D64) | `tests/a-richiesta/tocco.test.ts`, `npm run test:tocco` | 40.000 tiri per modalità: vedi sotto |
| S17.8 | `s17-figure.test.ts` (U) | Tiri veri, tutte le pose di S16: stessi pezzi e materiali, nessuno scatto di contorni e ombre a 10⁻⁵ s di distanza, anche allo stacco; scarpe intere sul prato; misure da chinato. Ginocchia: `s16-caduta` |
| S17.3, S17.8, S17.10 | `s17-figure.spec.ts` | Tinte e testa anche in volo, a terra e in piedi con il pallone |
| S17.8, S17.5, S6.6 | `s17-figure-pose.spec.ts` | Stesse tinte di capelli, pelle e divisa in ogni posa; nel salto i giocatori sono gli stessi pixel che a terra, solo più in alto; dopo la rotazione del telefono le figure sono identiche |
| S17.9 | `s16-*`, `s5-*` | Soglie di S16 invariate |
| S17.10 | `s17-figure.spec.ts`, `s13-prato`, `s15-pubblico` | Testa: almeno metà dei punti del contorno a 3:1 contro lo sfondo accanto, letto dagli strati di terreno e pubblico. Bordo della barriera: chiaro in almeno il 98% dei punti, anche tra due vicini. Maglia, guanti in luce e in ombra e bordo contro i riquadri peggiori |
| S17.11 | `s6-figura-barriera.test.ts`, `s16-tuffo.spec.ts` | Ombre a terra, come prima |
| S17.24, S12.2 | `s12-confronto.test.ts`, `s17-figure.test.ts` | Simulazione identica alla 1.0.1; fino allo stacco la figura dipende solo da capsula, `posa` e `preparazione` |
| S17.25 | `s17-figure.test.ts` (U), `test:fluidita` | U: un'immagine per posto e per inquadratura, nel salto solo copie. A richiesta: le prove di prima più una punizione che finisce "Barriera" |
| S17.12 | A mano | Sull'iPhone dell'utente |

**Come i test leggono le figure.**
- `disegni.ts` e `canvas-finto.ts` conservano i contorni disegnati su ogni canvas nascosto e, a `drawImage` sulla scena, li spostano dove l'immagine è copiata.
- In aria lo scarto ammesso per i giocatori è 0,75 px invece di 0,1, perché le immagini si copiano a pixel interi; a terra resta 0,1.
- `s5-tocco-visibile` è cambiato in due punti: per chi è al centro il pallone può fermarsi fino a 2,5 px dalla figura, prima 1,5 (D62); un pallone che passa accanto può sovrapporsi fino a 0,07 m, prima 0, in meno del 3% dei casi.

**Pallone che passa accanto, limiti di D64.** `tests/supporto/tocco.ts` conta i tiri in cui il pallone, senza toccare la sagoma, si sovrappone a portiere, barriera o almeno uno dei due. Ammessi, per modalità: 2 tiri su 100, 5 su 1.000 oltre 0,05 m, mai oltre 0,10 m. In `npm test` restano 4.000 tiri per modalità; `test:tocco` ne prova 40.000 e si rilancia se cambiano le figure, il tuffo, il salto della barriera o il lancio.

**Tempi in CI.** 425 test per motore, da 410 prima della #59. Unit test: 977.

# Architettura, §8, test della porta

### Porta (#62) [E31]
| Criterio | Dove | Come | Prototipo |
|---|---|---|---|
| S14.1 | `s14-porta.spec.ts` | Profilo di pixel attraverso i due pali e la traversa: chiaro a sinistra e in alto, scuro a destra e in basso, stesso verso sui due pali | sì |
| S14.2 | `s14-porta.spec.ts`, `s14-pali.test.ts` (U) | U: base, direzione, spessore minimo di 1,5 px, ordine sotto le linee. E: sul terreno (`osservaTerreno`), il prato lungo la direzione attesa è più scuro di quello accanto, dalla base di ciascun palo; la linea di porta resta bianca | 1,5-1,6 calcolato; circa 1,8 con i valori nel codice |
| S14.3 | `s14-porta.spec.ts` | Bordo interno letto dai pixel contro la proiezione di `\|x\| = 3,66` e `y = 2,44` | asse e spessore: 0,4 px al massimo |
| S14.4 | `s14-porta.spec.ts` | Due metodi (design §9). Pali bianchi: quota dei pixel dello spessore con almeno 3:1 rispetto al fondo accanto. Con "Palo": contrasto della sola fascia in luce, sui pixel pieni, e quota dello spessore che occupa, dove un pixel coperto in parte conta per la parte coperta | bianchi 60%; dorati 3,21 e 65% (nel codice) |
| S14.5 | `s14-porta.spec.ts` | Vertici tracciati sul canvas nascosto della rete contro la scatola diritta, proiettata dal test | almeno 6,8 px |
| S14.6 | `s14-rete.test.ts` (U) | `riposo`: ferma su pali, traversa e terra; sempre dentro la scatola, mai `z > 0` | nessun punto fuori |
| S14.7 | `s14-porta.spec.ts` | Pixel di portiere, linea di porta e pallone uguali al loro colore dove la rete passa dietro; tra i fili si vede il fondo | - |
| S14.8 | `s14-porta.spec.ts` | `#scena` identica dopo 1 s | sì |
| S14.9 | `s14-rete.test.ts` (U) | Sui gol della griglia, per ogni tocco e per la somma, su punti ogni 0,1 m | 0,19 m |
| S14.10 | `s14-rete.test.ts` (U), `s14-porta.spec.ts` | U: spostamento sullo schermo nei quattro formati, sui gol al 50%. E: un gol per modalità e formato, dai vertici tracciati | vedi sotto |
| S14.11 | `s14-rete.test.ts` (U) | Sui gol di prova, a 60 fotogrammi al secondo: distanza del centro del pallone dalla rete spostata, misurata sulla superficie intera, spigoli compresi (`tests/supporto/rete.ts`); a 1,5 s è a terra. Nel test nessuna uscita è ammessa: i gol di prova non comprendono i casi rari di D44. La tolleranza (2 cm, 40 ms, 1 gol su 5.000, su almeno 25.000) si misura fuori dalla CI se cambia `rete.ts` o la situazione A di `fine-tiro.ts` | nella 1.0.7: 3 gol su circa 27.500, fino a 1,6 cm e 27 ms (tester) |
| S14.12 | `s7-fine-tiro.spec.ts` | Scena identica da 1,9 s fino al tiro nuovo; nei rigori il tiro nuovo ha la scena iniziale | ferma da 1,5 s |
| S14.13, S14.14 | `s7-fine-tiro.test.ts` (U) e `.spec.ts` | `tocchi` vuoto; nessuna rete ridisegnata su `#scena`, nemmeno con un pallone fermato all'esterno | sì |
| S14.15 | `s7-fine-tiro.spec.ts` | Movimento ridotto: rete mai ridisegnata, pallone entro la rete a riposo, scena prima del tiro identica a quella normale | sì |
| S12.3, S12.4, S13 | `s13-prato.spec.ts` | Invariati: leggono il terreno, ombre dei pali comprese | verdi |

Misure su 1.192 gol della griglia, rigori e punizioni, e nei quattro formati; Chromium e WebKit danno gli stessi valori sullo schermo.

**S14.10, minimo in px.** Gol al 50% di potenza che arrivano al fondo:

| | 320 × 568 | 360 × 640 | 390 × 844 | 430 × 932 |
|---|---|---|---|---|
| Rigori | 6,7 | 7,5 | 8,1 | 9,0 |
| Punizioni, griglia su 6 seed | 4,5 | 5,1 | 5,5 | 6,1 |

- Su più seed, a 320 × 568, **tutti i 1.051 gol senza tocchi** precedenti arrivano ad almeno 4,9 px.
- **Limite.** 9 gol su 1.077 restano sotto i 4 px, fino a 0,8: sono punizioni deviate da palo o portiere, che arrivano alla rete quasi ferme, a meno di 2,5 m/s. Per arrivare a 4 px la rete dovrebbe staccarsi dal pallone. Il criterio non li comprende (D43).
- La rete comincia a muoversi nel fotogramma del tocco: i 50 ms sono rispettati per costruzione. A 50 ms lo spostamento può essere ancora di 1-5 px: il criterio chiede l'inizio, non il massimo.

**Fluidità [E31]**, cinque giri alternati, mediana, metodo di S12.7:

| | 1.0.1 | Prototipo |
|---|---|---|
| Rigori | 99,6% | 97,2% (minimo 96,7) |
| Punizioni | 94,8% | 97,3% (minimo 96,9) |

| Codice della #62, tester | 1.0.1 | Nuova |
|---|---|---|
| Rigori | 100,0% | 98,8% |
| Punizioni | 96,2% | 98,0% |

Il costo è tutto nei 0,8 s del rigonfiamento.

**Supporti nuovi nella #62.** `tests/supporto/porta.ts`: `osservaPali` conserva i pixel attorno alla porta prima e dopo il disegno dei pali, `profiliPali` e `misuraOmbre` li misurano, `filiDiritti` dà la rete della 1.0.1. `tests/supporto/rete.ts`: spazio tra il pallone e la rete che si muove. File di prova: `s14-porta.spec.ts`, `s14-rete.test.ts`, `s14-pali.test.ts`.

**Tempi in CI.** `s14-porta` ha 27 test per motore: 16 di scena, 8 gol, due palloni che non muovono la rete e un controllo delle misure. `s14-rete` calcola i gol una volta sola; nel prototipo la prova completa dura circa un minuto, quindi nel test si usano un quinto dei gol per le verifiche sui punti della rete e tutti per il resto (17 s in locale). I pesi delle parti WebKit sono stati ricalcolati (§9).

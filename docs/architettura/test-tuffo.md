# Architettura, §8, test di tuffo, presa e rialzata

### Tuffo, presa e rialzata (#66) [E33]
I tiri di prova sono un campione della griglia di S8, a seed fissi, in entrambe le modalità. `tests/supporto/movimento.ts` dà un tiro come lo mostra `main.ts` (`tiroMostrato`) e le misure (`misuraMovimento`, `misuraUrti`); `istanteEsito` è l'istante della scritta.

| Criterio | Dove | Come |
|---|---|---|
| S16.1-S16.5, S16.15-S16.17, S16.20 | `s16-caduta.test.ts` (U) | Posizioni ogni 1/60 s: tempi, spostamenti, quote, accelerazione, palo, `z = 0`; continuità di posizione e velocità allo stacco |
| S16.6-S16.12, S16.18, S16.21 | `s16-presa.test.ts` (U) | Tocchi costruiti con `creaTiroDaPallone` appena sotto e appena sopra ogni limite; pallone e **capsula** disegnata a ogni istante; `svolgi` uguale a `simulaTiro` |
| S16.8, S16.10 | `s7-fine-tiro.test.ts` (U) e `.spec.ts` | Situazione D in aria, vicino alla porta e sulla traversa |
| S16.5 ombra, S16.7, S16.12, S16.14, S16.17, S16.20, S16.22, S12.3, S12.4 | `s16-tuffo.spec.ts` | Tracciati e pixel: figura, pallone, ombre, scia, scritta, soste sotto il velo e con la pagina nascosta. L'ombra ripassata a 0,60 deve arrivare a 1,58 sui pixel veri |
| S16.9, S16.13 sulla griglia | `tests/a-richiesta/prese.test.ts`, `npm run test:prese` | 46.200 tiri per modalità. Si rifà se cambiano `LIMITI`, moto, portiere o lancio |
| S16.9 dopo l'esito (D61, D63) | Stesso file e stesso comando | 400.000 tiri per modalità, fatti come nel gioco: vedi sotto |
| S16.23 | `fluidita.spec.ts` | Gol, presa e respinta per modalità |

**S16.9 dopo l'esito, limiti di D61 e D63.** Il campione è in `npm run test:prese` dalla #59: 400.000 tiri per modalità, seed interi con `mescola(seed, 0)`, punto a due decimali, pressione di 200-1199 ms, solo pallone visibile. I casi si cercano ogni 1/60 s e, oltre 1,5 cm, si rimisurano ogni 1/240. Con la griglia dura circa un quarto d'ora; resta fuori da `npm test` e dalla CI.

| | Ammesso, per modalità | 1.0.14, tester, due campioni | Codice della #59, rigori; punizioni |
|---|---|---|---|
| Oltre 2 cm, gol | 1 su 1.000, cioè 400 | 0,3 su 1.000 rigori; 0,5 punizioni | 117; 133 |
| Oltre 2 cm, altri esiti insieme | 1 su 10.000, cioè 40 | al massimo 2 su 100.000 | 5; 13 |
| Oltre 0,10 m, ogni esito | 1 su 5.000, cioè 80, e mai oltre 0,30 m | 25 e 20 casi, fino a 19,5 cm | 31; 14, entro 0,30 m |
| Oltre 0,30 s, senza gol | 1 su 50.000, cioè 8 | 3 casi, fino a 7,5 cm | 1, fino a 20,6 cm; 2 |

- I tre limiti valgono ciascuno per conto suo. I casi oltre 0,30 s **non hanno più un tetto di profondità a parte**: vale quello generale di 0,30 m (D63).
- Il caso da 20,6 cm (rigori, seed 175483, 0,34 s) è identico nella 1.0.14. È ammesso da D63: con la 1.0.20 `npm run test:prese` passa per intero.
- Sulla griglia i limiti restano più stretti: 0,10 m e nessun caso senza gol. Nella presa nessuna eccezione, in entrambe le prove.
- Si rilancia se cambiano `movimento-portiere.ts`, `LIMITI`, il portiere simulato o il lancio.
- `disegni.ts` distingue l'ombra del portiere da quella del pallone dall'opacità. `riconosciFascia` riconosce il ridisegno della sola fascia da un `clip` senza regola su `#scena`: ogni altro ritaglio deve indicarla (`'evenodd'`, `'nonzero'`).

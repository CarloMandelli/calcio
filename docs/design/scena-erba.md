# Design, §4, erba

### Erba
Copre S12 e S13. È un'illustrazione curata (D37): un prato tagliato corto e fitto, di sera. Vale con gli stessi valori per rigori e punizioni e in ogni formato. Tecnica e ordine degli strati sono in architettura §2, "Erba (#60)".

| Valore | Scelta |
|---|---|
| Strisce | `#2E7D46` e `#2A7341`, come nella 1.0.1 |
| Fili chiari | `#6FB95A` e `#57A352`, opacità 0,42 |
| Fili scuri | `#0F4526` e `#17522D`, opacità 0,55 |
| Altezza | 0,055 m, variata a caso da 0,6 a 1,2 volte; minimo 1,2 px |
| Larghezza alla base | 0,011 m; minimo 0,7 px. Ogni filo è un triangolo a punta |
| Distanza tra i fili | 0,021 m; minimo 2 px |
| Inclinazione | La punta si sposta di lato, a caso, fino a ±0,45 volte l'altezza del filo (circa 24°) |
| `sfumatura` | 1: l'opacità cala in proporzione alla scala del suolo |
| Opacità dell'ombra, pallone e giocatori | 0,50 |

Le opacità dei fili valgono dal pallone in giù. Sulla linea di porta ne resta circa il 31% nei rigori e il 26-33% nelle punizioni. Misure dei fili accanto al pallone, calcolate in px:

| | Rigore, 320 × 568 | Rigore, 390 × 844 | Punizione, 320 × 568 | Punizione, 390 × 844 |
|---|---|---|---|---|
| Altezza | 3,6-7,2 | 4,4-8,7 | 3,1-6,1 | 3,7-7,5 |
| Larghezza | 1,2 | 1,5 | 1,0 | 1,2 |
| Distanza | 2,3 | 2,8 | 2,0 | 2,4 |

- **Già misurata.** È la combinazione del prototipo dell'architetto, ombra compresa, provata in 32 scene (quattro formati, rigori e tre zone di punizione, Chromium e WebKit). Se si cambia anche un solo valore si rimisurano S12.3, S12.4 e S13.1-S13.3.
- **I fili non cambiano il verde.** Chiari e scuri si compensano e sono gli stessi su tutte le strisce: a distinguerle resta il colore sotto.
- **Vicino alla porta il prato è quasi liscio.** Dietro il portiere la trama non deve competere con la figura, e lì il margine di contrasto della maglia è il più stretto.
- **Ombra a 0,50.** Con 0,45 i fili scuri la indeboliscono in alcuni punti; così è sempre almeno pari alla 1.0.1.
- **Non si aggiungono** ciuffi, fiori, zone consumate, riflessi, luci da stadio o movimento (D38). Nessun filo copre linee, dischetto, pallone o piedi dei giocatori.

Varianti scartate guardando le schermate:

| Variante | Perché no |
|---|---|
| Fili più marcati (0,60 e 0,80) | Sembra pelliccia; i vuoti scuri disturbano pallone e ombra |
| Fili più lunghi e larghi (0,075 m) | Erba alta, non un campo curato |
| Fili più radi (0,030 m) | Segni isolati su un fondo piatto. Costa meno: è la prima riserva se la preparazione risultasse lenta sull'iPhone |
| Quasi solo chiari (0,60 e 0,30) | Schiarisce il prato e toglie profondità |
| Sfumatura più lenta (0,7) | Più trama dietro portiere e barriera, dove serve calma |

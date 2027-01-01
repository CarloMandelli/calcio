# Architettura, §5, avversari

## 5. Avversari

### Portiere
"Corpo" in S5.2 e S5.4 significa il suo **centro**, a 0,95 m di altezza da fermo; mani e braccia possono essere più veloci.

1. Rigori: parte da `x = 0`. Punizioni: distanza uniforme tra 0,3 e 1,0 m dal centro, dal lato opposto al palo coperto. `estraiPortiere(casuale, x = 0)` riceve la posizione già estratta: le sue sei estrazioni restano uguali nelle due modalità.
2. Alla partenza la simulazione calcola punto e tempo di arrivo del pallone alla linea `z = 0`, con il terreno ma senza ostacoli. Se non ci arriva, usa la posizione finale entro 5 s. Zona: centro se `|x| ≤ 1,0`, altrimenti sinistra o destra.
3. Con probabilità `L` legge la zona giusta, altrimenti sceglie a caso una delle tre. Rigori: `L` sale da 0 a 0,55 quando il tempo di volo va da 0,42 a 0,72 s. Punizioni: `L = 0,40` a ogni tempo di volo. Forma dei parametri, con la crescita solo dove serve:
   ```ts
   type Lettura = { massima: number; crescita?: { tempoMinimo: number; tempoMassimo: number } }
   const LETTURA: Record<Modalita, Lettura> = {
     rigori: { massima: 0.55, crescita: { tempoMinimo: 0.42, tempoMassimo: 0.72 } },
     punizioni: { massima: 0.4 },   // senza crescita la probabilità è sempre la massima
   }
   ```
4. **Mira.** Zona giusta: punto di arrivo più un errore gaussiano. In verticale la deviazione standard è 0,16 m; in orizzontale 0,16 m se l'arrivo è entro 1 m dal centro della porta, 0,28 m oltre 2,5 m, in proporzione nel mezzo. Il vettore dell'errore si accorcia a 0,50 m se è più lungo. Limiti `|x| ≤ 3,8` e `0,15 ≤ y ≤ 2,5`: ciò che li supera rientra di altrettanto (riflessione), altrimenti sui tiri rasoterra metà degli errori sparirebbe. In orizzontale **prima si riporta l'arrivo entro ±3,8 m, poi si aggiunge l'errore e si riflette**: vedi "Tiri molto fuori". Zona sbagliata: `(±2,0; 0,9)` o il centro.
5. **Tempi.** Preparazione, poi tuffo: vedi "Tuffo a tempo".
6. Tuffo laterale: il centro va verso il bersaglio e si ferma a 1,26 m **dal bersaglio**, che le mani raggiungono. Se il bersaglio è già a portata di mani, il centro si sposta comunque di 0,3 m verso di esso. Capsula di raggio 0,20 m che in 0,2 s ruota da verticale verso il bersaglio: 0,8 m dietro il centro, 1,40 m davanti. Centro mai sotto 0,20 m, estremi mai sotto 0,15 m. Posizione finale e inclinazione si calcolano dalla posizione **in piedi**, non da quella piegata.
7. Centro: il corpo si sposta di lato fino alla `x` del bersaglio e sale a 1,20 m, metà della capsula a braccia alzate. La capsula resta verticale e in 0,2 s arriva a raggio 0,30 m, da 0,10 a 2,30 m.

**Zona nelle punizioni.** Il portiere parte a 0,3-1,0 m dal centro: la zona giusta si ricava da `x − x del portiere`, non da `x`. Il limite resta 1,0 m; nei rigori non cambia nulla. Prima, un pallone rasoterra vicino a lui ma oltre 1 m dal centro della porta lo faceva tuffare di lato, e il corpo gli passava sopra: era la causa del tiro facile da sinistra. La correzione **non è facoltativa**: senza, con il tuffo a tempo S8.2 arriva a 69,0% e S8.5 a 82,4% **[P30]**.

**Tiri molto fuori (S5.15, D29).** In `mira`:
```ts
x: rifletti(limita(arrivo.x, -BERSAGLIO_X_MASSIMO, BERSAGLIO_X_MASSIMO) + k * x, -BERSAGLIO_X_MASSIMO, BERSAGLIO_X_MASSIMO)
```
- Riflettere anche l'arrivo portava la mira verso il centro e, oltre circa 6,3 m, dal lato opposto. Ora, con un arrivo oltre 3,8 m, il bersaglio sta sempre tra 3,3 e 3,8 m dalla parte del pallone: il portiere si tuffa verso il palo.
- Con un arrivo entro 3,8 m, quindi per ogni pallone in porta, il risultato è identico a prima.
- L'altezza **non** cambia: riportare entro i limiti anche `y` è stato provato e sposta i gol (su 308.000 tiri circa 820 in meno e 1.400 in più), senza che S5.15 lo chieda.

#### Tuffo a tempo (D26) [P30]
Vale per rigori e punizioni, con gli stessi valori. Tempi in secondi dalla partenza del tiro.

1. **Ritardo**: uniforme 0,02-0,06 s, come prima. Il portiere è fermo in piedi.
2. **Preparazione**: il centro scende di 0,12 m in 0,15 s, con legge `q² · (3 − 2q)`, poi resta piegato fino al tuffo. Capsula verticale con la base ferma: 0,80 → 0,68 m dietro il centro, 0,95 → 0,83 m davanti. Nessuno spostamento di lato. Dipende solo dal tempo trascorso, quindi non può rivelare la zona.
3. **Durata del tuffo**: `T = max(0,2; tempo di percorrenza)`, con accelerazione 80 m/s² fino a 6 m/s. La distanza va dalla posizione tutta piegata a quella finale.
4. **Errore sui tempi**, da un solo valore estratto `e` in [0, 1):
   - `e ≥ 0,15`: il tuffo finisce prima dell'arrivo, uniforme tra 0 e 0,12 s;
   - `e < 0,15`: finisce dopo, uniforme tra 0,05 e 0,06 s, moltiplicato per una quota che sale da 0 a 1 tra 0,42 e 0,60 s di volo. Sui tiri forti il portiere è già al limite e non si aggiunge altro ritardo.
5. **Inizio del tuffo**: `max(ritardo + minimo; volo + errore − T)`. `minimo` sale da 0 a 0,15 s tra 0,70 e 0,80 s di volo: garantisce S5.10.
6. Il tuffo parte dalla posizione raggiunta, anche se la piega non è finita: nessun salto. Vale per ogni zona, giusta o sbagliata. Un tiro che non raggiunge la linea usa il tempo di fine della previsione; nella griglia non ce ne sono.

Costanti in `parametri.ts`: `ERRORE_MIRA { verticale, centrale, angolato }`, `DISTANZE_MIRA`, `ERRORE_MIRA_MASSIMO`, `ABBASSAMENTO`, `DURATA_PREPARAZIONE`, `VOLO_PREPARAZIONE`, `ANTICIPO_MASSIMO`, `PROBABILITA_TARDI`, `RITARDO_TUFFO`, `VOLO_TARDI`. `SceltePortiere.errore` diventa in deviazioni standard e si aggiunge `tempismo`; `PianoPortiere` aggiunge `inizioTuffo`. `L` non cambia.

**Istantanea.** `portiere` contiene:
- `centro` e `capsula`: comprendono già la piega, e i contatti usano queste;
- `posa`: 0 fino all'inizio del tuffo, 1 dopo 0,2 s. Prima partiva dalla fine del ritardo;
- `preparazione`, nuovo, solo per il disegno: 0 in piedi, 1 piegato; nel tuffo scende a 0 come `piega raggiunta · (1 − posa)`. `creaVolo` lo interpola.

Con la piega `L` e `H` passano da 2,10 a 1,86 m. Nessuna parte della figura sporge dalla capsula di oltre 0,10 m.

**Dopo lo stacco** il disegno non segue più la simulazione: vedi §2, "Tuffo, presa e rialzata (#66)". Se l'esito arriva a tuffo in corso, solo dopo "Barriera" o nei pochi centesimi dopo gli altri esiti, il disegno lo completa con la stessa legge e lo stacco è alla fine del tuffo. Se il tuffo non è iniziato, il portiere si raddrizza e non si tuffa.

**Quanto può durare il tuffo dopo l'esito.** Dopo "Barriera" al massimo 0,675 s, dalla partenza più lontana al bersaglio più lontano; misurato 0,652 su 1.088.000 punizioni. Dopo gol, fuori e palo 0,108 s misurati. Se cambiano velocità, accelerazione, partenza o limiti del bersaglio si ricalcolano: ne dipende S16.1.

### Barriera
- Centro a 9,15 m dal pallone verso il palo più vicino; giocatori a 0,50 m l'uno dall'altro, perpendicolari a quella direzione. Zona centrale: palo scelto dal seed. La normale alla barriera è la direzione orizzontale pallone-palo.
- Giocatore: capsula verticale alta 1,80 m, raggio 0,25 m.
- Salto unico per tutti: ritardo uniforme 0-0,3 s, altezza `h` uniforme 0,3-0,5 m, moto balistico con velocità iniziale `√(2gh)`. Dopo la ricaduta i giocatori restano a terra.

### Partenza delle punizioni
Zona con probabilità 1/3 ciascuna; distanza uniforme 18-25 m; `x` uniforme in ±3 m al centro, 6-12 m ai lati.

# Design, §4, figura del portiere

### Figura del portiere [P]
La stessa costruzione vale in piedi, piegato, nel tuffo e al centro, fino allo stacco. Le pose successive sono in "Caduta, presa e rialzata" e partono da qui. Lo scheletro segue l'asse della capsula, da `da` (piedi) ad `a` (testa o mani); la corporatura è quella di "Aspetto delle figure". Due valori arrivano dalla simulazione:
- `posa` va da 0 a 1 (posizione finale) nei primi 0,2 s del tuffo;
- `q = preparazione` va da 0 (in piedi) a 1 (piegato) e nel tuffo torna a 0.

Misure in metri, `s` è la distanza dalla base lungo l'asse:

```
cosθ   = (a.y − da.y) / |a − da|
taglio = cosθ > 0 ? max(0, raggio − da.y / cosθ) : 0     la figura non scende sotto terra
base   = da, arretrata di raggio − taglio
L      = |a − da| + 2 · raggio − taglio                  base → punta della capsula
H      = L − 0,45 · posa                                 base → cima della testa
p      = min(1, 2 · posa)                                salita delle braccia, finita in 0,1 s
c      = max(0, (raggio − 0,20) / 0,10)                  0 di norma, 1 al centro a braccia alzate
arco   = 0,076 · sin(π · p²)                             quanto le mani girano al largo del viso
```

| Punto dello scheletro | Lungo l'asse | Di lato |
|---|---|---|
| Piedi | 0 | ±(0,105 + 0,065 q + 0,075 c) |
| Ginocchia | 0,54 · anche | ±(0,11 + 0,55 · (piede − 0,105)) |
| Anche | 0,49 H − 0,14 q | ±(0,10 + 0,03 c) |
| Spalle, attacco del braccio | 0,81 H | ±(0,194 + 0,05 c) |
| Testa, cima | H | sull'asse |
| Mani | da (0,49 + 0,13 q) H, `p = 0`, a L − raggio + 0,10, `p = 1` | da ±(raggio − 0,005) a ±(raggio − 0,08 − 0,10 c), più `arco` |
| Gomiti | a metà tra spalla e mano | sulla retta; al centro 0,12 c in fuori quando `posa > 0` |

- Al centro il busto si allarga con le spalle: per lato 0,05 c alle spalle, 0,04 c alla vita e 0,03 c ai fianchi.
- **Mani lungo il corpo.** Quota e scostamento stanno in `maniLungoIlCorpo`, che legge anche il movimento: `MANO_AI_FIANCHI` 0,49, `MANI_PRONTE` 0,13, `SPORGENZA_MANI` −0,005, più `arco`. Si rilanciano i test di S16.2. I due termini della sola figura, +0,10 p lungo l'asse e −0,10 c · p di lato, si sommano anche alle mani libere: così allo stacco non c'è salto.
- **Mani a metà tuffo.** Tra 0,4 e 0,8 di `p` i guanti passano **accanto** alla testa, a 0,20-0,22 m dall'asse, e solo dopo si riuniscono oltre la cima. Con `arco` a 0,07 e il guanto già aperto coprivano il viso di 1,2 cm, contro 1 ammesso. La sporgenza resta sotto quella da piegato, 0,082 m. `arco` parte e arriva a zero, quindi non aggiunge scatti.
- **Guanti tesi.** Le due mani restano distinte, con circa 0,08 m tra l'una e l'altra: niente blocco unico con la linea in mezzo. Lo stesso vale al centro, dove chiudono il varco sopra la testa.
- Ordine di disegno: gambe, collo, braccia, pantaloncini, busto, testa, guanti. In ogni gamba: pelle, calzettone, scarpa, pantaloncino.
- Lo spazio vuoto, anche tra i piedi, è sempre più piccolo del pallone.

Misure che ne risultano:

| | In piedi | Piegato | Tuffo laterale | Al centro |
|---|---|---|---|---|
| L | 2,10 | 1,86 | 2,60 | 2,60 |
| H | 2,10 | 1,86 | 2,15 | 2,15 |
| Larghezza massima | 0,54 alle maniche | 0,54; 0,52 ai piedi | 0,54 | circa 0,74 ai gomiti |
| Anche | 1,03 | 0,77 | 1,05 | 1,05 |
| Varco tra le scarpe | 0,05 | 0,18 | 0,05 | 0,20 |
| Centro dei guanti | ai fianchi, a 1,03 | davanti al busto, a 1,15 | a 2,50, oltre la testa | a 2,40, sopra la testa |

Vicino a terra la simulazione accorcia la capsula del tuffo: L e H si accorciano con lei e i guanti restano in punta.

**Preparazione e tuffo a tempo** (D26, architettura §5). Vale per rigori e punizioni.

1. **In piedi** per 1-4 fotogrammi dopo il calcio: non sembra anticipare il tiro.
2. **Si piega** in 0,15 s. La testa scende di 0,24 m, le ginocchia si piegano (le gambe si accorciano, il busto no) e i piedi si aprono di 0,06 m per parte: è il "piccolo passo". Le mani salgono di 0,12 m mentre il corpo scende: sono pronte. Tutto è simmetrico e dipende solo da `q`: nessun lato è favorito.
3. **Aspetta piegato, fermo**, anche per più di 1 s nelle punizioni lente. È la posizione di guardia di un portiere vero; intanto si muovono pallone e barriera. Un'oscillazione continua attirerebbe l'occhio e potrebbe sembrare una finta.
4. **Si tuffa.** Mentre `posa` sale, `q` scende: gambe che si distendono, piedi che si riuniscono e braccia che salgono sono un solo movimento, senza scatti. Le braccia finiscono in 0,1 s. Vale anche per chi resta al centro: si rialza e alza le braccia, senza ripassare dalla posa in piedi con le mani ai fianchi.

- **Leggibilità.** Il corpo si abbassa di circa 9 px nel rigore a 360 px di larghezza e di 5 px nel caso peggiore delle punizioni (320 × 568, 25 m, 12 m di lato). In quest'ultimo il varco tra i piedi è di circa 4 px, 2 al netto dei bordi: gambe aperte e corpo più basso si leggono insieme.
- **Tiri forti.** La piega può essere parziale o durare meno di un fotogramma. Il tuffo parte da lì; la preparazione non si allunga nel disegno.
- La velocità massima del corpo è 6 m/s, cioè circa 4 px per fotogramma a 60 Hz.
- Fino allo stacco, nessun ritardo o ammorbidimento solo grafico: la figura si staccherebbe dalla capsula e mostrerebbe contatti falsi.

Sono valori calcolati, da confermare sul telefono. Se nelle punizioni lente il portiere sembrasse bloccato, il rimedio previsto, in una card a parte, è un movimento delle sole mani lungo il corpo: 0,10 m in su e ritorno ogni 0,6 s, in funzione del solo tempo, assente con il movimento ridotto e fermo dopo l'esito.

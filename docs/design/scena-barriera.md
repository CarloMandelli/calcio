# Design, §4, figura dei giocatori

### Figura dei giocatori
Ogni giocatore è disegnato nel piano della barriera, a partire dai suoi piedi in `Istantanea.barriera`, rivolto verso chi calcia. La direzione di lato è quella dal primo all'ultimo giocatore. Corporatura, divisa e bordi sono in "Aspetto delle figure". Misure in metri per chi è alto 1,80; per gli altri le quote dello scheletro si moltiplicano per `altezza / 1,80`, le larghezze e la testa no:

| Punto dello scheletro | Altezza | Di lato |
|---|---|---|
| Piedi | 0 | ±0,125 |
| Ginocchia | 0,48 | ±0,115 |
| Anche | 0,88 | ±0,095 |
| Spalle, attacco del braccio | 1,45 | ±0,198 |
| Gomiti | 1,13 | ±0,225 |
| Mani, unite davanti al bacino | 0,88 | ±0,035 |
| Testa, cima | l'altezza del giocatore | sull'asse |

**I quattro giocatori**, per posto da sinistra (S17.5). Nelle barriere da tre ci sono i primi tre. Sono sempre gli stessi:

| Posto | Altezza | Pelle: luce, ombra | Capelli: luce, ombra | `taglio` |
|---|---|---|---|---|
| 1 | 1,80 | Chiara `#F0C3A0`, `#D0A380` | Bruni `#2A1D16`, `#1A110C` | 0,32 |
| 2 | 1,76 | Molto chiara `#FFD9B8`, `#E3B08A` | Biondo scuro `#A87A3C`, `#86602C` | 0,38, più lunghi |
| 3 | 1,79 | Scura `#8A5A3C`, `#6E452C` | Neri `#14100E`, `#0A0807` | 0,26, molto corti |
| 4 | 1,75 | Olivastra `#D9A47C`, `#B9855F` | Castano ramato `#6B3F24`, `#4E2C18` | 0,34 |

- Ogni coppia differisce almeno per colore dei capelli e carnagione: si riconoscono anche dove l'altezza cambia di 1 px. Le altezze alternate evitano una fila tutta uguale.
- Ordine di disegno: gambe, pantaloncini, busto, collo, braccia, testa, mani. Avambracci e mani, di pelle, formano una V sulla maglia scura: non serve altro contorno.
- Il bordo chiaro gira attorno a tutta la figura, anche tra le gambe, e separa i giocatori vicini, che si toccano.
- **Tra due teste** si vede lo sfondo, largo circa 0,27 m: è voluto (D62).
- **Salto.** La figura sale e scende tutta insieme, senza piegarsi: sono i piedi della simulazione a muoverla. A 360 px di larghezza il salto vale circa 16-26 px e il pallone, a quella distanza, 11: il varco sotto i piedi si vede. L'ombra ferma a terra rende evidente il distacco.
- Ogni giocatore si ordina in profondità da solo rispetto al pallone, che può passargli davanti, sopra, sotto o dietro. Un pallone basso oltre la barriera può restare coperto: è corretto.
- **Portiere dietro la barriera.** Quando si tuffa da quel lato può restare in buona parte coperto. Si accetta: le profondità sono giuste, prima del tiro è scoperto per intero e l'esito lo dice il riquadro. Una barriera trasparente o una visuale più alta toglierebbero l'ostacolo che il giocatore deve valutare.
- **Pallone che cade davanti ai giocatori.** Se si ferma in aria contro la barriera dal lato di chi calcia, scende davanti ai corpi fino ai loro piedi. Si accetta: è davvero più vicino a chi guarda, e scostarlo mostrerebbe un movimento che la simulazione non ha fatto.
- **Un giocatore che finisce sul pallone** lo sposta fino a 7,3 cm in un passo. Lo spostamento è quasi tutto in profondità, perché la spinta è perpendicolare alla barriera: di lato sono circa 1,5 cm, meno di 1 px. Non serve alcun ammorbidimento, che staccherebbe il disegno dalla simulazione.

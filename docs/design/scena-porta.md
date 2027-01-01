# Design, §4, porta

### Porta
Copre S14 e S12, con gli stessi valori per rigori e punizioni e in ogni formato. Formule, tecnica e ordine degli strati sono in architettura §2, "Porta (#62)". La luce viene da sinistra, dall'alto e da davanti.

| Valore | Scelta | Nel prototipo |
|---|---|---|
| Pali e traversa: luce, passaggio, ombra | `#FFFFFF`, `#B9C6D3`, `#7F8FA1` | uguale |
| Quote dello spessore, da sinistra o dall'alto | Luce da 0 a 0,68; passaggio da 0,68 a 0,80; ombra da 0,80 a 1 | **ombra da 0,84** |
| Con esito "Palo": luce, passaggio, ombra | `#FFC53D`, `#D99A1E`, `#A87212`, stesse quote | uguale, quote a parte |
| Ombra dei pali, colore e opacità | `#0A2815`, 0,50 | **opacità 0,40** |
| Ombra dei pali, punta rispetto alla base | 1,4 m a destra e 1,4 m dietro la porta | **0,9 m e 1,3 m** |
| Ombra dei pali, spessore | Quello del palo; sullo schermo almeno 1,5 px | **senza minimo** |
| Rete, colore, opacità e linea | `#AFC1D4`, 0,60, 1 px | uguale |
| Rete a riposo: `caloDietro`, `caloTetto` | 0,30 e 0,07 m | uguale |
| Rete a riposo: `pancia`, `avanti`, `fianchi` | 0,12, 0,15 e 0,10 m | uguale |
| Rigonfiamento: `massimo`, `velocità` | 0,65 m, 3 m/s | uguale |
| Rigonfiamento: `larghezza`, `richiamo` | 0,8 m, 0,62 | uguale |
| Rigonfiamento: `durata`, `fissaggio` | 0,8 s, 0,25 m | uguale |

I quattro valori diversi dal prototipo sono stati misurati nello sviluppo della #62 e confermati: vedi "Se cambia un valore".

- **Pali.** La fascia chiara resta larga quanto nel prototipo, perché solo il bianco arriva a 3:1 sul prato (S14.4). Quella in ombra si allarga a spese del passaggio: da 0,8 a 1 px nel rigore a 390 × 844, da 0,5 a 0,6 px dove il palo è spesso 3 px. Non si scurisce: con un grigio più scuro il bordo destro si confonderebbe con il prato e il palo sembrerebbe più sottile.
- **Con "Palo"** pali e traversa diventano dorati per intero ma restano tondi. La luce è il colore del segnale di prima. La loro ombra a terra non cambia. Il segnale è il cambio di colore di tutta la porta, quindi si riconosce anche dove il palo è largo 3 px: non si schiarisce l'oro e non si allarga la fascia in luce. Come si misura è in sezione 9, "Porta".
- **Ombre dei pali.** Nel prototipo sono spesse meno di 1 px. Dalla zona di sinistra, poi, la loro direzione quasi coincide con quella dello sguardo e il palo le nasconde. A 45° si vedono da tutte e tre le zone. Valori calcolati:

  | Ombra sullo schermo | Larghezza | Altezza |
  |---|---|---|
  | Rigore, 390 × 844 | 53 px | 6 px |
  | Punizione da 25 m e 12 m a sinistra, 320 × 568 | 15 px; nel prototipo 6, in parte dietro il palo | 3 px |
  | Punizione da 18 m e 12 m a sinistra, 320 × 568: caso peggiore | 10 px; nel prototipo circa 1, tutta dietro il palo | 4 px |
  | Punizione da 25 m e 12 m a destra, 320 × 568 | 42 px | 1 px verso l'alto, mentre la linea di porta, vista di lato, scende di circa 2 px: restano separate |

- **Minimo di 1,5 px.** Si misura in perpendicolare alla striscia, sullo schermo, e si divide in parti uguali ai due lati dell'asse. L'asse parte dalla base del palo. L'eventuale eccesso verso chi calcia resta coperto dalla linea di porta, che si disegna dopo. È lo stesso criterio delle linee del campo.
- **Le ombre non sembrano linee del campo:** sono scure, corte, inclinate di 45° sul terreno e finiscono prima del fondo della rete. La traversa non ha ombra, perché sarebbe una riga parallela alla linea di porta.
- **Rete a riposo.** Pende al centro del tetto e rientra nel fondo e nei fianchi; è tesa solo su pali, traversa, terra e spigoli alti dietro. Si riconosce come morbida senza agitare lo sfondo del portiere, quindi non si accentua. È ferma e non ha sostegni disegnati (D39).
- **Rete sul gol.** Le maglie si stringono verso il punto toccato e la rete si allunga verso l'esterno, poi torna a riposo in 0,8 s al massimo, senza oscillare. La spinta cresce con la velocità del pallone: un tiro forte si distingue da uno lento. Dopo una deviazione può vedersi poco, perché il pallone arriva quasi fermo (D43).
- **Non si aggiungono** riflessi, sfumature, nodi delle maglie, ombra della rete o scosse dei pali.

**Se cambia un valore** di pali o ombre si rimisura nei quattro formati, in un rigore e in una punizione da ciascuna zona, in Chromium e WebKit:

| Cambia | Si rimisura |
|---|---|
| Colori o quote delle fasce | S14.1, S14.3, S14.4, anche con "Palo" |
| Opacità, direzione, lunghezza e minimo dell'ombra | S14.2, S12.3, S12.4 e S13.1-S13.3, che leggono il terreno con le ombre |

Non si torna alla direzione dell'ombra del prototipo: dalla zona di sinistra il palo la nasconderebbe. Se cambia un valore della rete si rimisurano S14.5 e S14.9-S14.12.

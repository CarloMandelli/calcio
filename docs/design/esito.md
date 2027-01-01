# Design, §7, esito

## 7. Esito [P, tranne "Barriera"]

Riquadro nella scena, sul prato davanti alla porta: 16 px dai lati, 12 px sopra il pannello, alto 104. Non copre porta, portiere o barriera. Fondo `#0E1B2A`, raggio 16, spazio interno 12.

A sinistra un quadrato 56 × 56, raggio 12, con icona `#0E1B2A`; a destra titolo 28 grassetto bianco e frase 16 `#C5D3E0`, al massimo su due righe.

| Esito | Titolo | Frase | Icona | Fondo icona | Segnale nella scena |
|---|---|---|---|---|---|
| Gol | "Gol!" | "Il pallone è in rete." | Pallone dentro la porta | `#5BE38A` | La rete si gonfia dove il pallone la tocca e torna a riposo in 0,8 s al massimo; se il pallone non ci arriva, resta ferma. Il pubblico alza le braccia e saltella fino al nuovo tiro o alla fine serie |
| Parata, respinta | "Parata" | "Il portiere ha deviato il pallone." | Guanto aperto | `#FFC53D` | Bordo bianco da 3 px sul portiere |
| Parata, presa | "Parata" | "Il portiere ha bloccato il pallone." | Guanto aperto, la stessa | `#FFC53D` | Lo stesso bordo, e il pallone resta tra le mani del portiere |
| Palo | "Palo" | "Il pallone ha colpito il palo o la traversa." | Angolo della porta con lampo | `#FFFFFF` | Pali e traversa dorati: luce `#FFC53D`, passaggio `#D99A1E`, ombra `#A87212`. La rete resta ferma |
| Barriera | "Barriera" | "La barriera ha deviato il pallone." | Tre sagome affiancate | `#FF9F5A` | Bordo `#FFC53D` da 3 px dietro a tutti i giocatori, all'esterno di quello chiaro. Segue la sagoma di ciascuno: si vede anche tra le teste e tra le gambe, ed è voluto |
| Fuori | "Fuori" | Secondo `uscita`, tabella sotto | Secondo `uscita`, tabella sotto | `#AFC1D4` | Nessuno |

### Frasi di "Fuori" (S7.8)
Il lato è quello visto da chi calcia e arriva dal dato `uscita` della simulazione: il disegno non lo ricalcola.

| `uscita` | Frase | Icona |
|---|---|---|
| `sinistra` | "A sinistra della porta." | Freccia verso l'alto a sinistra della porta: quella attuale |
| `destra` | "A destra della porta." | La stessa, specchiata in orizzontale |
| `sopra` | "Sopra la traversa." | Porta in basso, freccia verso l'alto sopra la traversa |
| `non-arrivato` | "Non è arrivato alla porta." | Porta in alto, pallone fermo più in basso, staccato |

- Si leggono di seguito al titolo: "Fuori. A sinistra della porta." Sono brevi perché a 320 px la frase ha solo 196 px di larghezza: anche con un carattere largo e testo al 130% occupano al massimo due righe e restano nel riquadro.
- L'icona segue la frase: una freccia a sinistra accanto a "A destra" la contraddirebbe.

- Il pubblico reagisce solo al gol, e mai prima del riquadro: così l'esultanza è un segnale chiaro e non anticipa l'esito. È un rinforzo: il gol si capisce anche senza, da pallone, titolo, frase e icona.
- Il riquadro compare insieme a `data-esito`, con una dissolvenza di 150 ms.
- **Istante dopo una presa.** Il riquadro compare 0,35 s dopo il tocco che la decide: le mani si chiudono sul pallone in 0,25-0,30 s, quindi la scritta conferma ciò che si è appena visto. Se la simulazione finisce prima, compare in quel momento. Con ogni altro esito, respinta compresa, resta alla fine della simulazione. Punteggio, bordo bianco e attesa di S7.6 partono insieme al riquadro.
- **Bordo sul portiere.** Sta dietro alla figura, 3 px oltre il suo bordo, e ne segue la sagoma in ogni posa, testa, braccia e gambe piegate comprese. Non circonda il pallone tenuto, che è davanti e ha il suo bordo scuro.
- La frase della presa sta al massimo su due righe a 320 px di larghezza, come le altre.
- Pallone, giocatori della barriera e portiere completano il movimento come in "Fine del tiro" (sezione 4).
- Il riquadro resta per tutta l'attesa di S7.6 e sparisce quando si prepara il tiro successivo. Dopo il quinto tiro, allo stesso momento compare la fine serie.
- `#FF9F5A` è il fondo definitivo di "Barriera", in `stile.css` con gli altri: senza, l'icona scura resterebbe sul riquadro scuro e non si vede.
- `data-esito` contiene il valore del tipo `Esito` ("Gol"); il punto esclamativo è solo nel titolo.

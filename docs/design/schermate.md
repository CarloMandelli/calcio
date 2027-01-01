# Design, §2, §3 e §8, schermate

## 2. Schermate

| Schermata | Quando | Contenuto |
|---|---|---|
| Scelta | fase `scelta` | Titolo, domanda, due pulsanti, numero di versione |
| Tiro **[P]** | fasi `mira`, `carica`, `volo` | Barra, scena, pannello comandi |
| Esito **[P]** | fase `esito` | Schermata di tiro con riquadro dell'esito |
| Fine serie | fase `fine` | Risultato, "Rigioca", "Cambia modalità" |
| Ruota il telefono **[P]** | orientamento orizzontale | Velo sopra la schermata corrente |
| Apri dal telefono **[P]** | dispositivo non ammesso, all'avvio | Invito, nessun comando di gioco |

### Passaggi nella serie
| Da | A | Come |
|---|---|---|
| Esito dei tiri 1-4 | Nuovo tiro | Da solo, dopo l'attesa di S7.6 (2 s), con la dissolvenza della scena di 200 ms |
| Esito del tiro 5 | Fine serie | Da solo, dopo la stessa attesa, senza dissolvenza |
| Fine serie | Tiro 1 | "Rigioca", subito e senza dissolvenza; gol a zero |
| Fine serie | Scelta | "Cambia modalità", subito e senza dissolvenza |
| Scelta | Tiro 1 | Un tocco su una modalità, subito e senza dissolvenza |

- Durante l'attesa "Tira" resta visibile ma disattivato (sezione 6). Un tocco non abbrevia l'attesa e nessun conto alla rovescia la mostra.
- Con la pagina nascosta o sotto "Ruota il telefono" l'attesa si comporta come stabilito da S7.6 (D25).
- **Nessun residuo.** Nel nuovo tiro il segno è al centro, la potenza è vuota, il riquadro dell'esito, la scia e i segnali nella scena sono spariti, pallone e avversari sono fermi in partenza. Restano solo numero del tiro e gol.
- **Nessun tocco passa da una schermata all'altra.** I comandi di schermate diverse occupano gli stessi punti: un dito già appoggiato, o il secondo tocco di un doppio tocco (entro 300 ms), non agisce sulla schermata appena comparsa. Vale tra tiro e fine serie, tra fine serie e scelta ("Cambia modalità" sta sopra "Rigori") e tra scelta e tiro. Un tocco isolato vale da subito.
- **Tocchi a raffica.** Dopo un tocco ignorato si ignorano anche i successivi, finché ciascuno comincia entro 300 ms dalla fine del precedente. Il primo tocco dopo una pausa di almeno 300 ms vale. Senza questa regola un triplo tocco su "Cambia modalità" avvia una serie di rigori, da cui si esce solo finendola o ricaricando la pagina.

## 3. Struttura della schermata di tiro [P]

Tre fasce in colonna, larghe quanto lo schermo e alte in tutto `100dvh`. Nessuna fascia scorre.

| Fascia | Altezza |
|---|---|
| Barra | 48 + area sicura superiore |
| Scena (canvas) | tutto lo spazio restante |
| Pannello comandi | secondo la tabella sotto + area sicura inferiore |

Aree sicure: `viewport-fit=cover` nel meta viewport e `env(safe-area-inset-*)` come spazio aggiuntivo. Il margine laterale è `max(16px, area sicura)`. Gli sfondi arrivano ai bordi, testi e comandi no.

### Taglie del pannello

| Taglia | Condizione (viewport) | Pallone Ø | Pannello | Pulsante "Tira", altezza |
|---|---|---|---|---|
| Compatta | altezza < 600 | 144 | 200 | 112 |
| Normale | tutti gli altri casi | 168 | 224 | 136 |
| Ampia | altezza ≥ 740 e larghezza ≥ 360 | 200 | 256 | 168 |

La taglia compatta serve ai telefoni piccoli con le barre del browser visibili.

### Pannello
Spazio interno: 12 sopra, 16 sotto, 16 ai lati. Due colonne separate da 16:

- **sinistra**, larga quanto il pallone: riga di testo alta 20, spazio 8, pallone da colpire;
- **destra**, larga quanto resta: riga di testo alta 20, spazio 8, barra della potenza alta 24, spazio 8, pulsante "Tira" a tutta larghezza.

### Misure di riferimento (aree sicure a zero)

| | 360 × 640 | 390 × 844 |
|---|---|---|
| Taglia | normale | ampia |
| Barra | y 0-48 | y 0-48 |
| Scena | y 48-416 (360 × 368) | y 48-588 (390 × 540) |
| Pannello | y 416-640 | y 588-844 |
| Pallone da colpire | x 16-184, y 456-624 | x 16-216, y 628-828 |
| Barra della potenza | x 200-344, y 456-480 | x 232-374, y 628-652 |
| Pulsante "Tira" | x 200-344, y 488-624 | x 232-374, y 660-828 |

### Barra in alto
Testo 18, grassetto, bianco su `#0E1B2A`. A sinistra "Tiro 2 di 5", a destra "Gol 1". I gol si aggiornano insieme alla comparsa dell'esito. Le due scritte restano visibili in tutte le fasi della serie, esito compreso.

## 8. Altre schermate

### Scelta della modalità
Fondo `#0E1B2A`, tutto in colonna:
- in alto, a 32 px: titolo "Punizioni e rigori", definitivo (D22), 32, grassetto, bianco;
- al centro, nello spazio che resta: disegno di porta e pallone, decorativo, nascosto alle tecnologie assistive, alto al massimo 200. È l'unico elemento che si riduce se manca spazio;
- in basso: domanda "Cosa vuoi calciare?" (20, `#FFFFFF`), spazio 16, due pulsanti a tutta larghezza alti 112 separati da 16, margine inferiore 24 + area sicura.

| Pulsante | Titolo (24, grassetto) | Descrizione (16) |
|---|---|---|
| Primo | "Punizioni" | "Da 18 a 25 metri, con barriera e portiere" |
| Secondo | "Rigori" | "Dal dischetto, contro il portiere" |

Hanno lo stesso peso visivo: fondo `#1B2E42`, bordo `#FFC53D` da 2 px, raggio 16, testi bianco e `#C5D3E0`. Alla pressione il fondo diventa `#2A435C`. Titolo e descrizione sono allineati a sinistra, con spazio interno 16; la descrizione può andare su due righe. A 360 × 640 i pulsanti stanno a y 376-488 e 504-616, a 320 × 568 a y 304-416 e 432-544. Tutta la schermata si vede senza scorrere.

- **Spazio vuoto a 390 × 844.** Si accetta: i pulsanti restano in basso, vicino al pollice, e lo spazio in più va attorno al disegno. Con le barre del browser visibili l'altezza utile è minore e il vuoto si riduce. Ingrandire il disegno servirebbe a poco, perché lo limita la larghezza.
- **Testo ingrandito.** I testi stanno nei pulsanti fino al 130%, come nel riquadro dell'esito, anche a 320 × 568. Al 200% escono dal bordo: si accetta, perché i due pulsanti restano visibili e toccabili. Farli crescere spingerebbe "Rigori" fuori dallo schermo o richiederebbe lo scorrimento, che la schermata esclude. È un limite noto.

**Numero di versione** (S11, D34). Una riga sotto "Rigori", nel margine inferiore già previsto: nessun altro elemento si sposta o cambia misura.

| Aspetto | Valore |
|---|---|
| Testo | "Versione 1.0.0": la parola "Versione", uno spazio e il numero dichiarato nel codice, senza "v" né altro |
| Posizione | Centrata in orizzontale; striscia alta 24 tra il bordo inferiore di "Rigori" e l'area sicura inferiore. Ad aree sicure zero: y 616-640 a 360 × 640, 820-844 a 390 × 844, 544-568 a 320 × 568 |
| Carattere | 14, peso normale, interlinea fissa 24, margini zero, sempre su una riga. È la misura più piccola già usata nel gioco |
| Colore | `#7F95AB` sul fondo della schermata `#0E1B2A`: contrasto 5,6:1. Più tenue delle descrizioni, che hanno 11,4:1 |

- **Fuori dal flusso.** La riga è posizionata in assoluto dentro `#scelta`, a `bottom: env(safe-area-inset-bottom)`. Messa in colonna con gli altri elementi, spingerebbe in alto i pulsanti.
- **Area sicura.** La riga sale insieme ai pulsanti e resta sempre sopra l'indicatore di sistema.
- **Tocco.** È testo, non un comando: toccarla non fa nulla e non sposta il focus. Non si sovrappone ai pulsanti, la cui area sensibile resta intera. La distanza di 12 px della sezione 9 riguarda due comandi, quindi qui non si applica.
- **Ascoltatore di clic vuoto.** `#versione` ha un ascoltatore di clic che non fa nulla e che non va tolto: senza, WebKit e Chromium assegnano il tocco al pulsante vicino e si apre "Rigori". Non si aggiungono ruolo, `tabindex` o aspetto da pulsante.
- **Numeri lunghi.** "Versione 10.20.300" è largo circa 135 px (stima), contro i 288 disponibili a 320 px di larghezza.
- **Testo ingrandito.** L'interlinea non cresce con il testo: fino al 200% le lettere, senza discendenti, restano nella striscia e non toccano "Rigori". Al 200%, a 320 px e con un carattere di sistema largo, un numero lungo può entrare nei margini laterali: si accetta.
- **Lettori di schermo.** È un paragrafo normale, ultimo elemento della schermata: si legge dopo "Rigori", scorrendo. Non riceve il focus, non è una regione annunciata e non fa parte della descrizione di titolo o pulsanti. Rischio non verificato: per via dell'ascoltatore di clic, un lettore di schermo potrebbe annunciarla come toccabile. Si accetta, perché attivarla non ha effetto; resta da provare con VoiceOver e TalkBack.
- **Solo qui.** Nelle altre schermate non si vede e non viene letta; nell'invito per desktop e tablet non esiste.

### Fine serie
Fondo `#0E1B2A`, tutta la schermata, barra compresa:
- al centro dello spazio sopra i pulsanti: "Serie finita" (24, titolo della pagina), "3 su 5" (72, grassetto), modalità giocata "Rigori" o "Punizioni" (18, `#C5D3E0`);
- in basso, a tutta larghezza, alti 56, separati da 12, margine inferiore 24 + area sicura: "Rigioca" (fondo `#FFC53D`, testo `#0E1B2A`) e, sotto, "Cambia modalità" (fondo `#1B2E42`, bordo `#7F95AB` da 1 px, testo bianco), entrambi 20 grassetto, raggio 16.

"Rigioca" sta sopra perché è la scelta più frequente e ha il colore di "Tira". Con l'arrivo di "Cambia modalità" sale di 68 px: a 360 × 640 i due pulsanti stanno a y 492-548 e 560-616, a 320 × 568 a y 420-476 e 488-544. Rispondono a un tocco normale, non a una pressione prolungata.

### Ruota il telefono [P]
Velo opaco `#0E1B2A` su tutto lo schermo; sotto, nessun comando risponde. Al centro, leggibile anche con 320 px di altezza:
- icona di un telefono con freccia curva, 64 px;
- "Ruota il telefono" (28, grassetto, bianco);
- "Si gioca in verticale. La partita resta com'è." (18, `#C5D3E0`).

Tornando in verticale il velo sparisce senza conferme. Se la rotazione avviene durante la carica, al ritorno il pulsante è "Inattivo".

### Apri dal telefono [P]
Fondo `#0E1B2A`, colonna centrata larga al massimo 560, margini 24. Nessun canvas né pulsante.
- "Apri il gioco dal telefono" (32, grassetto, bianco);
- "Questo gioco funziona solo su smartphone. Scrivi questo indirizzo nel browser del telefono:" (18, `#C5D3E0`);
- indirizzo in un riquadro `#1B2E42`, raggio 12, spazio interno 16, testo 24 bianco a spaziatura fissa, selezionabile, che va a capo invece di uscire dal riquadro.

L'indirizzo è quello della pagina aperta, completo di `https://` e senza parametri: `location.origin + location.pathname`. Se non sta su una riga va a capo dopo una barra; una parola si spezza solo quando da sola è più larga del riquadro, come in una finestra larga 320 px.

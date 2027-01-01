# Design, §9, accessibilità

## 9. Accessibilità

### Tocco
- Ogni pulsante misura almeno 44 × 44; il più piccolo previsto è alto 56. Tra due aree sensibili ci sono almeno 12 px.
- Nella schermata di gioco `touch-action: none` e `user-select: none` ovunque, `-webkit-touch-callout: none` e `-webkit-tap-highlight-color: transparent` sui comandi, `overscroll-behavior: none` sulla pagina.
- Su "Apri dal telefono" zoom e selezione restano attivi.

### Contrasti
Minimo 4,5:1 per i testi e 3:1 per segni e bordi che servono a capire. Valori calcolati:

| Coppia | Contrasto |
|---|---|
| Bianco su `#0E1B2A` | 17,4 |
| `#C5D3E0` su `#0E1B2A` / su `#1B2E42` | 11,4 / 9,1 |
| `#0E1B2A` su `#FFC53D` | 11,0 |
| Icone di esito `#0E1B2A` sul fondo meno contrastato (`#FF9F5A`) | 8,6 |
| `#7F95AB` su `#0E1B2A` / su `#1B2E42` | 5,6 / 4,5 |
| Segno `#D6002A` sul pallone / sui pannelli grigi | 5,0 / 3,5 |
| Bordo del pallone tenuto `#14202E` sulla maglia in luce (anche misurato sui pixel) / in ombra | 10,4 / 7,3 |
| Pantaloncini del portiere `#22354C` sulla maglia in luce | 7,9 |
| Bordo `#14202E` di pallone e guanti sui guanti `#7DD3F5` / sul pallone | 9,8 / 15,2 |
| Guanti `#7DD3F5` sulla striscia chiara senza fili | 3,0 |

Sul prato con i fili il contrasto cambia da punto a punto. Conta il riquadro di 8 × 8 px peggiore (S12.3), misurato sul prototipo nelle 32 scene:

| Elemento | Sulla striscia chiara senza fili, calcolato | Riquadro peggiore, misurato | Minimo |
|---|---|---|---|
| Linee e dischetto `#FFFFFF` | 5,1 | 4,28 | 3 |
| Pallone e bordo della barriera `#F4F6F8` | 4,7 | 3,95 | 3 |
| Maglia e calzettoni del portiere `#FFC53D`, a meno di 3 m dalla porta | 3,2 | 3,19 | 3 |

L'ombra del pallone ha un contrasto con il prato attorno pari in media al 106% di quello della 1.0.1, e al 102% nel punto peggiore (S12.4). Il margine della maglia è piccolo: il verde delle strisce non si può schiarire.

**Porta.** Almeno metà dello spessore di pali e traversa ha 3:1 con ciò che c'è dietro (S14.4). Sul prato ci arriva solo la fascia in luce, larga il 68%: il passaggio ha 2,7 e l'ombra 1,4. Si misura in due modi, secondo il colore:

| Pali | Metodo | Misurato, caso peggiore | Minimo |
|---|---|---|---|
| Bianchi | Quota dei pixel dello spessore che arrivano a 3:1 | 60% | 50% |
| Dorati, con "Palo" | Contrasto della fascia in luce, sui suoi pixel pieni | 3,21 | 3 |
| Dorati, con "Palo" | Larghezza della fascia in luce, come quota dello spessore; un pixel coperto in parte conta per la parte coperta | 65% | 50% |

Con "Palo" non si contano i singoli pixel. L'oro supera 3:1 di poco, quindi un pixel di bordo, coperto solo in parte, non ci arriva mai. Dove il palo è largo circa 3 px il conto scende al 45%, nelle punizioni laterali tra 320 e 390 px di larghezza: dice come cadono i pixel, non quanto si vede la fascia, che resta larga uguale. Il bianco ha margine e il problema non si pone. L'oro ha un margine piccolo, quindi `#FFC53D` non si scurisce. Il segnale non è affidato al solo colore, perché ci sono anche titolo, frase e icona. Le ombre dei pali hanno con il prato un contrasto di circa 1,8 (calcolato): sono un dettaglio, non un'informazione, e passano sotto le linee, che restano bianche. La rete è volutamente tenue: l'esito lo dicono anche il pallone e il riquadro.

**Pubblico.** Contrasto con il colore medio del riquadro di 8 × 8 px peggiore, in mira e nell'esultanza, misurato sul prototipo, quindi **senza parapetto**, in 16 scene, Chromium e WebKit:

| Elemento | Misurato, caso peggiore | Minimo |
|---|---|---|
| Pallone in aria e bordo della barriera `#F4F6F8` | 5,84 | 4,5 il pallone, 3 il bordo |
| Maglia del portiere `#FFC53D` | 4,04 | 3 |
| Guanti `#7DD3F5` | almeno 3 in tutte le scene; il valore calcolato dalla maglia è 3,8 | 3 |
| Linee della rete, con la loro opacità | 2,17; 2,16 su 4 minuti di mira | 2 |
| Pallone contro il punto più chiaro del pubblico, visi e mani compresi | 4,45 | 3 |

Mentre il pubblico ondeggia, la luminosità media di un riquadro di 40 × 40 px varia al massimo dell'8,9%, su un limite del 10%. Nell'esultanza la luminanza cambia al massimo di 0,012, contro una soglia dei lampeggi di 0,1. I margini stretti sono la rete e la variazione. Sul parapetto i contrasti calcolati sono 11,1 per il pallone, 7,6 per la maglia e 3,4 per la rete.

**Portiere e barriera (#59).** I valori in grassetto sono **misurati** sul codice dallo sviluppatore, caso peggiore. Gli altri sono calcolati, con luminanza 0,171 per il prato vicino alla porta e 0,118 per il pubblico:

| Elemento | Prato | Pubblico | Minimo |
|---|---|---|---|
| Maglia del portiere in luce `#FFC53D` | **3,19** | **4,19** | 3, su almeno metà della maglia |
| Maglia del portiere in ombra `#E0A21F` | 2,1 | 2,8 | nessuno (S17.10) |
| Guanti in luce `#7DD3F5` | 2,8 | **3,94** | 3 contro il pubblico |
| Guanti in ombra `#66C4EA` | 2,4 | **3,35** | 3 contro il pubblico |
| Filo della testa del portiere e bordo della barriera `#F4F6F8` | **3,95** | **6,10**; 11,2 sul parapetto | 3 |
| Viso del portiere `#FFD9B8` | 3,6 | 4,7 | nessuno: basta il filo |
| Capelli del portiere `#4A2E1C` | 2,6 | 2,0 | nessuno: basta il filo |
| Bordo scuro `#14202E` | 3,5; 2,8 sulla striscia scura | 2,6; 1,4 sul parapetto | nessuno |

| Dentro le figure, calcolato salvo il grassetto | Contrasto | Minimo |
|---|---|---|
| Maglia del portiere, luce / ombra | **1,42** | 1,2 (S17.3) |
| Maglia della barriera, luce / ombra | 1,32 | nessuno |
| Bordo chiaro / maglia della barriera in luce | 11,6 | nessuno |
| Capelli / viso: portiere; giocatori 1, 2, 3, 4 | 9,3; 10,1, 2,9, 3,3, 4,0 | nessuno |
| Linea interna `#8A6410` / maglia del portiere in luce | 3,4 | nessuno |
| Scarpe / calzettoni della barriera | 4,4 | nessuno |

I punti stretti sono la maglia in luce sul prato e i guanti in ombra contro il pubblico: quei colori non si scuriscono. Il giocatore biondo ha i capelli meno staccati dal viso, ma cambia anche la tinta e il bordo chiaro gira attorno a tutta la testa.

**Pallone tenuto.** Tra il bianco del pallone e l'azzurro dei guanti il contrasto è solo 1,5, e tra guanti e maglia 1,1: li separano il bordo scuro del pallone da 1,5 px, la linea scura attorno ai guanti e la tinta. Per questo il bordo del pallone non si toglie né si assottiglia. S16.14 si misura sul bordo contro la maglia.

**Ombra del portiere.** Ha con la striscia chiara un contrasto di circa 1,6 (calcolato): è un aiuto, non un'informazione necessaria. Passa sotto la linea di porta, che resta bianca. L'ombra del pallone invece serve, perché ne mostra l'altezza: dentro quella del portiere si ripassa con opacità 0,60 e ha un contrasto di 1,61 sulla striscia scura e 1,72 sulla chiara (calcolati, da misurare), sopra i minimi di S12.4.

Il viso del portiere ha quasi la stessa luminosità della maglia: li separa la linea interna `#8A6410`. I pantaloncini del portiere e la divisa della barriera, scuri, sul prato non arrivano a 3: li rendono leggibili le parti gialle vicine e il bordo chiaro, che quindi non si possono togliere.

### Movimento ridotto
Con `prefers-reduced-motion: reduce` si tolgono scia, rigonfiamento della rete e tutte le dissolvenze: i cambi sono immediati. Sul gol la rete resta a riposo e il pallone si ferma contro di essa, poi cade; pali, ombre e forma della rete sono identici. Restano pallone, fine del tiro compresa, portiere con preparazione e tuffo, barriera con il suo salto e barra della potenza, perché sono il gioco. La preparazione non si toglie: senza, il portiere resterebbe in piedi immobile e poi scatterebbe all'improvviso, e chi gioca perderebbe un'informazione che gli altri hanno. Dopo il tuffo il portiere cade negli stessi tempi, senza rimbalzo né scivolata, e resta a terra fermo fino al nuovo tiro: posa 3, con il pallone al petto dopo una presa (D50). Chi è rimasto al centro torna in piedi, porta il pallone al petto o lo raccoglie da terra come senza movimento ridotto, perché altrimenti cambierebbe posa di colpo. Guanti, ombra, frasi e istante della scritta sono gli stessi. L'erba è ferma per tutti, quindi resta identica. Il pubblico è lo stesso ma sempre fermo, anche al gol (D47): stesse persone, stessi posti, braccia abbassate. È decorativo e non si perde alcuna informazione. Nessun elemento lampeggia, nemmeno senza movimento ridotto.

### Etichette
Identificativi e nomi accessibili, utili anche ai test:

| Elemento | `id` | Ruolo e nome |
|---|---|---|
| Pallone da colpire | `pallone` | `img`, "Pallone da colpire" seguito dalla riga dell'effetto |
| Segno (elemento centrato sul punto) | `segno` | nascosto alle tecnologie assistive |
| Riga dell'effetto | `effetto` | testo |
| Barra della potenza | `potenza` | `meter`, "Potenza", valore 0-100 |
| Pulsante | `tira` | `button`, nome fisso "Tira" |
| Riquadro dell'esito | `esito` | `status`, sempre presente nel DOM, riempito alla comparsa |
| Canvas | `scena` | `img`, "Porta con portiere" o "Porta con portiere e barriera" |
| Scelte | `punizioni`, `rigori` | `button`, nome uguale al titolo; la descrizione è collegata con `aria-describedby` |
| Numero di versione | `versione` | testo |
| Fine serie | `rigioca`, `cambia-modalita` | `button`, nome uguale al testo |

- Il pubblico è decorativo: il nome del canvas non lo cita e l'esultanza non produce annunci. L'esito lo dice già il riquadro.
- Pagina con `lang="it"` e titolo "Punizioni e rigori". Ogni schermata ha un solo `h1`; in quella di tiro è nascosto alla vista: "Rigori" o "Punizioni".
- Limite noto: scegliere il punto e dosare la potenza richiede vista e tocco. Il gioco con lettore di schermo non è garantito e la spec non lo chiede.

### Focus
Regola: il focus si sposta solo quando cambia la schermata, e va al suo titolo. Tiro ed esito sono la stessa schermata, quindi per tutta la serie il gioco non lo sposta: ogni spostamento farebbe leggere il nuovo elemento e troncherebbe l'annuncio dell'esito.

| Momento | Dove va il focus | Cosa si sente |
|---|---|---|
| Caricamento della pagina | Non si sposta | La pagina dall'inizio |
| Partenza del tiro, `volo` | Resta dov'è, di solito su "Tira" | Niente |
| Comparsa dell'esito | Resta dov'è | Il riquadro `status`: titolo e frase, una volta sola |
| Nuovo tiro, dal 2 al 5 | Resta dov'è | Niente di nuovo: il riquadro si svuota senza annunci |
| Fine serie | Titolo "Serie finita" | "Serie finita", poi "3 su 5" |
| "Rigioca" | Titolo nascosto della schermata di tiro | "Rigori" o "Punizioni" |
| "Cambia modalità" | Titolo della scelta | "Punizioni e rigori" |
| Scelta di una modalità | Titolo nascosto della schermata di tiro | "Rigori" o "Punizioni" |
| "Ruota il telefono" compare / sparisce | Titolo del velo / titolo della schermata sotto | Il titolo |

- **"Tira" non perde il focus.** In `volo` ed `esito` usa `aria-disabled="true"` invece di `disabled`: un pulsante con `disabled` può perdere il focus, e il lettore ripartirebbe dall'inizio della pagina. Aspetto, tocchi ignorati e nome non cambiano; in `mira` e `carica` l'attributo non c'è.
- **Un tocco fuori dai pulsanti non toglie il focus.** Vale per pallone da colpire, scena, sfondo, pulsanti che stanno ignorando il tocco e velo di rotazione. In Chromium il focus si perde all'evento `mousedown` che segue il tocco: nel gioco e nel velo lo si annulla quando il bersaglio non è un pulsante. Un pulsante che risponde può invece prendere il focus. La regola non riguarda "Apri dal telefono", dove l'indirizzo deve restare selezionabile.
- Il titolo "Serie finita" ha `aria-describedby="risultato"`, così il punteggio si sente insieme al titolo.
- **Compromesso sul quinto tiro.** La fine serie arriva dopo l'attesa di S7.6 e nasconde "Tira", quindi il focus deve spostarsi subito. Una frase lunga può essere troncata, ma il nome dell'esito viene letto per primo e il risultato lo comprende. Non si aggiungono attese o timer.
- Numero del tiro e gol si leggono nella barra ma non sono annunciati da soli: si accavallerebbero all'esito.
- Con il velo aperto nessun altro passaggio sposta il focus. Quando si chiude, va al titolo della schermata visibile in quel momento.
- Focus visibile: contorno bianco da 3 px a 3 px di distanza sui pulsanti, solo quando si usa la tastiera, anche su "Tira" disattivato. I titoli ricevono il focus dal codice (`tabindex="-1"`) e non mostrano contorno.
- Con la tastiera si raggiungono tutti i pulsanti e si attivano le scelte, "Rigioca" e "Cambia modalità"; "Tira" richiede il tocco, come da limite noto.

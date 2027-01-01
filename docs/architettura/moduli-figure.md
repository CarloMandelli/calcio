# Architettura, §2, aspetto di portiere e barriera

### Portiere e barriera: aspetto (#59) [E34]
Copre S17.1-S17.12, S17.24, S17.25 e S12, con D62. Cambia solo il disegno delle figure: `fisica`, `avversari`, `simulazione`, `gioco` e `movimento-portiere.ts` non sono toccati; `main.ts` crea soltanto le immagini dei giocatori, come gli altri strati. Le figure in mira sono ferme; il movimento sul posto è della #69.

**Tre passaggi separati**, uguali per portiere e giocatori:
1. **postura → scheletro**: dove stanno piedi, ginocchia, anche, spalle, gomiti, mani e testa, in metri lungo il corpo;
2. **scheletro → pezzi**: contorni pieni attorno alle ossa, con un materiale ciascuno e la parte in ombra;
3. **pezzi → canvas**: bordi sotto, poi i riempimenti.

Il primo passaggio è diverso per portiere e giocatori, il secondo è comune: le pose di S16 hanno per costruzione la stessa corporatura. Nel terzo il portiere si disegna sulla scena, i giocatori su immagini proprie.

Scartati: immagini disegnate a mano (una per posa, con scatti tra l'una e l'altra); ritocchi alle forme precedenti, che non avevano anche, ginocchia e collo; sfumature sui corpi (`createLinearGradient` conta i fotogrammi nei test e costa di più).

**Moduli.**

| File | Che cosa fa |
|---|---|
| `rendering/figura-umana.ts` | `vesti`: dallo scheletro ai pezzi, con la parte in ombra. Funzioni pure |
| `rendering/aspetto-figure.ts` | Dati: direzione della luce, corporature, tinte, i quattro giocatori |
| `rendering/disegno-figure.ts` | `disegnaPortiere`, immagini pronte dei giocatori (`creaGiocatori`), spessori e colori di bordi e segnali (`BORDI`, `SEGNALI`) |
| `rendering/figura-portiere.ts` | `scheletroPortiere` e `figuraPortiere`, che dà i pezzi nel piano della porta, tagliati a quota 0. Al movimento servono `misuraFigura`, `maniLungoIlCorpo` e `GAMBE_RACCOLTE` |
| `rendering/figura-barriera.ts` | `scheletroGiocatore` e `figuraBarriera`, i pezzi di ogni giocatore nel piano della barriera |
| `rendering/scena.ts` | Ordine e ombre a terra; chiama `disegno-figure`. `Strati` contiene anche `giocatori` |

```ts
// figura-umana.ts; s dai piedi alla testa lungo il corpo, lato verso destra, in m
type PuntoCorpo = { s: number; lato: number }
type Coppia<T> = readonly [T, T]                                     // sinistra, destra di chi guarda
type Scheletro = {
  piedi, ginocchia, anche, spalle, gomiti, mani: Coppia<PuntoCorpo>
  testa: PuntoCorpo; collo: PuntoCorpo
  bracciaDavanti: boolean
}
type Materiale = 'pelle' | 'capelli' | 'maglia' | 'pantaloncini' | 'calzettoni' | 'scarpe' | 'guanti'
type PezzoIn<P> = { parte: string; materiale: Materiale; contorno: P[]; ombra: P[] | null }
vesti(k: Scheletro, c: Corporatura, luce: PuntoCorpo): PezzoIn<PuntoCorpo>[]          // nell'ordine di disegno
// aspetto-figure.ts; Tinta = [luce, ombra]
type Giocatore = { altezza: number; corpo: Corporatura; tinte: Omit<Tinte, 'guanti'> }
const GIOCATORI: readonly [Giocatore, Giocatore, Giocatore, Giocatore]                // per posto, da sinistra
// disegno-figure.ts
type Giocatori = { copia(ctx, p: Proiezione, piedi: readonly Vec3[], posto: number, chiave: string, segnale?: boolean): void }
creaGiocatori(creaCanvas: () => HTMLCanvasElement): Giocatori
```
- `vesti` non conosce tempo, tiro, seed o modalità.
- **Giocatori sempre gli stessi (S17.5).** Il posto è l'indice in `Istantanea.barriera`; nelle barriere da tre si usano i primi tre. Nessuna estrazione, nemmeno separata.
- I nomi in `parte` sono unici e uguali in ogni posa; `bracciaDavanti` cambia solo l'ordine. I test cercano i pezzi per nome.

**Forme.** Arti come segmenti con estremità arrotondate e due raggi diversi, busto come poligono con spalle e vita, testa ovale con i capelli ritagliati dallo stesso contorno: 19 pezzi per il portiere, 21 per un giocatore, che ha anche le maniche corte. Pantaloncini e calzettoni finiscono con un taglio netto: tondi coprirebbero ginocchio e scarpa. Misure e colori sono in design §4.
- **Ombra di S17.3.** Ogni pezzo ha una fascia più scura dal lato opposto alla luce, parallela al suo asse. È larga fino al 37,5% del pezzo, in proporzione a quanto l'asse è di traverso alla luce: quando il corpo ruota nel tuffo si stringe fino a zero e ricompare dall'altra parte, **senza scatti**. Una fascia a larghezza fissa cambierebbe lato di colpo.
- **Bordi.** Un solo tracciato con i contorni di tutti i pezzi, tratteggiato sotto la figura: ne resta la parte esterna. Nel portiere sono due: scuro attorno al corpo e chiaro attorno alla testa, perché capelli e bordo scuri si perderebbero contro il pubblico (S17.10). I segnali di "Parata" e "Barriera" sono gli stessi tracciati, più larghi e dietro.
- **Linee interne.** Dividono pezzi vicini dello stesso colore. Nel portiere una linea separa il viso solo dove la testa copre altri pezzi; altrove c'è il filo chiaro.
- **Guanti.** Seguono l'asse del corpo, non l'avambraccio: quando le mani passano accanto alle spalle l'avambraccio si accorcia quasi a zero e si gira di colpo. Salendo girano al largo del viso (`ARCO`) e si aprono lungo tutto il tuffo: così non lo coprono di oltre 1 cm.

**Rapporto con le sagome.** Le capsule non cambiano, e con loro contatti, presa, pallone tenuto e S16.9, che si misura tra pallone e **capsula** disegnata. **[V]** Sviluppatore, 200.000 tiri per modalità contro la 1.0.14: nessuna differenza in stacco, presa o respinta, tempi, corpo, pallone tenuto ed esito.
- La figura si adatta alla sagoma, non il contrario. Il portiere in piedi è alto 2,10 m perché la sagoma lo è: più basso, il pallone rimbalzerebbe sopra la testa.
- Le mani lungo il corpo, a 0,49 dell'altezza e 0,62 da piegato, stanno in `figura-portiere.ts` e le legge anche il movimento: cambiarle vuol dire rilanciare i test di S16, `test:prese` e `test:tocco`.
- Le regole della presa **non** si ricavano dalla figura: vedi "Presa o respinta".
- A braccia tese i guanti arrivano oltre il polso, fino in punta alla capsula: senza, la punta resterebbe scoperta.
- Al centro, dove la capsula è più larga, spalle, busto e piedi si allargano un po', i gomiti si aprono e le mani si avvicinano.

**S17.6 e S17.7, misure sul codice.** Quota di sagoma coperta, su una griglia di 5 mm. In nessuna posa c'è un varco per un pallone intero, né dentro una figura né tra due giocatori vicini.

| Posa | 1.0.12 | Minimo di S17.7 | Ora | Sporgenza |
|---|---|---|---|---|
| In piedi | 96,9% | 91,9 | 92,1 | 0,069 m |
| Piegato | 90,7 | 85,7 | 86,2 | **0,082**, la massima |
| Tuffo a metà posa | 96,7 | 91,7 | 93,0 | 0,075 |
| Tuffo, tre inclinazioni | 95,5-96,2 | 90,5-91,2 | 91,8-91,9 | 0,069 |
| Al centro a metà movimento | 99,0 | 80 (D62) | 87,4 | 0,048 |
| Al centro a braccia alzate | 95,7 | 65 (D62) | 74,6 | 0,018 |
| Giocatori 1, 2, 3, 4 | 85,6 | 80,6 | 83,4; 81,5; 82,9; 81,1 | 0,060 |

- **I margini sono stretti:** 0,2 punti in piedi, 0,5 da piegato e per il giocatore 4. S17.7 decide la corporatura: braccia, vita, pantaloncini e gambe non si assottigliano senza rimisurare con `s17-figure.test.ts`, che dura pochi secondi.
- **Casi accettati dall'utente (D62).** Al centro la sagoma è larga 0,60 m e alta 2,50, più di un uomo a braccia alzate: qualche pallone è respinto appena fuori dal corpo. Tra due teste vicine, sopra le spalle, restano circa 0,27 m e il pallone, largo 0,22, è respinto lo stesso.
- Nel tuffo le spalle, 0,50 m, sono più larghe della sagoma, 0,40: un pallone che passa accanto può sovrapporsi al bordo della figura, al massimo di 0,07 m e in meno del 3% di questi passaggi (`s5-tocco-visibile`, rigori). I limiti di S17.7 (D64) si contano invece su tutti i tiri, portiere e barriera insieme: vedi §8.

**Giocatori come immagini pronte.** Ridisegnarli sulla scena a ogni fotogramma non regge: nel prototipo le punizioni scendevano a 86-89% di intervalli fluidi. In tiro ogni giocatore è rigido, quindi:
- ha un'immagine per posto, preparata una volta e copiata a pixel interi. La chiave è quella del terreno più le posizioni `x` e `z` di tutta la barriera;
- nel salto la copia si sposta solo in verticale: la differenza dalla prospettiva vera è al massimo mezzo pixel del canvas;
- il bordo `#FFC53D` di "Barriera" è un'altra immagine per giocatore, preparata alla comparsa dell'esito e copiata dietro a tutti;
- l'immagine si compone sul proprio canvas: riempimenti, poi linee interne con `source-atop`, infine il bordo chiaro con `destination-over`. Questi passaggi **non funzionano direttamente sulla scena**, che dietro ha già prato e pubblico.

Il portiere cambia posa di continuo e si ridisegna sulla scena.

**Costo.** Metodo di S12.7, mediana di 5 giri, percentuale di intervalli fluidi; tra parentesi i soli 2 s dopo l'esito. Misure dello sviluppatore su un Mac con processore rallentato 4 volte, **non su iPhone**.

| | 1.0.1 | 1.0.14 | Ora |
|---|---|---|---|
| Rigori, gol | 100 (100) | 98,1 (92,8) | 97,5 (90,8) |
| Rigori, presa | 100 (100) | 100 (100) | 99,6 (100) |
| Rigori, respinta | 99,8 (99,2) | 99,4 (98,3) | 98,7 (97,4) |
| Punizioni, gol | 98,1 (98,3) | 97,4 (91,8) | 97,4 (92,8) |
| Punizioni, presa | 98,2 (99,2) | 99,0 (100) | 99,2 (100) |
| Punizioni, respinta | 93,9 (83,5) | 95,2 (86,7) | 96,8 (91,8) |
| Punizioni, barriera | 96,3 (85,7) | 97,4 (89,9) | 98,7 (95,6) |
| Processore in mira, rigori; punizioni | - | 8,8; 6,4% | 9,6; 6,7% |

- Tutte sopra il 95% di S12.7; processore entro il 25% di S15.19.
- JavaScript: 28,7 kB gzip.

**Contrasti** contro il riquadro peggiore di sfondo, misurati nelle 16 scene in Chromium e WebKit:

| Elemento | Prato | Pubblico | Richiesto |
|---|---|---|---|
| Maglia in luce `#FFC53D` | 3,19 | 4,19 | 3. **Non si scurisce** |
| Guanti in luce; in ombra | - | 3,94; 3,35 | 3 contro il pubblico |
| Filo della testa e bordo della barriera `#F4F6F8` | 3,95 | 6,10 | 3 |

- Maglia, luce contro ombra: 1,42; S17.3 chiede 1,2.
- Teste e bordo della barriera staccano in tutti i punti controllati.

Colori riservati, perché i test li riconoscono: `#FFC53D` solo per maglia e calzettoni del portiere e per il segnale di "Barriera", `#0B2A16` per le ombre a terra, `#F4F6F8` nei riempimenti per il pallone.

**Per la #69, da progettare prima dello sviluppo.**
- Lo scostamento si applica allo **scheletro**, prima di `vesti`: piedi fermi, il resto segue. Corporatura, ombre, bordi e ordine non cambiano.
- **Giocatori.** `disegno-figure` oggi prepara solo la posa ferma. In mira si rifà l'immagine di ciascuno, nel suo canvas e mai direttamente sulla scena, 12 volte al secondo come il pubblico: scostamento o tacca entrano nella chiave. Conviene un canvas di misura fissa con il margine del movimento, per non riallocarlo ogni volta. Tornati alla posa ferma si riusa l'immagine pronta.
- Prima, una correzione piccola: `copia` chiama `figuraBarriera`, che veste **tutta** la barriera, per prenderne un solo giocatore. Con quattro giocatori sono 16 figure invece di 4: ora succede una volta per scenario e non pesa, a 12 volte al secondo sì.
- Dopo la partenza lo scostamento si annulla in 0,15 s (S17.19), e il salto può cominciare subito: in quei fotogrammi l'immagine si rifà e si sposta insieme. È il punto da provare per primo con `test:fluidita`.
- Nel prototipo, con i giocatori ridisegnati a ogni aggiornamento, il processore in mira era al 7,9% nelle punizioni, su un limite di 25. Non comprende una zona da ridisegnare più grande, che si ricava dai contorni.
- **Sporgenza (S17.6):** il limite di 0,10 m comprende il movimento. Restano 0,03 m in piedi, 0,018 da piegato e 0,04 per i giocatori: meno degli 0,06 che S17.14 concede alle mani, che quindi verso l'esterno non possono usarli tutti.
- **Copertura (S17.7):** la sagoma è ferma e la figura si sposta, con margini di 0,2-0,5 punti. Per vedersi (S17.15) la testa deve spostarsi di circa ±0,022 m nel formato più piccolo (calcolato). Si misurano **subito sul prototipo** copertura e varchi agli estremi del movimento, con `sagome.ts`: se si scende sotto i minimi serve una decisione del product-owner, non una soglia ritoccata nel test.

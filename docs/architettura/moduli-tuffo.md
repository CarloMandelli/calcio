# Architettura, §2, tuffo, presa e rialzata

### Tuffo, presa e rialzata (#66) [E33]
Copre S16, con le decisioni D49-D56 e D61 e i valori di design §4, "Caduta, presa e rialzata". Cambia solo il disegno, più l'istante in cui compare l'esito dopo una presa: `fisica` e `avversari` non sono cambiati, `simulazione/tiro.ts` aggiunge soltanto letture.

**Il tiro si conosce in anticipo.** Al rilascio di "Tira", `svolgi` simula per intero una **seconda copia** del tiro, con lo stesso scenario e lo stesso comando, e ne conserva percorso e tocchi. Da lì `creaMovimentoPortiere` ricava una volta sola stacco, presa o respinta e movimento. Il tiro mostrato resta quello di `creaVolo`. Costo nel prototipo: 0,13 ms in media, 2,6 al massimo su Mac M1 Max.
- Nessun indizio per chi gioca: fino allo stacco si disegna la simulazione, poi si vede solo ciò che il portiere ha già fatto. Riquadro, bordo bianco e `data-esito` compaiono insieme.
- Nessuna estrazione casuale: a parità di tiro il movimento è lo stesso.

**Moduli.**

| File | Che cosa fa |
|---|---|
| `simulazione/tiro.ts` | Registra i tocchi mentre avvengono; espone `contatti()`, `pallone()` e `piano`. `Volo` ha `tempo()`, l'istante mostrato |
| `simulazione/svolgimento.ts` | `svolgi` |
| `rendering/movimento-portiere.ts` | Classificazione e moto del corpo, delle mani e del pallone tenuto. Funzioni pure, senza canvas |
| `rendering/figura-portiere.ts` | Dalla postura alle parti: gambe piegate, busto chinato, un gomito per braccio, mani libere, braccia davanti al busto |
| `rendering/fine-tiro.ts` | Situazione D: un pallone in aria cade anche vicino alla porta e dalla traversa. `spinta` dopo un gol |
| `rendering/scena.ts` | Pallone tenuto, ombra del portiere, colore dei guanti |
| `rendering/esito.ts`, `interfaccia.ts` | Frase della presa |
| `main.ts` | Crea il movimento al rilascio, lo legge con `tempoMostrato()`, conclude prima il tiro dopo una presa, ferma tutto sotto il velo, dissolve la scia |

```ts
// movimento-portiere.ts; ogni tempo è in secondi dalla partenza del tiro
type PortiereMostrato = Portiere & {
  raccolta: number                   // gambe piegate di chi si rialza, 0-1
  chinato: number                    // busto piegato in avanti di chi raccoglie da terra, 0-1; mai insieme a raccolta
  mani: readonly [PuntoFigura, PuntoFigura] | null   // null: lungo il corpo, secondo posa
  gomiti: readonly [number, number]  // quanto può sporgere ogni gomito dalla retta spalla-mano, in m; 0 = braccio diritto
  bracciaDavanti: boolean            // braccia sopra al busto: con il pallone, da metà del movimento delle mani
}
type MovimentoPortiere = {
  stacco: number
  presa: { tempo: number; raccoglie: boolean; fermato: boolean } | null
  aTerra: number | null              // null se non cade
  inizioRialzata: number | null
  fine: number                       // da qui è fermo
  esito: number                      // quando compare l'esito
  spinta: number                     // da passare a creaFineTiro
  portiere(t: number): PortiereMostrato
  pallone(t: number): Vec3 | null    // null se segue la simulazione
}
creaMovimentoPortiere(sv: Svolgimento, opzioni: { ridotto: boolean }, palloneDopo: (t: number) => Vec3): MovimentoPortiere | null
```
**Moto e aspetto (#59)** si toccano solo in `PortiereMostrato`: centro, asse, `posa`, `preparazione`, `raccolta`, `chinato`, mani, gomiti e ordine delle braccia. La figura si disegna da questi dati, senza toccare `movimento-portiere.ts`, che da `figura-portiere.ts` prende solo `misuraFigura`, `maniLungoIlCorpo` e `GAMBE_RACCOLTE`: vedi "Portiere e barriera: aspetto (#59)".

**Stacco.** È il tocco; con più tocchi l'ultimo entro 0,20 s dalla fine del tuffo; in una presa quello che la decide; senza tocchi la fine del tuffo, **anche se l'esito arriva prima**: il tuffo iniziato si completa. Solo se l'esito arriva prima dell'inizio del tuffo lo stacco è l'esito, e il portiere si raddrizza.

**Non cadere sul pallone (S16.9).** Se cade senza presa si provano, nell'ordine, questi modi e per ciascuno le attese in aria di 0; 0,05; 0,10; 0,15 e fino a 0,20 s dalla fine del tuffo. Vale il primo in cui il pallone non entra oltre 1,5 cm; se nessuno basta, quello che entra meno. Ogni prova vale con la rialzata spostata di 0,35 m verso i piedi e, se non basta, **sul posto**.

| Modo | Gravità | Corsa di lato | Braccia a terra |
|---|---|---|---|
| 1, normale | 11 m/s² | intera | tese |
| 2 | 11 | 12% | tese |
| 3, 4, 5 | 11 | intera, 50%, 12% | raccolte lungo il corpo, in almeno 0,36 s |
| 6 | 7,2 | 12% | raccolte |

- Con le braccia raccolte più in fretta le mani supererebbero 0,25 m in 1/60 s (S16.2).
- Il modo 6 lascia a un pallone lento, appena oltre la linea, il tempo di allontanarsi.
- La prova comprende sempre anche il movimento ridotto, così lo stacco è lo stesso.
- Dopo un gol, se resta un ingresso oltre 9 cm, il corpo spinge il pallone fino a 0,25 m più dentro la porta: è `spinta`. Vale solo per un pallone che non arriva alla rete.
- Chi è rimasto al centro non cerca alternative: da lì vengono alcuni dei casi rari ammessi da D61.

**Presa o respinta (S16.6, D51).** I limiti stanno in una sola costante, `LIMITI`.
- **Pallone bloccato.** Si guarda il primo tocco: velocità appena prima, distanza orizzontale dal centro del corpo, angolo tra velocità e normale alla capsula, quota lungo il corpo: gambe sotto 0,43 dell'altezza, testa negli ultimi 0,29 m. Chi è al centro prende anche con le gambe: è la **raccolta**.
- **Pallone fermato.** Con "Parata", se dopo l'ultimo tocco utile il pallone tocca solo il portiere e la simulazione finisce con il pallone fermo (sotto 0,3 m/s), a non più di 0,6 m da quel punto, **in pianta** (D56), e di 0,45 m dal piano della porta.
- **0,43 e 0,29 non seguono la figura.** Sono regole di S16.6, non misure del disegno: la #59 ha cambiato busto e testa ma non questi due numeri, o sarebbe cambiata la quota di prese.

**Scritta dopo una presa (S16.12, D54).** L'esito si mostra a `esito = min(presa.tempo + 0,35 s; fine della simulazione)`: 84 passi interi di `DT`.
- In `avanzaScena`, dopo `volo.avanza`: se c'è una presa e `istantanea.tempo` ha raggiunto `esito`, l'istantanea diventa quella finale di `svolgi` con `tempo = esito`, poi si invia `concludi` come sempre. Il tempo mostrato prosegue senza salti.
- Se la simulazione finisce prima vale il percorso normale. Respinta e altri esiti non passano da qui.
- `gioco/stato.ts` non cambia: `esitoVisto` parte da lì, quindi 2 s di S7.6, tiro successivo e fine serie arrivano prima di altrettanto. Presa e respinta si distinguono solo dalla frase.
- Perché: la fine della simulazione arriverebbe oltre 1 s dopo il tocco nel 14-20% delle prese, fino a 4,4 s.

**Moto del corpo.** Formule chiuse nel tempo dallo stacco, indipendenti dal ritmo dei fotogrammi. Posizione, inclinazione e pose partono con il valore e la velocità dell'ultimo passo simulato.

| Fase | Legge |
|---|---|
| Salita residua | Rallentamento costante, al massimo fino a 0,08 m sopra il punto finale del tuffo |
| Caduta | `y = cima − v·t − g·t²/2`, con `g = 11 m/s²`: con 9,81 S16.1 non regge dopo "Barriera". Se così arriverebbe a terra oltre 1,24 s dall'esito, `g = 12,5` e salita residua di 0,02 m al massimo |
| Di lato | Velocità che cala a zero in 0,45 s; a terra scivola al massimo di 0,45 m. Le mani non superano il palo più che allo stacco: se ci arrivano, le braccia si piegano |
| Inclinazione e pose | Cubica con velocità iniziale data e finale zero, che non supera l'arrivo |
| A terra | Disteso, centro a 0,20 m. Un rimbalzo solo, `(0,12 · v)² / 2g`, al massimo 0,06 m |
| Pausa | 0,15 s |
| Rialzata | 0,70 s: raccoglie le gambe, appoggia una mano a terra (non nella presa) piegando solo quel gomito, si raddrizza. Se non finirebbe entro 1,8 s dall'esito si accorciano prima la pausa e poi lei, mai sotto 0,42 s |
| Ginocchia | Sporgono di lato in proporzione a `\|sin θ\|`: con il corpo verticale le gambe sono solo più corte |
| Chi non è in volo | In piedi in 0,4 s. Non cade |
| Raccolta | `chinato` va a 1 in 0,25 s e torna a 0 a 0,75 s. La cima scende a 1,08 m |

**Pallone.**
- **Presa.** Si sposta nel sistema del corpo: lungo l'asse fino al petto (0,62 dell'altezza), girando attorno all'asse e restando a contatto. Se le braccia si accorciano esce verso chi guarda, mai dentro il corpo. Le mani lo raggiungono in 0,3 s; si disegna davanti a loro. L'ombra lo segue.
- **Scia nella presa (D55).** Dal tocco non si allunga e invecchia a velocità doppia.
- **Respinta e altri esiti.** Simulazione fino all'esito, poi `creaFineTiro`. Nella situazione D cade a terra ovunque. Con "Parata" e a meno di 0,45 m dalla porta intanto si scosta in avanti di 0,75 m, per non finire sul portiere.
- **Fermo sulla traversa.** Le rotola sopra verso il campo in 0,3 s, a distanza costante dal suo asse, poi cade davanti scostandosi di altri 0,42 m.

**Confini.** Il corpo resta nel piano `z = 0`: non passa dietro la linea, non tocca la rete e l'ordine di disegno non cambia. Barriera, rete e pubblico non cambiano.

**Ombra del portiere (D53).** Un'ellisse a terra, centrata sotto il corpo disegnato, anche in mira, opacità 0,40.
- **Linea di porta sopra.** È già nel terreno: l'ombra si ritaglia attorno al suo contorno, i cui bordi restano identici.
- **Minimo di 6 px**, misurato in perpendicolare alla linea; se serve si allarga la profondità in metri.
- **Dove copre l'ombra del pallone (S12.4)** quella del pallone si ripassa con opacità **0,60**, solo dentro l'ellisse. Senza, il contrasto è 1,36 contro 1,58 richiesto e schiarire l'ombra del portiere non basta (1,43 con 0,30). I ritagli costano: si fanno solo se i rettangoli delle due ombre si incrociano.

**Movimento ridotto.** Stesso stacco, stessa caduta e stessa presa; niente rimbalzo, scivolata e rialzata.

**Sospensione.** Prima dell'esito il movimento segue il tiro, che prosegue anche sotto il velo. Dall'esito `tempoTiro` avanza solo in verticale, come `esitoVisto`: si fermano e riprendono insieme portiere, pallone, rete e barriera.

**Limiti per chi cambia un valore.** I valori sono in design §4.

| Valore | Oggi | Limite |
|---|---|---|
| Gravità della caduta | 11 m/s²; 12,5 in ritardo; 7,2 per evitare il pallone | S16.3 ammette 7-13 |
| Frenata di lato; scivolata | 0,45 s; 0,45 m | Scivolata al massimo 0,5 m |
| Pausa a terra; rialzata | 0,15 s; 0,70 s, mai sotto 0,42 | Somma al massimo circa 1 s; rialzata almeno 0,4 s |
| Gambe raccolte; ginocchia | 0,40 m; sporgenza per `\|sin θ\|` | Nessuna sporgenza a corpo verticale |
| Pallone al petto; mani | 0,62 dell'altezza; a 0,12 m dal centro, in 0,30 s | Mani più veloci superano 0,25 m in 1/60 s |
| Bordo del pallone tenuto | `#14202E`, 1,5 px | Almeno 3:1 con la maglia: 10,4 con `#FFC53D` |
| Ombra del portiere | 0,40; profonda 0,60 m, almeno 6 px | Più scura di 0,40 l'ombra del pallone non si distinguerebbe |
| Scritta | 0,35 s | Tra 0,30 e 0,40; le mani si chiudono in 0,25-0,30 |

Margini più stretti, misurati sul prototipo: S16.1 dopo "Barriera" 1,198 s su 1,25; piedi e testa 0,187 m su 0,20 nei primi 0,1 s; mani 0,219 su 0,25; in piedi 1,80 s su 1,9.

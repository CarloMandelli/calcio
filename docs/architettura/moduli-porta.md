# Architettura, §2, porta

### Porta (#62) [E31]
Copre S14 e S12. Cambia solo `rendering`: il movimento del pallone dopo l'esito era già solo disegno (design §4, "Fine del tiro"), quindi esito, istante dell'esito e posizioni simulate restano quelli della 1.0.1.

**Moduli.**

| File | Che cosa fa |
|---|---|
| `rendering/porta.ts`, nuovo | Misure della porta (`MisureCampo`, `assiPorta`, `PROFONDITA_RETE`, oggi in `fine-tiro.ts`), pali, traversa e ombre dei pali |
| `rendering/rete.ts`, nuovo | Funzioni pure: forma a riposo, dove sta la rete in un punto, spinta e spostamento. Nessun canvas |
| `rendering/fine-tiro.ts` | La situazione A segue la rete morbida e registra i tocchi. B, C e D non cambiano |
| `rendering/strato.ts` | Copia un rettangolo qualunque da un'immagine pronta |
| `rendering/scena.ts` | Disegna la rete: copia a riposo, linee mentre si gonfia |

```ts
// rete.ts
type Tocco = { tempo: number; punto: Vec3; verso: Vec3; velocita: number; gia: number }
creaRete(misure: MisureCampo): {
  riposo(q: Vec3): Vec3                          // dalla scatola diritta alla rete a riposo
  fondo(x: number, y: number): number            // z del fondo a riposo; tetto(x, z) dà y, fianco(y, z) dà |x|
  spinta(tocco: Tocco, t: number): number        // metri, al centro del tocco
  spostamento(q: Vec3, tocchi: readonly Tocco[], t: number): Vec3   // di un punto a riposo
}
// fine-tiro.ts: `tocchi` è vuoto se la rete non si muove
creaFineTiro(istantanea: Istantanea, misure: MisureCampo, gonfia?: boolean): FineTiro   // … tocchi: readonly Tocco[]
// strato.ts
type Area = { x: number; y: number; larghezza: number; altezza: number }    // pixel interi
strato.copia(ctx, area: Area, chiave: string, disegna): void
```
`main.ts` passa `!movimentoRidotto()` a `creaFineTiro`. Pallone e rete devono decidere insieme: se la rete non si gonfia, il pallone si ferma alla rete a riposo.

**Pali e traversa.** Restano un tratto unico, largo come oggi (spessore vero, minimo 3 px) e centrato sull'asse, quindi i bordi interni non si spostano. Sopra si disegnano due tratti più stretti, passaggio e ombra, sul lato destro dei due pali e sotto la traversa: la luce viene da sinistra, dall'alto e da davanti.
- Niente `createLinearGradient`: i test contano i fotogrammi da quella del cielo. Con 3-5 px di spessore tre fasce bastano.
- Si usano tratti e non riempimenti: con "Palo" un riempimento `#FFC53D` sarebbe scambiato per il portiere da `apriRegistrando`.
- Con "Palo" cambiano tutte e tre le tinte, con la luce `#FFC53D` di oggi.

**Ombre dei pali.** Due strisce larghe quanto il palo, sullo schermo almeno 1,5 px, dalla base in una sola direzione a terra: 1,4 m a destra e 1,4 m **dietro** la porta, opacità 0,50 (design §4). Il minimo si misura in perpendicolare alla striscia, metà per lato dell'asse. Stanno nel terreno, sopra i fili d'erba e **sotto le linee**: la linea di porta resta bianca e S12.3 non ne risente. In avanti finirebbero dove si legge l'ombra del pallone. La traversa non ha ombra: sarebbe una riga parallela alla linea di porta. Il colore non deve essere `#0B2A16`, con cui i test riconoscono l'ombra del pallone.

**Rete a riposo.** Una formula fissa sposta i punti della scatola diritta di oggi, profonda 1,5 m. Con `X = 3,72`, `Y = 2,50`, `P = 1,5`, `p = −z / P`, `h = y / Y`, `c = 1 − (x / X)²`, `b(t) = 4t(1 − t)`:
```
x' = x · (1 − fianchi / X · b(p) · b(h))                    i fianchi rientrano
y' = y − h · (caloDietro · c · p + caloTetto · b(p))        il tetto cala al centro e verso il fondo
z' = z + p · c · (pancia · b(h) + avanti · h)               il fondo pende in avanti
```
- È fissata a pali, traversa e terra, e ai due spigoli alti dietro; tra questi punti pende. Nessun sostegno disegnato (D39).
- La formula è continua sugli spigoli e si inverte a mano: `fondo`, `tetto` e `fianco` non cercano nulla per tentativi.
- **Rientra soltanto.** La vecchia scatola resta l'involucro della rete: le regole della rete esterna (design §4: `|x| = 3,83`, `z ≥ −1,5`, 2,50 m) valgono senza modifiche e nessun pallone da fuori può attraversarla. Tra pallone e fianco resta al massimo il rientro, 0,10 m, circa 4 px.
- Le maglie restano da 0,3 m, con un vertice per maglia.

**Rigonfiamento.** Basta una formula chiusa nel tempo. Una simulazione di tessuto costerebbe di più per fotogramma, dipenderebbe dal passo e non garantirebbe da sola S14.9, S14.11 e S14.12. Per un tocco in `c`, verso l'esterno `n`, a velocità `v`, dopo `τ` secondi:
```
spinta        s(τ) = (gia · (1 + n · τ / D) + v · τ) · (1 − τ / D)ⁿ
durata        D = min(durata; 1,5 − istante del tocco)
massimo       A = massimo · (1 − e^(−v / velocità))
esponente     n = max(2; v · D / (e · A) − 1)
spostamento   s · e^(−|q − c|² / 2·larghezza²) · min(1; −z / fissaggio) · [ n − richiamo · (q − c)piano / larghezza ]
```
- Parte alla velocità del pallone, quindi il pallone non ha scatti; finisce esattamente a zero, con velocità zero, entro 1,5 s dall'esito.
- **Il richiamo serve.** Un rigonfiamento solo verso il fondo, visto da dietro il pallone, quasi non si vede. Le maglie vicine si stringono verso il punto toccato: è ciò che dà i 4 px. Per tenere il massimo al centro, `richiamo` dev'essere minore di 1.
- Il richiamo si annulla sugli spigoli per la parte che farebbe rientrare un altro lato della rete addosso al pallone, e vicino a terra in verticale: il bordo resta a terra ma può scorrere indietro.
- `gia` è quanto il pallone, all'esito, è già oltre la rete a riposo: succede vicino a palo e traversa.
- Più tocchi (fianco e poi fondo, tetto e poi fondo) si sommano. Sono il 6% dei gol.
- Sotto 4 mm di spinta la rete si considera a riposo e si torna alla copia.

**Fine del tiro, situazione A.** Il moto libero è quello di oggi. Cambia dove si ferma:
1. si cerca una volta sola, alla creazione, l'istante in cui il pallone tocca fondo, fianco o tetto **a riposo**: passi di 1/480 s e bisezione. `velocita` è quella con cui si avvicina alla superficie;
2. dopo il tocco la coordinata frenata è `rete a riposo ∓ raggio + spostamento della rete davanti al pallone`: il pallone affonda con la rete, torna con lei e resta appoggiato;
3. come oggi al fondo si ferma anche x, a un fianco z continua, al tetto la velocità verticale si annulla e il pallone ricade. A 1,5 s è a terra dentro la porta;
4. con due lati toccati, fianco, fondo e tetto si risolvono **insieme**: ogni lato frena il pallone dove gli altri lo hanno portato e il calcolo si ripete quattro volte. Davanti al pallone si cerca il punto della rete che, spostato, arriva lì, perché le maglie scorrono. Di lato si usa il 90% del cedimento. Nel prototipo ogni lato era calcolato da solo e nell'angolo il centro usciva fino a 4,4 cm (difetto trovato dal tester). Resta l'uscita rara ammessa da D44.

`posizione` resta una funzione di `t`: stesso risultato a ogni frequenza di fotogrammi. `durata` torna sempre 1,5 s: la scena è ferma prima di 1,9 s.

**Costo per fotogramma.** A riposo la rete è una seconda immagine nascosta, grande quanto il rettangolo della porta, con la stessa chiave del terreno; mentre si gonfia, al massimo 0,8 s, si ridisegnano le linee dai punti a riposo calcolati una volta sola.
- La copia non è facoltativa. Ridisegnando la rete a ogni fotogramma la prova di S12.7 dava 89-92% nei rigori, sotto il 95%.
- Memoria: meno di 1 MB in più. JavaScript: 19,1 kB gzip in tutto.
- Pubblico (#58): vedi "Pubblico". L'immagine della rete è trasparente tra i fili, quindi il pubblico si vede attraverso e non la fa rifare.
- Come oggi, il pallone si disegna sempre davanti alla rete, anche visto attraverso il tetto o il fianco: resta leggibile.

**Valori.** Nel codice sono quelli di design §4, "Porta". Le misure del §8 segnate "prototipo" valgono con le differenze indicate.

| Valore | Nel codice | Limiti tecnici |
|---|---|---|
| Pali: luce, passaggio, ombra | `#FFFFFF`, `#B9C6D3`, `#7F8FA1` | Solo la luce arriva a 3:1 sul prato: passaggio 2,7, ombra 1,4 |
| Dove cominciano le fasce scure | 0,68 e 0,80 dello spessore (prototipo 0,84) | Luce almeno 0,65: con 0,62 la traversa era esattamente al 50% di S14.4. Fascia scura almeno 0,15, o a 3 px sparisce |
| Con "Palo" | `#FFC53D`, `#D99A1E`, `#A87212` | La luce resta `#FFC53D` |
| Ombra dei pali | `#0A2815`, opacità 0,50; 1,4 m a destra e 1,4 m indietro; almeno 1,5 px (prototipo 0,40; 0,9 e 1,3 m; nessun minimo) | Opacità 0,30-0,50: contrasto con il prato 1,4-1,8. Direzione non parallela alle linee; non in avanti |
| `caloDietro`, `caloTetto` | 0,30 e 0,07 m | Sono i 2 px di S14.5, qui almeno 6,8. Oltre circa 0,4 m molti gol alti toccano prima il tetto |
| `pancia`, `avanti`, `fianchi` | 0,12; 0,15; 0,10 m | Mai negativi. `fianchi` è anche lo spazio tra rete e pallone finito all'esterno |
| Rete, colore e opacità | `#AFC1D4`, 0,60, 1 px | Invariati; il colore serve anche ai test |
| `massimo` | 0,65 m | Meno abbassa i px di S14.10 |
| `velocità` | 3 m/s | Con 8 le punizioni scendevano a 2,8 px |
| `larghezza`, `richiamo` | 0,8 m; 0,62 | `richiamo` sotto 0,8; da lui dipendono S14.9 e S14.10 |
| `durata` | 0,8 s | Al massimo 0,8 per la fluidità |
| `fissaggio` | 0,25 m | Di più allontana il massimo dal punto toccato vicino ai pali |

Se cambia un valore della rete si rimisurano S14.5 e S14.9-S14.12; se cambia un colore, S14.1, S14.2 e S14.4.

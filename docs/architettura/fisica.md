# Architettura, §3, §4 e §6, fisica e seed

## 3. Coordinate e unità

Metri, secondi, radianti; gradi solo nelle costanti con suffisso `_GRADI`.

- Origine: centro della porta, a terra. **x** a destra vista da chi calcia, **y** in alto, **z** dalla porta verso il campo.
- La linea di porta è `z = 0`. Il rigore parte da `(0; 0,11; 11)`. Il pallone viaggia verso z decrescente.
- Punto di impatto `(u, v)` in frazioni del raggio: `u > 0` a destra, `v > 0` in alto, `hypot(u, v) ≤ 0,8`. Un punto esterno si riporta al bordo lungo il raggio.

## 4. Modello fisico

### Lancio
Con `q = (potenza − 0,1) / 0,9`:

| Grandezza | Formula |
|---|---|
| Velocità `s` | rigori `12 + 18q`, punizioni `15 + 17q` |
| Elevazione | `v ≥ 0`: `5° · (1 − v/0,8)`; `v < 0`: `5° + 25° · (−v/0,8)` |
| Azimut | direzione del centro porta, meno `segno(u) · D(L)`, con `L = \|u\|/0,8` (positivo = destra) |
| Effetto laterale | `ω = 0,20 · u · s / r` attorno a +y |
| Effetto verticale | `ω = 0,12 · (−v/0,8) · s / r` attorno a `(cos az; 0; sin az)` |

Deviazione `D(L)`, con `B = 16° · (1 − 0,45q)`:
- **Punizioni:** `D = B · L`.
- **Rigori:** `D = B · L + (18,5° − B) · max(0, 2L − 1)`. Fino a metà zona laterale (`|u| ≤ 0,4`) vale la formula delle punizioni; oltre, la deviazione cresce in linea retta fino a 18,5° al bordo, uguali a ogni potenza.

`18,5°` è la costante `DEVIAZIONE_AL_BORDO_GRADI`, definita per modalità: dove manca vale `B`, cioè nessuna aggiunta.

Nei rigori, a metà altezza e a porta vuota **[P27]**, il pallone tocca il palo da `|u|` circa 0,70 (tra 0,697 e 0,707 secondo la potenza; il minimo è al 50%) ed esce di lato da circa 0,75 (tra 0,746 e 0,765), a **ogni** potenza dal 10 al 100% **[P29]**. Con `|u| = 0,8` passa a 4,13-4,34 m dal centro. L'errore si impara dal segno sul pallone; il tiro non ha errore casuale (S4.9).

### Volo
- `g = 9,81`, massa 0,43 kg, raggio 0,11 m, aria 1,2 kg/m³, `K = ½ · ρ · π r² / m`.
- Resistenza: `−K · 0,25 · |v| · v`.
- Effetto (Magnus): modulo `K · Cl · |v|²`, direzione `ω × v`, `Cl = min(0,30; r|ω|/|v|)`. L'effetto resta costante in volo e nel rotolamento: cala solo negli urti, secondo la tabella dei contatti.
- Integrazione al punto medio: accelerazione → velocità a metà passo → posizione → accelerazione a metà passo → velocità.

### Contatti
Pallone come sfera, ostacoli come capsule (segmento con raggio). Gli avversari sono trattati come fermi nell'urto, nella posizione di fine passo, quindi l'energia non aumenta.

| Superficie | Restituzione normale | Componente tangente | Effetto dopo |
|---|---|---|---|
| Terreno | 0,60 | attrito 0,30 | × 0,7 |
| Pali e traversa (raggio 0,06; asse in `z = 0`) | 0,70 | attrito 0,20 | × 0,7 |
| Portiere | 0,30 | × 0,2 | 0 |
| Barriera | 0,30 | × 0,3 | 0 |

- Attrito: la velocità tangente cala di `μ · (1 + e) · |vn|`, senza invertirsi.
- Terreno: il pallone torna ad altezza 0,11 m e rimbalza. Con velocità normale sotto 0,3 m/s rotola e rallenta di 0,6 m/s².
- **Appoggio su pali e traversa.** Se il pallone tocca con velocità normale verso il palo sotto 0,05 m/s (`VELOCITA_APPOGGIO`), o se ne sta già allontanando, non rimbalza e il passo **non** si perde: scivola. Si tiene la posizione di fine passo, spinta lungo la normale solo se è dentro il palo, e si toglie la velocità normale entrante. Se la spinta alza il pallone, si riduce la velocità di quanto serve a non aumentare l'energia. La regola non vale se a fine passo il pallone è a terra. Motivo: vedi §10, "Pallone bloccato sulla traversa".
- **Incrocio tra palo e traversa.** Se scivolando sul primo elemento toccato il pallone finirebbe dentro un altro (tolleranza 10⁻⁹ m), scivola su quello più vicino alla posizione di fine passo. Vale solo se anche contro questo la velocità normale è sotto 0,05 m/s e se la nuova posizione è libera; altrimenti il pallone torna al punto del primo tocco e vale il rimbalzo normale.
- Pali, traversa e portiere: negli altri casi si cerca il primo tocco lungo il tratto percorso nel passo. Il pallone torna in quel punto e lì si calcola il rimbalzo; il resto del passo si perde. A 30 m/s un passo è lungo 12,5 cm: controllare solo la posizione finale farebbe sfuggire i tocchi di striscio.
- Portiere e palo toccati nello stesso passo: vale solo il contatto che avviene prima lungo il percorso.
- Portiere che, muovendosi, finisce sul pallone: lo sposta solo lungo z, dal lato della linea in cui si trova il centro del pallone. Portiere e pali stanno nel piano della porta, quindi così il pallone non entra in un palo o nel terreno e non guadagna quota. Se il pallone si sta già allontanando, velocità ed effetto non cambiano, ma il tocco conta per l'esito; se però nello stesso passo tocca anche un palo, vale il palo.

- **Barriera.** Tra i giocatori vale il primo toccato lungo il percorso, saltando quelli da cui il pallone si sta già allontanando. Se un giocatore, saltando o ricadendo, finisce sul pallone, lo sposta solo in orizzontale, lungo la perpendicolare alla barriera e dal lato in cui si trova il pallone, fuori da **tutti** i giocatori: il pallone non guadagna quota e non finisce nel vicino. Il tocco conta per l'esito.

### Passo ed esito
- `DT = 1/240 s`. Ordine: volo, terreno, portiere, barriera, pali, linea di porta, fine.
- Il ciclo di disegno accumula il tempo reale ed esegue passi interi; un fotogramma vale al massimo 0,1 s. L'interpolazione serve solo al disegno.
- Il tiro finisce quando `z ≤ −0,11`: è gol se `|x| < 3,66` e `y < 2,44`. Gol e punto di arrivo si valutano nel punto interpolato in cui il percorso attraversa `z = −0,11`, non a fine passo.
- Finisce anche, senza gol, se il pallone torna indietro oltre `z = 2`, se è fermo o dopo 5 s simulati.
- Il pallone è fermo se a fine passo la sua velocità è sotto 0,3 m/s e in quel passo è a terra o ha toccato portiere, barriera, palo o traversa. Un pallone che si appoggia sul portiere è quindi trattenuto: `Parata`, subito. In aria e senza contatti la soglia non vale: un pallone quasi fermo può ancora cadere in porta. Il controllo del gol viene prima.
- Se non è gol, l'esito è l'ultimo contatto con portiere, palo o barriera; altrimenti `Fuori`.
- **Lato di uscita (S7.8).** `uscita` si decide insieme all'esito, in `simulazione`, dal punto di arrivo. Vale `null` se l'esito non è `Fuori`. Se il pallone non ha superato `z = −0,11`: `non-arrivato`. Altrimenti `sinistra` con `x ≤ −3,66`, `destra` con `x ≥ 3,66`, `sopra` negli altri casi: il lato vince quindi sull'altezza. `gioco` conserva il dato nello stato e `rendering/esito.ts` sceglie la frase; il testo è del designer. Nessun altro modulo ricalcola il lato.
- I contatti con portiere, pali e traversa si calcolano solo se a fine passo il pallone è a meno di 0,6 m dalla linea, da entrambi i lati (`DISTANZA_CONTATTI_PORTA`). Più lontano non possono esserci: il contatto avviene al massimo a 0,41 m e un passo a 30 m/s è lungo 0,125 m. Sulla griglia i risultati sono identici con e senza limite (`limite-contatti.test.ts`). Il limite **non** vale per la barriera, che sta a 9,15 m dal pallone.
- La barriera ha un limite proprio, `DISTANZA_CONTATTI_BARRIERA = 0,6 m`, misurato a fine passo dal **piano verticale** che contiene i giocatori: un prodotto scalare per passo. Il contatto avviene al massimo a 0,36 m dal piano e un passo a 32 m/s è lungo 0,133 m, quindi oltre 0,5 m non può esserci. Le capsule si costruiscono solo entro il limite. **[P29]** Su 9.240 tiri il risultato è identico con e senza limite; la barriera costa circa 0,05 ms per tiro, un terzo in più di un tiro con il solo portiere.
- `simulaTiro` avanza finché `finito()` non diventa vero e costruisce l'istantanea una volta sola, alla fine: farlo a ogni passo ricalcolerebbe il portiere anche lontano dalla porta.

## 6. Seed

- Generatore `mulberry32` in `comune/casuale.ts`, con rimescolamento del seed, perché i test usano seed consecutivi.
- `?seed=<intero 0-4294967295>` fissa il seed della serie. Se manca o non è valido si usa `crypto.getRandomValues`.
- Seed di ogni tiro = `mescola(seedSerie, indice)`, dove `indice` conta i tiri preparati da quando si è aperta la pagina, serie precedenti comprese: cresce a ogni nuovo tiro, con "Rigioca" e con "Cambia modalità". Così una serie nuova non ripete la precedente. Un tiro annullato non lo fa crescere.
- `creaScenario` estrae **subito** tutti i valori casuali, comprese le scelte del portiere, in ordine fisso e in numero costante. La potenza e il punto non cambiano quindi le estrazioni. Il portiere ne usa sei: lettura, zona casuale, due per l'errore di mira, ritardo, tempismo.
- Ordine delle estrazioni. Rigori: le sei del portiere. Punizioni, sempre 13:

  | Estrazioni | Valori | Card |
  |---|---|---|
  | 1-3 | zona, distanza, `x` della partenza | #12 |
  | 4-6 | palo della zona centrale, ritardo del salto, altezza del salto | #13 |
  | 7 | distanza del portiere dal centro | #14 |
  | 8-12 | le prime cinque del portiere | #14 |
  | 13 | tempismo | tuffo a tempo |

  Partenza e palo si estraggono **sempre**, anche se la partenza è fissa o la zona è laterale, e in quel caso si scartano. Ogni card aggiunge estrazioni solo in coda, quindi ciò che era già estratto non cambia: con il tempismo S6.1 e S5.3 danno gli stessi numeri di prima.
- Unit test: seed passato a `creaScenario`. E2E: `?seed=`.

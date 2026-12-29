import type { Vec3 } from '../comune/tipi'
import { interpola, modulo, prodottoScalare, sommaScalata } from '../comune/vettori'
import {
  ALTEZZA_PORTA,
  BARRIERA,
  DECELERAZIONE_ROTOLAMENTO,
  EFFETTO_DOPO_RIMBALZO,
  GRAVITA,
  LARGHEZZA_PORTA,
  PALO,
  PORTIERE,
  RAGGIO_PALLONE,
  RAGGIO_PALO,
  TERRENO,
  VELOCITA_APPOGGIO,
  VELOCITA_ROTOLAMENTO,
  type Corpo,
  type Superficie,
} from './costanti'
import type { Pallone } from './pallone'

/** Segmento con raggio. */
export type Capsula = { da: Vec3; a: Vec3; raggio: number }

// Le misure della porta sono interne: gli assi stanno un raggio più in fuori.
const ASSE_X = LARGHEZZA_PORTA / 2 + RAGGIO_PALO
const ASSE_Y = ALTEZZA_PORTA + RAGGIO_PALO
const ANGOLO_SINISTRO: Vec3 = { x: -ASSE_X, y: ASSE_Y, z: 0 }
const ANGOLO_DESTRO: Vec3 = { x: ASSE_X, y: ASSE_Y, z: 0 }
const PORTA: Capsula[] = [
  { da: { x: -ASSE_X, y: 0, z: 0 }, a: ANGOLO_SINISTRO, raggio: RAGGIO_PALO },
  { da: { x: ASSE_X, y: 0, z: 0 }, a: ANGOLO_DESTRO, raggio: RAGGIO_PALO },
  { da: ANGOLO_SINISTRO, a: ANGOLO_DESTRO, raggio: RAGGIO_PALO },
]

/** Vettore dal punto più vicino dell'asse della capsula al punto `p`. */
function distaccoDallAsse(p: Vec3, c: Capsula): Vec3 {
  const asse = sommaScalata(c.a, c.da, -1)
  const quota = prodottoScalare(sommaScalata(p, c.da, -1), asse) / prodottoScalare(asse, asse)
  return sommaScalata(p, interpola(c.da, c.a, Math.min(1, Math.max(0, quota))), -1)
}

/** Frazione del tratto `da`-`a` a cui il pallone tocca la capsula, o null se non la tocca. */
function istanteContatto(da: Vec3, a: Vec3, c: Capsula): number | null {
  const soglia = RAGGIO_PALLONE + c.raggio
  const distanza = (t: number) => modulo(distaccoDallAsse(interpola(da, a, t), c))
  if (distanza(0) > soglia + modulo(sommaScalata(a, da, -1))) return null

  // Lungo un tratto rettilineo la distanza ha un solo minimo: prima si trova quello, poi l'ingresso.
  let inizio = 0
  let fine = 1
  for (let i = 0; i < 50; i++) {
    const terzo = (fine - inizio) / 3
    if (distanza(inizio + terzo) < distanza(fine - terzo)) fine -= terzo
    else inizio += terzo
  }
  if (distanza(fine) >= soglia) return null

  let fuori = 0
  let dentro = fine
  for (let i = 0; i < 40; i++) {
    const meta = (fuori + dentro) / 2
    if (distanza(meta) < soglia) dentro = meta
    else fuori = meta
  }
  return fuori
}

/** Presuppone un pallone che si avvicina alla superficie; `normale` ha modulo 1 e va verso il pallone. */
function rimbalza(p: Pallone, normale: Vec3, { restituzione, attrito }: Superficie): void {
  const vn = prodottoScalare(p.velocita, normale)
  const tangente = sommaScalata(p.velocita, normale, -vn)
  const vt = modulo(tangente)
  const resta = vt === 0 ? 0 : Math.max(0, 1 - (attrito * (1 + restituzione) * -vn) / vt)
  p.velocita = sommaScalata({ x: tangente.x * resta, y: tangente.y * resta, z: tangente.z * resta }, normale, -restituzione * vn)
  p.effetto = {
    x: p.effetto.x * EFFETTO_DOPO_RIMBALZO,
    y: p.effetto.y * EFFETTO_DOPO_RIMBALZO,
    z: p.effetto.z * EFFETTO_DOPO_RIMBALZO,
  }
}

/** Urto contro un avversario, considerato fermo; `velocita` è quella al tocco e va verso il corpo. */
function rimbalzaSulCorpo(p: Pallone, velocita: Vec3, normale: Vec3, { restituzione, tangenteResidua }: Corpo): void {
  const vn = prodottoScalare(velocita, normale)
  const tangente = sommaScalata(velocita, normale, -vn)
  p.velocita = sommaScalata(sommaScalata({ x: 0, y: 0, z: 0 }, tangente, tangenteResidua), normale, -restituzione * vn)
  p.effetto = { x: 0, y: 0, z: 0 }
}

/** Rimbalzo o rotolamento sul terreno, dopo un passo di `dt` secondi. */
export function urtaTerreno(p: Pallone, dt: number): void {
  if (p.posizione.y > RAGGIO_PALLONE || p.velocita.y >= 0) return
  p.posizione = { ...p.posizione, y: RAGGIO_PALLONE }
  if (p.velocita.y <= -VELOCITA_ROTOLAMENTO) {
    rimbalza(p, { x: 0, y: 1, z: 0 }, TERRENO)
    return
  }
  const { x, z } = p.velocita
  const s = Math.hypot(x, z)
  const resta = s === 0 ? 0 : Math.max(0, 1 - (DECELERAZIONE_ROTOLAMENTO * dt) / s)
  p.velocita = { x: x * resta, y: 0, z: z * resta }
}

/** Primo tocco di pali o traversa sul tratto `da`-`a`. */
function primoToccoPorta(da: Vec3, a: Vec3): { t: number; capsula: Capsula } | null {
  let primo: { t: number; capsula: Capsula } | null = null
  for (const capsula of PORTA) {
    const t = istanteContatto(da, a, capsula)
    if (t !== null && (primo === null || t < primo.t)) primo = { t, capsula }
  }
  return primo
}

/** Velocità alla frazione `t` del passo che ha portato il pallone da `prima` a `p`. */
function velocitaAlTocco(prima: Readonly<Pallone>, p: Readonly<Pallone>, t: number): Vec3 {
  // Un rimbalzo sul terreno inverte la velocità di colpo: una media tra prima e dopo perderebbe la risalita.
  const rimbalzato = p.posizione.y <= RAGGIO_PALLONE && prima.velocita.y < 0 && p.velocita.y >= 0
  return rimbalzato ? p.velocita : interpola(prima.velocita, p.velocita, t)
}

function versoreDallAsse(posizione: Vec3, c: Capsula): Vec3 {
  const distacco = distaccoDallAsse(posizione, c)
  return sommaScalata({ x: 0, y: 0, z: 0 }, distacco, 1 / modulo(distacco))
}

/**
 * Porta fuori dal portiere un pallone che gli è finito dentro perché il portiere si è mosso.
 * La spinta è solo lungo z: portiere e pali stanno nel piano della porta, quindi così il pallone
 * non finisce in un palo o nel terreno e non guadagna quota, cioè energia.
 */
function separaDalPortiere(posizione: Vec3, c: Capsula): Vec3 {
  const { x, y, z } = distaccoDallAsse(posizione, c)
  const nelPiano = Math.hypot(x, y)
  const soglia = RAGGIO_PALLONE + c.raggio
  if (Math.hypot(nelPiano, z) >= soglia) return posizione
  const distanza = Math.sqrt(soglia ** 2 - nelPiano ** 2)
  return { ...posizione, z: c.da.z + (z < 0 ? -distanza : distanza) }
}

/**
 * Tocco del portiere, considerato fermo nella posizione di fine passo.
 * Se nello stesso passo il pallone tocca prima un palo non fa nulla: tocca a `urtaPorta`.
 */
export function urtaPortiere(prima: Readonly<Pallone>, p: Pallone, capsula: Capsula): boolean {
  const t = istanteContatto(prima.posizione, p.posizione, capsula)
  if (t === null) return false
  const palo = primoToccoPorta(prima.posizione, p.posizione)
  if (palo !== null && palo.t < t) return false

  const alTocco = interpola(prima.posizione, p.posizione, t)
  const posizione = separaDalPortiere(alTocco, capsula)
  const velocita = velocitaAlTocco(prima, p, t)
  const normale = versoreDallAsse(posizione, capsula)
  const vn = prodottoScalare(velocita, normale)
  if (vn >= 0) {
    // Il pallone si allontana già: conta come tocco solo se è il portiere ad averlo raggiunto.
    if (posizione === alTocco || palo !== null) return false
    p.posizione = separaDalPortiere(p.posizione, capsula)
    return true
  }

  p.posizione = posizione
  rimbalzaSulCorpo(p, velocita, normale, PORTIERE)
  return true
}

/**
 * Porta fuori da tutti i giocatori un pallone che è finito dentro uno di loro. La spinta è orizzontale,
 * lungo la perpendicolare alla barriera e dal lato del pallone: non fa guadagnare quota e, poiché i
 * giocatori sono allineati, non porta il pallone in quello vicino.
 */
function separaDallaBarriera(posizione: Vec3, giocatori: readonly Capsula[], normale: Vec3): Vec3 {
  let spinta = 0
  let lato = 1
  for (const c of giocatori) {
    const distacco = distaccoDallAsse(posizione, c)
    const soglia = RAGGIO_PALLONE + c.raggio
    if (modulo(distacco) >= soglia) continue
    const lungoNormale = prodottoScalare(distacco, normale)
    const nelPiano = modulo(sommaScalata(distacco, normale, -lungoNormale))
    lato = lungoNormale < 0 ? -1 : 1
    spinta = Math.max(spinta, Math.sqrt(soglia ** 2 - nelPiano ** 2) - Math.abs(lungoNormale))
  }
  return spinta === 0 ? posizione : sommaScalata(posizione, normale, lato * spinta)
}

/**
 * Tocco della barriera, con i giocatori considerati fermi nella posizione di fine passo.
 * `normale` è la direzione orizzontale perpendicolare alla barriera.
 */
export function urtaBarriera(prima: Readonly<Pallone>, p: Pallone, giocatori: readonly Capsula[], normale: Vec3): boolean {
  const tocchi = giocatori
    .map((capsula) => ({ capsula, t: istanteContatto(prima.posizione, p.posizione, capsula) }))
    .filter((tocco): tocco is { capsula: Capsula; t: number } => tocco.t !== null)
    .sort((a, b) => a.t - b.t)

  for (const { capsula, t } of tocchi) {
    const posizione = separaDallaBarriera(interpola(prima.posizione, p.posizione, t), giocatori, normale)
    const velocita = velocitaAlTocco(prima, p, t)
    const versoIlPallone = versoreDallAsse(posizione, capsula)
    if (prodottoScalare(velocita, versoIlPallone) >= 0) continue
    p.posizione = posizione
    rimbalzaSulCorpo(p, velocita, versoIlPallone, BARRIERA)
    return true
  }

  // Il pallone si allontana già da tutti: conta come tocco solo se è un giocatore ad averlo raggiunto.
  const posizione = separaDallaBarriera(p.posizione, giocatori, normale)
  if (posizione === p.posizione) return false
  p.posizione = posizione
  return true
}

/**
 * Pallone che sfiora il palo o vi è appoggiato: tiene la posizione di fine passo, così non resta immobile.
 * Restituisce false, senza cambiare nulla, se finirebbe dentro un altro palo.
 */
function scivola(p: Pallone, c: Capsula): boolean {
  const normale = versoreDallAsse(p.posizione, c)
  const dentro = Math.max(0, RAGGIO_PALLONE + c.raggio - modulo(distaccoDallAsse(p.posizione, c)))
  const posizione = sommaScalata(p.posizione, normale, dentro)
  const libero = PORTA.every((altra) => modulo(distaccoDallAsse(posizione, altra)) >= RAGGIO_PALLONE + altra.raggio - 1e-9)
  if (!libero) return false

  const tangente = sommaScalata(p.velocita, normale, -Math.min(0, prodottoScalare(p.velocita, normale)))
  // La quota guadagnata con la spinta si paga in velocità.
  const salita = Math.max(0, posizione.y - p.posizione.y)
  const massima = Math.sqrt(Math.max(0, modulo(p.velocita) ** 2 - 2 * GRAVITA * salita))
  const s = modulo(tangente)
  const resta = s > massima ? massima / s : 1
  p.posizione = posizione
  p.velocita = { x: tangente.x * resta, y: tangente.y * resta, z: tangente.z * resta }
  return true
}

/**
 * Pallone che nel passo rotola da un palo alla traversa, o viceversa: a fine passo l'appoggio è l'altro,
 * e la spinta fuori dal primo lo lascerebbe dentro il secondo. Un urto vero contro il secondo resta un rimbalzo.
 */
function scivolaSulPiuVicino(p: Pallone): boolean {
  const distanza = (c: Capsula) => modulo(distaccoDallAsse(p.posizione, c)) - c.raggio
  const vicino = PORTA.reduce((a, b) => (distanza(b) < distanza(a) ? b : a))
  return prodottoScalare(p.velocita, versoreDallAsse(p.posizione, vicino)) > -VELOCITA_APPOGGIO && scivola(p, vicino)
}

/**
 * Rimbalzo o appoggio su pali e traversa nel passo che ha portato il pallone da `prima` a `p`.
 * Riporta il pallone all'istante del tocco invece di spingerlo fuori dal palo: a 30 m/s un passo
 * è lungo 12,5 cm, quindi un tocco di striscio sfuggirebbe e la spinta aggiungerebbe energia.
 */
export function urtaPorta(prima: Readonly<Pallone>, p: Pallone): boolean {
  const primo = primoToccoPorta(prima.posizione, p.posizione)
  if (primo === null) return false

  const posizione = interpola(prima.posizione, p.posizione, primo.t)
  const velocita = velocitaAlTocco(prima, p, primo.t)
  const normale = versoreDallAsse(posizione, primo.capsula)
  if (prodottoScalare(sommaScalata(p.posizione, prima.posizione, -1), normale) >= 0) return false

  // Riportare al punto del tocco un pallone appoggiato farebbe ripetere all'infinito lo stesso passo.
  const appoggiato = prodottoScalare(velocita, normale) > -VELOCITA_APPOGGIO && p.posizione.y > RAGGIO_PALLONE
  if (appoggiato && (scivola(p, primo.capsula) || scivolaSulPiuVicino(p))) return true

  p.posizione = posizione
  p.velocita = velocita
  // L'attrito di un rimbalzo a terra nello stesso passo può aver già fermato il pallone contro il palo.
  if (prodottoScalare(velocita, normale) < 0) rimbalza(p, normale, PALO)
  return true
}

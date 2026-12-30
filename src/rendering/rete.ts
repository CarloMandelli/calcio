import type { Vec3 } from '../comune/tipi'
import { interpola, modulo, sommaScalata } from '../comune/vettori'
import { assiPorta, PROFONDITA_RETE, type MisureCampo } from './porta'

/**
 * Di quanto la rete a riposo rientra rispetto alla scatola diritta, in m (design §4, "Porta"). Mai negativi: la scatola
 * resta il limite esterno, dove si ferma un pallone finito fuori.
 */
const FORMA = { caloDietro: 0.3, caloTetto: 0.07, pancia: 0.12, avanti: 0.15, fianchi: 0.1 }
/** Rigonfiamento: metri, m/s e secondi. `richiamo` è quanto le maglie si stringono verso il punto toccato: da dietro il pallone è ciò che si vede. */
const GONFIO = { massimo: 0.65, velocita: 3, larghezza: 0.8, richiamo: 0.62, durata: 0.8 }
/** Vicino a pali e traversa, e a terra, la rete è legata: lo spostamento cresce in queste distanze, in m. */
const FISSAGGIO_PALI = 0.25
const FISSAGGIO_TERRA = 0.3
/** Con una spinta più piccola, in m, la rete è a riposo. */
const SPINTA_MINIMA = 0.004
const MAGLIA = 0.3
/** Secondi dall'esito in cui il pallone completa il movimento: entro lo stesso istante si ferma anche la rete. */
export const DURATA_MOVIMENTO = 1.5

/** Il pallone che arriva contro un lato della rete dopo un gol. */
export type Tocco = {
  /** Secondi dall'esito. */
  tempo: number
  /** Punto toccato sulla rete a riposo e verso, lungo un solo asse, in cui si gonfia. */
  punto: Vec3
  verso: Vec3
  /** Velocità, in m/s, con cui il pallone si avvicina a quel lato. */
  velocita: number
  /** Di quanti metri il pallone era già oltre la rete a riposo: succede solo vicino a pali e traversa. */
  gia: number
}

export type Rete = {
  /** Dalla scatola diritta alla rete a riposo. */
  riposo(q: Vec3): Vec3
  /** Rete a riposo: z del fondo, y del tetto e |x| dei fianchi. */
  fondo(x: number, y: number): number
  tetto(x: number, z: number): number
  fianco(y: number, z: number): number
  /** Metri di cui la rete cede nel punto toccato, `t` secondi dopo l'esito. */
  spinta(tocco: Tocco, t: number): number
  /** I tocchi che in quell'istante la muovono. */
  attivi(tocchi: readonly Tocco[], t: number): Tocco[]
  /** Spostamento di un punto della rete a riposo. */
  spostamento(q: Vec3, tocchi: readonly Tocco[], t: number): Vec3
  /** Le linee da disegnare, a riposo, con un vertice per maglia. */
  fili: readonly (readonly Vec3[])[]
}

const entro01 = (t: number) => Math.min(1, Math.max(0, t))
/** Zero agli estremi, 1 a metà. */
const campana = (t: number) => 4 * t * (1 - t)

const pronte = new WeakMap<MisureCampo, Rete>()
/** Solo formule, senza stato: alle stesse misure corrisponde la stessa rete. */
export function creaRete(misure: MisureCampo): Rete {
  const pronta = pronte.get(misure)
  if (pronta) return pronta

  const { x: X, y: Y } = assiPorta(misure)
  const P = PROFONDITA_RETE
  const { caloDietro, caloTetto, pancia, avanti, fianchi } = FORMA
  const alCentro = (x: number) => Math.max(0, 1 - (x / X) ** 2)

  const riposo = (q: Vec3): Vec3 => {
    const [p, h, c] = [-q.z / P, q.y / Y, alCentro(q.x)]
    return {
      x: q.x * (1 - (fianchi / X) * campana(p) * campana(h)),
      y: q.y - h * (caloDietro * c * p + caloTetto * campana(p)),
      z: q.z + p * c * (pancia * campana(h) + avanti * h),
    }
  }
  // La stessa forma, letta al contrario: dato un punto, dove sta ciascun lato
  const fondo = (x: number, y: number) => {
    const c = alCentro(x)
    const h = entro01(y / (Y - caloDietro * c))
    return -P + c * (pancia * campana(h) + avanti * h)
  }
  const tetto = (x: number, z: number) => {
    const c = alCentro(x)
    const p = entro01(-z / (P - avanti * c))
    return Y - caloDietro * c * p - caloTetto * campana(p)
  }
  const fianco = (y: number, z: number) => {
    const p = entro01(-z / P)
    const h = entro01(y / (Y - caloTetto * campana(p)))
    return X - fianchi * campana(p) * campana(h)
  }

  /** Parte alla velocità del pallone, che così non ha scatti, e finisce a zero con velocità zero. */
  const spinta = ({ tempo, velocita, gia }: Tocco, t: number) => {
    const durata = Math.min(GONFIO.durata, DURATA_MOVIMENTO - tempo)
    const passata = (t - tempo) / durata
    if (durata <= 0 || passata < 0 || passata >= 1) return 0
    const v = Math.max(velocita, 0.01)
    const massimo = GONFIO.massimo * (1 - Math.exp(-v / GONFIO.velocita))
    const n = Math.max(2, (v * durata) / (Math.E * massimo) - 1)
    return (gia * (1 + n * passata) + v * durata * passata) * (1 - passata) ** n
  }

  const spostamento = (q: Vec3, tocchi: readonly Tocco[], t: number): Vec3 => {
    const d = { x: 0, y: 0, z: 0 }
    // Quanto il punto è vicino allo spigolo di fianchi, tetto e fondo: 1 sullo spigolo
    const [aX, aY, aZ] = [entro01(Math.abs(q.x) / X), entro01(q.y / Y), entro01(-q.z / P)]
    for (const tocco of tocchi) {
      const s = spinta(tocco, t)
      if (s === 0) continue
      const { punto, verso } = tocco
      const r = sommaScalata(q, punto, -1)
      const vicino = Math.exp(-(r.x ** 2 + r.y ** 2 + r.z ** 2) / (2 * GONFIO.larghezza ** 2))
      const fuori = s * vicino * entro01(-q.z / FISSAGGIO_PALI)
      // Le maglie si stringono verso il punto toccato, ma non sugli altri lati né sugli spigoli: lì la rete
      // rientrerebbe addosso al pallone
      const sulLato = verso.z ? aZ ** 4 : verso.y ? aY ** 4 : aX ** 8
      const richiamo = (-GONFIO.richiamo / GONFIO.larghezza) * fuori * sulLato
      d.x += verso.x ? verso.x * fuori : richiamo * r.x * (1 - aX ** 8)
      // Il bordo a terra scorre ma non si alza
      d.y += verso.y ? verso.y * fuori : richiamo * r.y * entro01(q.y / FISSAGGIO_TERRA) * (1 - aY ** 8)
      d.z += verso.z ? verso.z * fuori : richiamo * r.z * (1 - aZ ** 8)
    }
    return d
  }

  const rete: Rete = {
    riposo,
    fondo,
    tetto,
    fianco,
    spinta,
    attivi: (tocchi, t) => tocchi.filter((tocco) => spinta(tocco, t) > SPINTA_MINIMA),
    spostamento,
    fili: filiDiritti(X, Y, P).map((filo) => infittisci(filo).map(riposo)),
  }
  pronte.set(misure, rete)
  return rete
}

/** Linee della scatola diritta. */
function filiDiritti(X: number, Y: number, P: number): Vec3[][] {
  const passi = (lunghezza: number) => {
    const n = Math.round(lunghezza / MAGLIA)
    return Array.from({ length: n + 1 }, (_, i) => i / n)
  }
  return [
    // Tetto e fondo, dalla traversa a terra
    ...passi(2 * X).map((t) => {
      const x = -X + 2 * X * t
      return [{ x, y: Y, z: 0 }, { x, y: Y, z: -P }, { x, y: 0, z: -P }]
    }),
    // Giri orizzontali: fianco, fondo, fianco
    ...passi(Y).map((t) => {
      const y = Y * t
      return [{ x: -X, y, z: 0 }, { x: -X, y, z: -P }, { x: X, y, z: -P }, { x: X, y, z: 0 }]
    }),
    // Tetto e fianchi, paralleli alla linea di porta
    ...passi(P).map((t) => {
      const z = -P * t
      return [{ x: -X, y: 0, z }, { x: -X, y: Y, z }, { x: X, y: Y, z }, { x: X, y: 0, z }]
    }),
  ]
}

/** Aggiunge vertici lungo ogni tratto, a distanza di una maglia o meno. */
function infittisci(vertici: readonly Vec3[]): Vec3[] {
  return vertici.flatMap((b, i) => {
    const a = vertici[i - 1]
    if (!a) return [b]
    // Senza lo scarto, per gli arrotondamenti un tratto di maglie intere ne avrebbe una in più
    const n = Math.ceil(modulo(sommaScalata(b, a, -1)) / MAGLIA - 1e-6)
    return Array.from({ length: n }, (_, k) => interpola(a, b, (k + 1) / n))
  })
}

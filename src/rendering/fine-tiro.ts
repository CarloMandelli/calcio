import type { Vec3 } from '../comune/tipi'
import type { Istantanea } from '../simulazione/tiro'
import type { Proiezione, Punto } from './proiezione'

/** Misure della porta e del pallone, in m, e gravità: arrivano dalla fisica, che il disegno non importa. */
export type MisureCampo = {
  larghezzaPorta: number
  altezzaPorta: number
  raggioPalo: number
  raggioPallone: number
  distanzaRigore: number
  /** Distanza dalla porta oltre la quale un pallone che torna indietro chiude il tiro. */
  distanzaRitorno: number
  gravita: number
}

/** Situazioni della tabella "Fine del tiro" (design §4). */
export type Situazione = 'A' | 'B' | 'C' | 'D'

export const PROFONDITA_RETE = 1.5
/** 12 m dietro la porta: oltre, il pallone sparisce. */
export const DISTANZA_TRIBUNA = 12
/** Secondi in cui il pallone completa il movimento. */
export const DURATA_MOVIMENTO = 1.5
/** Secondi in cui la rete ondeggia da quando il pallone la tocca. */
export const DURATA_ONDA = 0.4
/** Più vicino di così alla visuale, in m, il pallone non si disegna. */
const PROFONDITA_MINIMA = 1

export type FineTiro = {
  situazione: Situazione
  /** Centro del pallone, `t` secondi dopo la fine della simulazione. */
  posizione(t: number): Vec3
  /** Quando e dove il pallone tocca la rete per la prima volta; null se non ci arriva. */
  toccoRete: { tempo: number; punto: Vec3 } | null
  /** Secondi dopo i quali né il pallone né la rete si muovono più. */
  durata: number
}

/** Assi di pali e traversa: le misure della porta sono interne. */
export function assiPorta({ larghezzaPorta, altezzaPorta, raggioPalo }: MisureCampo): { x: number; y: number } {
  return { x: larghezzaPorta / 2 + raggioPalo, y: altezzaPorta + raggioPalo }
}

export function situazioneFinale({ esito, pallone }: Istantanea, misure: MisureCampo): Situazione {
  const { posizione, velocita } = pallone
  if (esito === 'Gol') return 'A'
  if (posizione.z <= -misure.raggioPallone) return 'B'
  if (posizione.z > misure.distanzaRitorno && velocita.z > 0) return 'C'
  return 'D'
}

/** Movimento del pallone dopo l'esito: esiste solo nel disegno e parte dall'ultima istantanea. */
export function creaFineTiro(istantanea: Istantanea, misure: MisureCampo): FineTiro {
  const situazione = situazioneFinale(istantanea, misure)
  const { posizione: p, velocita: v } = istantanea.pallone
  const g = misure.gravita
  const suolo = misure.raggioPallone
  if (situazione === 'D') {
    // Fermato in aria accanto alla barriera cade in verticale; vicino alla porta è il pallone trattenuto dal portiere
    const cade = p.y > suolo && p.z > misure.distanzaRitorno
    const vy = Math.min(0, v.y)
    return {
      situazione,
      posizione(secondi) {
        const t = Math.max(0, secondi)
        return cade ? { ...p, y: Math.max(suolo, p.y + vy * t - (g * t * t) / 2) } : { ...p }
      },
      toccoRete: null,
      durata: cade ? (vy + Math.sqrt(vy * vy + 2 * g * (p.y - suolo))) / g : 0,
    }
  }

  const entro = (t: number) => Math.min(Math.max(t, 0), DURATA_MOVIMENTO)
  /** Rallenta e si ferma alla fine del movimento. */
  const avanti = (t: number) => t - (t * t) / (2 * DURATA_MOVIMENTO)
  /** Secondi per percorrere `distanza` alla velocità iniziale data; infinito se il pallone si ferma prima. */
  const quando = (distanza: number, velocita: number) => {
    if (distanza <= 0) return 0
    const resto = 1 - (2 * distanza) / (velocita * DURATA_MOVIMENTO)
    return velocita > 0 && resto >= 0 ? DURATA_MOVIMENTO * (1 - Math.sqrt(resto)) : Infinity
  }
  const assi = assiPorta(misure)

  if (situazione !== 'A') {
    const libera = (t: number, arresto = Infinity): Vec3 => {
      const s = avanti(Math.min(t, arresto))
      return { x: p.x + v.x * s, y: Math.max(suolo, p.y + v.y * t - (g * t * t) / 2), z: p.z + v.z * s }
    }
    /** Quando un pallone uscito di lato, tornando verso la porta, tocca da fuori il fianco della rete. */
    const alFiancoEsterno = () => {
      const versoPorta = -v.x * Math.sign(p.x)
      if (situazione !== 'B' || Math.abs(p.x) < misure.larghezzaPorta / 2 || versoPorta <= 0) return Infinity
      const t = quando(Math.abs(p.x) - (assi.x + suolo), versoPorta)
      // Conta anche chi arriva poco più in alto della rete e le ricadrebbe dentro: si ferma allo stesso punto
      const inQuota = libera(t).y <= assi.y ? t : (v.y + Math.sqrt(v.y * v.y + 2 * g * (p.y - assi.y))) / g
      // Altrimenti passa sopra la rete o dietro
      return inQuota <= DURATA_MOVIMENTO && libera(inQuota).z >= -PROFONDITA_RETE ? t : Infinity
    }
    const arresto = alFiancoEsterno()
    return {
      situazione,
      posizione: (secondi) => libera(entro(secondi), arresto),
      toccoRete: null,
      durata: DURATA_MOVIMENTO,
    }
  }

  const rete = { x: assi.x - suolo, y: assi.y - suolo, z: -PROFONDITA_RETE + suolo }
  // Chi parte già oltre un fianco o il tetto resta dov'è: riportarlo dentro sarebbe uno scatto.
  const limite = { x: Math.max(rete.x, Math.abs(p.x)), y: Math.max(rete.y, p.y) }
  const alFondo = quando(p.z - rete.z, -v.z)
  const alFianco = quando(rete.x - Math.abs(p.x), v.x * Math.sign(p.x || v.x))
  const altroFianco = quando(rete.x + Math.abs(p.x), -v.x * Math.sign(p.x || v.x))
  // Prima radice di y(t) = limite.y, se la salita ci arriva
  const spinta = v.y * v.y - 2 * g * (limite.y - p.y)
  const alTetto = v.y >= 0 && spinta >= 0 ? (v.y - Math.sqrt(spinta)) / g : Infinity
  const tetto = p.y >= rete.y ? 0 : alTetto

  const posizione = (secondi: number): Vec3 => {
    const t = entro(secondi)
    const s = avanti(Math.min(t, alFondo))
    const caduta = t - alTetto
    const y = caduta > 0 ? limite.y - (g * caduta * caduta) / 2 : p.y + v.y * t - (g * t * t) / 2
    return {
      x: Math.min(Math.max(p.x + v.x * s, -limite.x), limite.x),
      y: Math.max(suolo, y),
      z: Math.max(rete.z, p.z + v.z * s),
    }
  }
  // Dopo il fondo x non cambia più: un fianco conta solo se viene prima.
  const tempo = Math.min(alFondo, alFianco, altroFianco, tetto)
  const toccoRete = tempo <= DURATA_MOVIMENTO ? { tempo, punto: posizione(tempo) } : null
  const durata = Math.max(DURATA_MOVIMENTO, toccoRete ? tempo + DURATA_ONDA : 0)
  return { situazione, posizione, toccoRete, durata }
}

/** Rettangolo della porta sullo schermo, bordi esterni di pali e traversa compresi. */
export function rettangoloPorta(p: Proiezione, misure: MisureCampo): { min: Punto; max: Punto } {
  const assi = assiPorta(misure)
  const x = assi.x + misure.raggioPalo
  const y = assi.y + misure.raggioPalo
  const angoli = [-x, x].flatMap((lato) => [0, y].map((quota) => p.proietta({ x: lato, y: quota, z: 0 })))
  return {
    min: { x: Math.min(...angoli.map((a) => a.x)), y: Math.min(...angoli.map((a) => a.y)) },
    max: { x: Math.max(...angoli.map((a) => a.x)), y: Math.max(...angoli.map((a) => a.y)) },
  }
}

/** Dice se, dopo l'esito, un punto per cui passa il pallone o la sua ombra si può disegnare. */
export function siDisegna(situazione: Situazione, q: Vec3, p: Proiezione, misure: MisureCampo): boolean {
  if (situazione === 'C') return p.profondita(q) >= PROFONDITA_MINIMA
  // Prima della linea è ancora volo simulato: vale per la scia
  if (situazione !== 'B' || q.z > -misure.raggioPallone) return true
  if (q.z < -DISTANZA_TRIBUNA) return false
  const { x, y } = p.proietta(q)
  const { min, max } = rettangoloPorta(p, misure)
  return x < min.x || x > max.x || y < min.y || y > max.y
}

/** Pallone e ombra da disegnare `t` secondi dopo la fine: né entrati in porta dopo un tiro fuori, né sospesi in aria. */
export function visibili(fine: FineTiro, t: number, p: Proiezione, misure: MisureCampo): { pallone: boolean; ombra: boolean } {
  const { situazione } = fine
  const q = fine.posizione(t)
  // Finito il movimento, un pallone ancora in aria resterebbe sospeso (D16)
  const oltreOInCampo = situazione === 'B' || situazione === 'C'
  if (oltreOInCampo && t >= DURATA_MOVIMENTO && q.y > misure.raggioPallone) return { pallone: false, ombra: false }
  return {
    pallone: siDisegna(situazione, q, p, misure),
    ombra: siDisegna(situazione, { ...q, y: 0 }, p, misure),
  }
}

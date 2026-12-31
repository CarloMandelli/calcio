import type { Vec3 } from '../comune/tipi'
import { prodottoScalare, sommaScalata } from '../comune/vettori'
import type { Istantanea } from '../simulazione/tiro'
import { assiPorta, PROFONDITA_RETE, type MisureCampo } from './porta'
import type { Proiezione, Punto } from './proiezione'
import { creaRete, DURATA_MOVIMENTO, type Tocco } from './rete'

/** Situazioni della tabella "Fine del tiro" (design §4). */
export type Situazione = 'A' | 'B' | 'C' | 'D'

/** 12 m dietro la porta: oltre, il pallone sparisce. */
export const DISTANZA_TRIBUNA = 12
/** Più vicino di così alla visuale, in m, il pallone non si disegna. */
const PROFONDITA_MINIMA = 1
/** Passo, in s, con cui si cerca quando il pallone tocca la rete; poi l'istante si precisa per bisezione. */
const PASSO_RICERCA = 1 / 480
/**
 * Di lato il pallone segue la rete per questa quota: nell'angolo con il fondo, che cede anch'esso, il suo centro
 * altrimenti ne uscirebbe.
 */
const QUOTA_FIANCO = 0.9
/** Quante volte si ripete il calcolo quando il pallone tocca due lati. */
const GIRI_ANGOLO = 4

export type FineTiro = {
  situazione: Situazione
  /** Centro del pallone, `t` secondi dopo la fine della simulazione. */
  posizione(t: number): Vec3
  /** Quando il pallone tocca la rete per la prima volta e dove si trova; null se non ci arriva. */
  toccoRete: { tempo: number; punto: Vec3 } | null
  /** Ciò che gonfia la rete; vuoto se resta a riposo. */
  tocchi: readonly Tocco[]
  /** Secondi dopo i quali né il pallone né la rete si muovono più. */
  durata: number
}

/** Più vicino di così al piano della porta, in m, un pallone può toccare il portiere. */
const DISTANZA_DAL_PORTIERE = 0.45

/** Rallenta e si ferma alla fine del movimento: in tutto percorre 0,75 m per ogni m/s iniziale. */
const avanti = (t: number) => t - (t * t) / (2 * DURATA_MOVIMENTO)

export function situazioneFinale({ esito, pallone }: Istantanea, misure: MisureCampo): Situazione {
  const { posizione, velocita } = pallone
  if (esito === 'Gol') return 'A'
  if (posizione.z <= -misure.raggioPallone) return 'B'
  if (posizione.z > misure.distanzaRitorno && velocita.z > 0) return 'C'
  return 'D'
}

/** In quanto tempo il portiere che cade spinge più in là un pallone quasi fermo, in s. */
const DURATA_SPINTA = 0.25

/** Il pallone `t` secondi dopo un gol, se il portiere lo spinge di `spinta` metri dentro la porta. */
export function spinto(q: Vec3, spinta: number, t: number): Vec3 {
  const u = Math.min(1, Math.max(0, t) / DURATA_SPINTA)
  return { ...q, z: q.z - spinta * u * u * (3 - 2 * u) }
}

/**
 * Movimento del pallone dopo l'esito: esiste solo nel disegno e parte dall'ultima istantanea. Se la rete non si `gonfia`,
 * per il movimento ridotto, il pallone si ferma a quella a riposo. `spinta` vale solo dopo un gol e per un pallone lento,
 * che non arriva alla rete.
 */
export function creaFineTiro(istantanea: Istantanea, misure: MisureCampo, gonfia = true, spinta = 0): FineTiro {
  const situazione = situazioneFinale(istantanea, misure)
  const { posizione: p, velocita: v } = istantanea.pallone
  const g = misure.gravita
  const suolo = misure.raggioPallone
  if (situazione === 'D') {
    const dallaTraversa = scendeDallaTraversa(p, misure)
    if (dallaTraversa) return { situazione, ...dallaTraversa, toccoRete: null, tocchi: [] }
    // Fermato in aria, accanto alla barriera o vicino alla porta: cade in verticale. Quello trattenuto dal portiere non passa di qui
    const cade = p.y > suolo
    const vy = Math.min(0, v.y)
    // Rimasto in aria contro il portiere, che intanto è caduto: in verticale gli finirebbe addosso (S16.9)
    const scostato = cade && istantanea.esito === 'Parata' && p.z < DISTANZA_DAL_PORTIERE
    return {
      situazione,
      posizione(secondi) {
        const t = Math.max(0, secondi)
        if (!cade) return { ...p }
        const z = scostato ? p.z + avanti(Math.min(t, DURATA_MOVIMENTO)) : p.z
        return { x: p.x, y: Math.max(suolo, p.y + vy * t - (g * t * t) / 2), z }
      },
      toccoRete: null,
      tocchi: [],
      durata: scostato ? DURATA_MOVIMENTO : cade ? (vy + Math.sqrt(vy * vy + 2 * g * (p.y - suolo))) / g : 0,
    }
  }

  const entro = (t: number) => Math.min(Math.max(t, 0), DURATA_MOVIMENTO)

  if (situazione !== 'A') {
    const assi = assiPorta(misure)
    /** Secondi per percorrere `distanza` alla velocità iniziale data; infinito se il pallone si ferma prima. */
    const quando = (distanza: number, velocita: number) => {
      if (distanza <= 0) return 0
      const resto = 1 - (2 * distanza) / (velocita * DURATA_MOVIMENTO)
      return velocita > 0 && resto >= 0 ? DURATA_MOVIMENTO * (1 - Math.sqrt(resto)) : Infinity
    }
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
      tocchi: [],
      durata: DURATA_MOVIMENTO,
    }
  }

  const dentro = gol(p, v, misure, gonfia)
  const posizione = spinta > 0 && !dentro.toccoRete ? (t: number) => spinto(dentro.posizione(t), spinta, t) : dentro.posizione
  return { situazione, ...dentro, posizione, durata: DURATA_MOVIMENTO }
}

/** Secondi per scendere dalla traversa e velocità con cui poi se ne scosta, in m/s: cadendo passa davanti al portiere. */
const DURATA_DISCESA = 0.3
const VELOCITA_SCOSTAMENTO = 0.7
/** Un pallone fermo sulla traversa può distarne un po' più del contatto, in m. */
const MARGINE_APPOGGIO = 0.03

/** Un pallone fermo sulla traversa le rotola sopra verso il campo, poi cade davanti. null se non è lì. */
function scendeDallaTraversa(p: Vec3, misure: MisureCampo): Pick<FineTiro, 'posizione' | 'durata'> | null {
  const { gravita: g, raggioPallone: suolo } = misure
  const asse = assiPorta(misure)
  const raggio = Math.hypot(p.y - asse.y, p.z)
  const contatto = misure.raggioPalo + suolo
  if (p.y <= asse.y || Math.abs(p.x) > asse.x + contatto || raggio > contatto + MARGINE_APPOGGIO) return null

  /** Angolo attorno alla traversa: 0 in cima, 90° davanti. */
  const inizio = Math.atan2(p.z, p.y - asse.y)
  const arco = Math.PI / 2 - inizio
  // Accelera lungo tutto l'arco e cade con la velocità raggiunta
  const vy = (2 * raggio * arco) / DURATA_DISCESA
  const durataCaduta = (Math.sqrt(vy * vy + 2 * g * (asse.y - suolo)) - vy) / g
  const resto = DURATA_MOVIMENTO - DURATA_DISCESA
  return {
    posizione(secondi) {
      const u = Math.min(1, Math.max(0, secondi) / DURATA_DISCESA)
      const angolo = inizio + arco * u * u
      if (u < 1) return { x: p.x, y: asse.y + raggio * Math.cos(angolo), z: raggio * Math.sin(angolo) }
      const t = secondi - DURATA_DISCESA
      const s = Math.min(t, resto)
      return {
        x: p.x,
        y: Math.max(suolo, asse.y - vy * t - (g * t * t) / 2),
        z: raggio + VELOCITA_SCOSTAMENTO * (s - (s * s) / (2 * resto)),
      }
    },
    durata: Math.max(DURATA_MOVIMENTO, DURATA_DISCESA + durataCaduta),
  }
}

type Lato = 'fondo' | 'fianco' | 'tetto'
const LATI: readonly Lato[] = ['fondo', 'fianco', 'tetto']

/** Il pallone entra nella rete, affonda con lei dove la tocca, torna indietro con lei e cade. */
function gol(p: Vec3, v: Vec3, misure: MisureCampo, gonfia: boolean): Pick<FineTiro, 'posizione' | 'toccoRete' | 'tocchi'> {
  const rete = creaRete(misure)
  const { raggioPallone: raggio, gravita: g } = misure
  /** Il pallone non cambia verso, quindi può toccare un solo fianco. */
  const verso = Math.sign(v.x || p.x) || 1
  const versi: Record<Lato, Vec3> = { fondo: { x: 0, y: 0, z: -1 }, fianco: { x: verso, y: 0, z: 0 }, tetto: { x: 0, y: 1, z: 0 } }
  /** Il punto della rete a riposo davanti a `q` su un lato. */
  const davanti: Record<Lato, (q: Vec3) => Vec3> = {
    fondo: ({ x, y }) => ({ x, y, z: rete.fondo(x, y) }),
    fianco: ({ y, z }) => ({ x: verso * rete.fianco(y, z), y, z }),
    tetto: ({ x, z }) => ({ x, y: rete.tetto(x, z), z }),
  }
  /** Spazio tra il pallone e un lato della rete a riposo; negativo se è già oltre. */
  const spazio = (lato: Lato, q: Vec3) => prodottoScalare(sommaScalata(davanti[lato](q), q, -1), versi[lato]) - raggio

  const tocchi: Tocco[] = []
  const istanti: Record<Lato, number> = { fondo: Infinity, fianco: Infinity, tetto: Infinity }
  let quotaTetto = 0

  /** Quanto la rete ha ceduto davanti al pallone, dove a riposo sarebbe in `b`. */
  const cedimento = (lato: Lato, b: Vec3, t: number) => {
    if (!gonfia) return 0
    // Le maglie scorrono: si cerca il punto della rete a riposo che, spostato, arriva davanti al pallone
    let m = b
    for (let i = 0; i < 6; i++) {
      const d = rete.spostamento(m, tocchi, t)
      m = davanti[lato]({ x: b.x - d.x, y: Math.max(0, b.y - d.y), z: Math.max(-PROFONDITA_RETE, b.z - d.z) })
    }
    const mosso = sommaScalata(m, rete.spostamento(m, tocchi, t), 1)
    return prodottoScalare(sommaScalata(mosso, b, -1), versi[lato])
  }

  const posizione = (secondi: number): Vec3 => {
    const t = Math.min(Math.max(secondi, 0), DURATA_MOVIMENTO)
    // Al fondo si ferma anche x; a un fianco z continua; al tetto si annulla la velocità verticale
    const s = avanti(Math.min(t, istanti.fondo))
    const caduta = t - istanti.tetto
    const y = caduta > 0 ? quotaTetto - (g * caduta * caduta) / 2 : p.y + v.y * t - (g * t * t) / 2
    const libera = { x: p.x + v.x * s, y: Math.max(raggio, y), z: p.z + v.z * s }
    const q = { ...libera }
    // Ogni lato frena il pallone dove gli altri lo hanno portato: nell'angolo tra due si ripete finché vanno d'accordo
    const giri = LATI.filter((lato) => t > istanti[lato]).length > 1 ? GIRI_ANGOLO : 1
    for (let i = 0; i < giri; i++) {
      if (t > istanti.fianco) {
        const b = davanti.fianco(q)
        q.x = b.x + verso * (QUOTA_FIANCO * cedimento('fianco', b, t) - raggio)
      }
      if (t > istanti.fondo) {
        const b = davanti.fondo(q)
        q.z = b.z + raggio - cedimento('fondo', b, t)
      }
      if (caduta > 0) {
        const b = davanti.tetto(q)
        q.y = Math.max(raggio, Math.min(libera.y, b.y - raggio + cedimento('tetto', b, t)))
      }
    }
    return q
  }

  /** Il pallone è arrivato contro un lato tra `t - PASSO_RICERCA` e `t`: da lì in poi ne è frenato. */
  const tocca = (lato: Lato, t: number) => {
    let [prima, tempo] = [Math.max(0, t - PASSO_RICERCA), t]
    for (let i = 0; i < 20 && prima < tempo; i++) {
      const meta = (prima + tempo) / 2
      if (spazio(lato, posizione(meta)) > 0) prima = meta
      else tempo = meta
    }
    const q = posizione(tempo)
    const resto = spazio(lato, q)
    const velocita = (resto - spazio(lato, posizione(tempo + 1e-4))) / 1e-4
    // Vicino a pali e traversa può essere già oltre la rete ma allontanarsene
    if (velocita <= 0) return
    tocchi.push({ tempo, punto: davanti[lato](q), verso: versi[lato], velocita, gia: Math.max(0, -resto) })
    istanti[lato] = tempo
    if (lato === 'tetto') quotaTetto = q.y
  }
  for (let i = 0; i * PASSO_RICERCA <= DURATA_MOVIMENTO; i++) {
    const t = i * PASSO_RICERCA
    let q = posizione(t)
    for (const lato of LATI) {
      if (istanti[lato] < Infinity || spazio(lato, q) > 0) continue
      tocca(lato, t)
      q = posizione(t)
    }
  }

  const primo = tocchi[0]
  return {
    posizione,
    toccoRete: primo ? { tempo: primo.tempo, punto: posizione(primo.tempo) } : null,
    tocchi: gonfia ? tocchi : [],
  }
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

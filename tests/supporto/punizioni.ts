import type { Barriera } from '../../src/avversari/barriera'
import type { Vec3 } from '../../src/comune/tipi'
import type { Pallone } from '../../src/fisica/pallone'
import type { Istantanea, Tiro } from '../../src/simulazione/tiro'

export const PASSO = 1 / 240

/** Le tre partenze di S8.2, con il numero di giocatori atteso. */
export const PARTENZE = [
  { zona: 'sinistra', partenza: { x: -9, y: 0.11, z: 22 }, quanti: 3 },
  { zona: 'centro', partenza: { x: 0, y: 0.11, z: 22 }, quanti: 4 },
  { zona: 'destra', partenza: { x: 9, y: 0.11, z: 22 }, quanti: 3 },
]

/** Coordinate di un punto rispetto al centro della barriera: `avanti` verso la porta, `lato` lungo la fila. */
function rispettoAllaBarriera({ giocatori, normale: n }: Barriera, p: Vec3) {
  const media = (asse: 'x' | 'z') => giocatori.reduce((s, g) => s + g[asse], 0) / giocatori.length
  const [dx, dz] = [p.x - media('x'), p.z - media('z')]
  return { avanti: dx * n.x + dz * n.z, lato: dz * n.x - dx * n.z }
}

/** Di quanto il pallone è dentro il giocatore più vicino. Misure scritte qui: alto 1,80 m, raggio 0,25 m. */
export function dentroLaBarriera({ pallone: { posizione: p }, barriera }: Istantanea): number {
  return Math.max(
    ...barriera!.map((piedi) => {
      const y = Math.min(piedi.y + 1.55, Math.max(piedi.y + 0.25, p.y))
      return 0.36 - Math.hypot(p.x - piedi.x, p.y - y, p.z - piedi.z)
    }),
  )
}

const energia = ({ posizione, velocita: v }: Pallone) => (v.x ** 2 + v.y ** 2 + v.z ** 2) / 2 + 9.81 * posizione.y

/** Porta a termine il tiro controllando ogni passo. */
export function osserva(tiro: Tiro, barriera: Barriera, caso: string) {
  let prima = tiro.istantanea()
  let lenti = 0
  let immobili = 0
  const visto = { sospeso: 0, immobile: 0, toccata: false, passaggio: null as { quota: number; piedi: number; lato: number } | null }
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    const [a, b] = [prima.pallone.posizione, dopo.pallone.posizione]
    if (energia(dopo.pallone) > energia(prima.pallone) + 1e-9) throw new Error(`l'energia aumenta: ${caso}`)
    if (dentroLaBarriera(dopo) > 1e-9) throw new Error(`il pallone entra in un giocatore: ${caso}`)
    if (b.y < 0.11 - 1e-9) throw new Error(`il pallone entra nel terreno: ${caso}`)

    const spostamento = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    const inAria = b.y > 0.11 + 1e-4
    lenti = inAria && spostamento / PASSO < 0.3 ? lenti + 1 : 0
    immobili = inAria && spostamento < 1e-6 ? immobili + 1 : 0
    visto.sospeso = Math.max(visto.sospeso, lenti * PASSO)
    visto.immobile = Math.max(visto.immobile, immobili)

    if (dopo.ultimoContatto === 'barriera') visto.toccata = true
    const dove = rispettoAllaBarriera(barriera, b)
    if (visto.passaggio === null && rispettoAllaBarriera(barriera, a).avanti < 0 && dove.avanti >= 0)
      visto.passaggio = { quota: b.y, piedi: dopo.barriera![0]!.y, lato: Math.abs(dove.lato) }
    prima = dopo
  }
  return { ...visto, fine: prima }
}

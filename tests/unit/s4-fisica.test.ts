import { describe, expect, it } from 'vitest'
import {
  ALTEZZA_PORTA,
  DISTANZA_RIGORE,
  LARGHEZZA_PORTA,
  PARTENZA_RIGORE,
  RAGGIO_PALLONE,
} from '../../src/fisica/costanti'
import { lancia } from '../../src/fisica/lancio'
import { creaScenario } from '../../src/simulazione/scenario'
import { simulaTiro } from '../../src/simulazione/tiro'
import { PASSO, volaFinoAllaLinea } from '../supporto/volo'

const POTENZE = [0.1, 0.4, 0.7, 1]
const PUNTI = [
  [0, 0],
  [0.8, 0],
  [-0.8, 0],
  [0, 0.8],
  [0, -0.8],
  [0.5, 0.5],
  [-0.5, -0.5],
] as const
const COMANDI = POTENZE.flatMap((potenza) => PUNTI.map(([u, v]) => ({ u, v, potenza })))

describe('S4.1 misure regolamentari', () => {
  it('pallone, porta e dischetto', () => {
    expect(RAGGIO_PALLONE).toBe(0.11)
    expect(LARGHEZZA_PORTA).toBe(7.32)
    expect(ALTEZZA_PORTA).toBe(2.44)
    expect(DISTANZA_RIGORE).toBe(11)
    expect(PARTENZA_RIGORE).toEqual({ x: 0, y: 0.11, z: 11 })
  })
})

describe('S4.2 volo senza aria né effetto', () => {
  it.each(COMANDI)('coincide con la parabola entro l\'1% (u $u, v $v, potenza $potenza)', (c) => {
    const p = lancia('rigori', PARTENZA_RIGORE, c, { effetto: false })
    expect(Math.hypot(p.effetto.x, p.effetto.y, p.effetto.z)).toBe(0)
    const v0 = { ...p.velocita }
    const { traiettoria } = volaFinoAllaLinea(p, { aria: false })

    traiettoria.slice(1).forEach((reale, i) => {
      const t = (i + 1) * PASSO
      const caduta = (9.81 * t * t) / 2
      const teorica = { x: v0.x * t, y: 0.11 + v0.y * t - caduta, z: 11 + v0.z * t }
      const errore = Math.hypot(reale.x - teorica.x, reale.y - teorica.y, reale.z - teorica.z)
      // 1% della caduta: più severo dell'1% della distanza percorsa.
      expect(errore).toBeLessThanOrEqual(0.01 * caduta)
    })
  })
})

describe('S4.3 resistenza dell\'aria', () => {
  it.each(COMANDI)('con l\'aria arriva più lento e più tardi (u $u, v $v, potenza $potenza)', (c) => {
    const conAria = volaFinoAllaLinea(lancia('rigori', PARTENZA_RIGORE, c)).arrivo
    const senzaAria = volaFinoAllaLinea(lancia('rigori', PARTENZA_RIGORE, c), { aria: false }).arrivo
    expect(conAria.velocita).toBeLessThan(senzaAria.velocita)
    expect(conAria.tempo).toBeGreaterThan(senzaAria.tempo)
  })
})

describe('S4.4 altezza del tiro', () => {
  const dallAltoInBasso = [0.8, 0.6, 0.4, 0.2, 0, -0.2, -0.4, -0.6, -0.8]

  it.each(POTENZE)('scendendo su 9 punti l\'angolo non decresce mai (potenza %f)', (potenza) => {
    const angoli = dallAltoInBasso.map((v) => {
      const { velocita } = lancia('rigori', PARTENZA_RIGORE, { u: 0, v, potenza })
      return (Math.atan2(velocita.y, Math.hypot(velocita.x, velocita.z)) * 180) / Math.PI
    })
    angoli.slice(1).forEach((angolo, i) => expect(angolo).toBeGreaterThanOrEqual(angoli[i]!))
    expect(angoli[8]! - angoli[0]!).toBeGreaterThan(10)
  })

  it.each(POTENZE)('nella metà superiore resta sotto metà porta (potenza %f)', (potenza) => {
    for (const v of dallAltoInBasso.filter((v) => v >= 0)) {
      const { traiettoria } = volaFinoAllaLinea(lancia('rigori', PARTENZA_RIGORE, { u: 0, v, potenza }))
      expect(Math.max(...traiettoria.map((p) => p.y))).toBeLessThan(2.44 / 2)
    }
  })
})

describe('S4.5 effetto laterale', () => {
  const casi = POTENZE.flatMap((potenza) =>
    ([[0.2, 0], [0.45, 0], [0.6, 0], [0.8, 0], [0.5, 0.5], [0.5, -0.5]] as const).map(([u, v]) => ({ u, v, potenza })),
  )

  /** Spostamento verso destra rispetto al piano verticale della direzione iniziale. */
  function curva(c: { u: number; v: number; potenza: number }) {
    const p = lancia('rigori', PARTENZA_RIGORE, c)
    const pendenza = p.velocita.x / -p.velocita.z
    const { traiettoria, arrivo } = volaFinoAllaLinea(p)
    return { traiettoria, x: arrivo.posizione.x, curva: arrivo.posizione.x - pendenza * 11 }
  }

  it.each(casi)('va e curva dal lato opposto, in modo speculare (u $u, v $v, potenza $potenza)', (c) => {
    const destra = curva(c)
    const sinistra = curva({ ...c, u: -c.u })

    expect(destra.x).toBeLessThan(-0.1)
    expect(destra.curva).toBeLessThan(-0.05)
    expect(sinistra.x).toBeGreaterThan(0.1)
    expect(sinistra.curva).toBeGreaterThan(0.05)

    expect(sinistra.traiettoria).toHaveLength(destra.traiettoria.length)
    destra.traiettoria.forEach((d, i) => {
      const s = sinistra.traiettoria[i]!
      expect(Math.hypot(d.x + s.x, d.y - s.y, d.z - s.z)).toBeLessThanOrEqual(0.01)
    })
  })
})

describe('S4.10 più il punto è laterale più il tiro si allarga', () => {
  const POTENZE_GRIGLIA = Array.from({ length: 10 }, (_, i) => (i + 1) / 10)

  it.each(POTENZE_GRIGLIA)('al %f di potenza la distanza dal tiro centrale non decresce mai su 9 punti', (potenza) => {
    const scenario = creaScenario('rigori', 0)
    for (const lato of [1, -1]) {
      const arrivi = Array.from({ length: 9 }, (_, i) =>
        simulaTiro(scenario, { u: (lato * i) / 10, v: 0, potenza }, { portiere: false }).arrivo,
      )
      const distanze = arrivi.map((a) => Math.hypot(a.x - arrivi[0]!.x, a.y - arrivi[0]!.y, a.z - arrivi[0]!.z))
      distanze.slice(1).forEach((d, i) => expect(d, `punto ${i + 1}, lato ${lato}`).toBeGreaterThanOrEqual(distanze[i]!))
    }
  })
})

describe('Effetto verticale: segno e asse (architettura §3 e §4)', () => {
  const casi = [-9, 0, 9].flatMap((x) =>
    ([[0, 0.8], [0, -0.8], [0.5, 0.5], [-0.5, -0.5]] as const).map(([u, v]) => ({ x, u, v })),
  )

  it.each(casi)('ruota attorno all\'orizzontale perpendicolare al tiro (partenza x $x, u $u, v $v)', ({ x, u, v }) => {
    const { velocita, effetto } = lancia('rigori', { ...PARTENZA_RIGORE, x }, { u, v, potenza: 0.55 })
    const orizzontale = Math.hypot(velocita.x, velocita.z)
    // Destra di chi guarda lungo la direzione del tiro: (cos az; 0; sin az).
    const destra = { x: -velocita.z / orizzontale, z: velocita.x / orizzontale }
    const attesa = (0.12 * (-v / 0.8) * 21) / 0.11
    expect(effetto.x).toBeCloseTo(attesa * destra.x, 9)
    expect(effetto.z).toBeCloseTo(attesa * destra.z, 9)
  })

  it.each(POTENZE)('colpendo in alto il pallone scende di più, in basso di meno (potenza %f)', (potenza) => {
    const guadagno = (v: number) => {
      const quota = (effetto: boolean) =>
        volaFinoAllaLinea(lancia('rigori', PARTENZA_RIGORE, { u: 0, v, potenza }, { effetto })).arrivo.posizione.y
      return quota(true) - quota(false)
    }
    expect(guadagno(0.8)).toBeLessThan(-0.05)
    expect(guadagno(-0.8)).toBeGreaterThan(0.05)
  })
})

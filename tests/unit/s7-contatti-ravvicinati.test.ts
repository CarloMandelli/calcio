import { describe, expect, it } from 'vitest'
import type { Vec3 } from '../../src/comune/tipi'
import { puntoValido } from '../../src/fisica/lancio'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, type Tiro } from '../../src/simulazione/tiro'

// Misure scritte qui e non importate: asse dei pali a 3,72 m, asse della traversa a 2,50 m.
function distanzaDallaPorta({ x, y, z }: Vec3): number {
  const palo = Math.hypot(Math.abs(x) - 3.72, Math.max(0, y - 2.5), z)
  const traversa = Math.hypot(Math.max(0, Math.abs(x) - 3.72), y - 2.5, z)
  return Math.min(palo, traversa)
}

/** Generatore a seed fisso, solo per scegliere i casi di prova. */
function casuale(seed: number) {
  let a = seed
  return (min: number, max: number) => {
    a = (a * 48271) % 2147483647
    return min + ((max - min) * a) / 2147483647
  }
}

/** Esegue il tiro controllando a ogni passo energia, terreno e distanza da pali e traversa. */
function controlla(tiro: Tiro, caso: string) {
  let prima = tiro.istantanea()
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    const energia = [prima, dopo].map(({ pallone: { posizione, velocita: v } }) => (v.x ** 2 + v.y ** 2 + v.z ** 2) / 2 + 9.81 * posizione.y)
    if (energia[1]! > energia[0]! + 1e-9) throw new Error(`l'energia aumenta: ${caso}`)
    if (dopo.pallone.posizione.y < 0.11 - 1e-9) throw new Error(`il pallone entra nel terreno: ${caso}`)
    // Contatto a 0,17 m dall'asse; 2 mm di tolleranza.
    if (distanzaDallaPorta(dopo.pallone.posizione) < 0.168) throw new Error(`il pallone entra nel palo: ${caso}`)
    prima = dopo
  }
  // A z = -0,11 un pallone che non compenetra il palo ha il centro entro 3,5904 m e sotto 2,3704 m.
  const { x, y, z } = prima.arrivo!
  const dentro = z <= -0.11 + 1e-9 && Math.abs(x) < 3.592 && y < 2.372
  if ((prima.esito === 'Gol') !== dentro) throw new Error(`esito ${prima.esito} con arrivo ${x}; ${y}; ${z}: ${caso}`)
  return prima
}

describe('S4.7 e S7.1 due contatti ravvicinati', () => {
  it.each([
    { zona: 'incrocio dei pali', minima: 2.2, massima: 2.75 },
    { zona: 'base del palo', minima: 0.05, massima: 0.3 },
  ])('$zona: niente energia in più, niente pallone nel palo, gol solo se è tutto dentro', ({ minima, massima }) => {
    const tra = casuale(3)
    const visti: Record<string, number> = {}
    for (let i = 0; i < 4000; i++) {
      const bersaglio = { x: tra(3.4, 3.95) * (i % 2 ? 1 : -1), y: tra(minima, massima), z: tra(-0.15, 0.15) }
      const d = { x: tra(-1, 1), y: tra(-1, 1), z: tra(-1, -0.1) }
      const s = tra(8, 30) / Math.hypot(d.x, d.y, d.z)
      const velocita = { x: d.x * s, y: d.y * s, z: d.z * s }
      const posizione = { x: bersaglio.x - d.x * 0.6, y: bersaglio.y - d.y * 0.6, z: bersaglio.z - d.z * 0.6 }
      if (posizione.y < 0.11 || posizione.z < 0 || distanzaDallaPorta(posizione) < 0.18) continue
      const pallone = { posizione, velocita, effetto: { x: tra(-40, 40), y: tra(-40, 40), z: tra(-40, 40) } }
      const { esito, ultimoContatto } = controlla(creaTiroDaPallone(pallone), JSON.stringify(pallone))
      const chiave = `${esito} ${ultimoContatto}`
      visti[chiave] = (visti[chiave] ?? 0) + 1
    }
    for (const chiave of ['Gol null', 'Gol palo', 'Palo palo', 'Fuori null']) expect(visti[chiave], chiave).toBeGreaterThan(20)
  })

  it('terreno e palo nello stesso passo: rimbalza sul palo, non entra nel terreno, esito "Palo"', () => {
    // Dopo un passo tocca il terreno e, a 0,17 m dall'asse, il palo.
    for (const quota of [0.111, 0.115, 0.12, 0.13]) {
      const tiro = creaTiroDaPallone({
        posizione: { x: 3.72, y: quota, z: 0.2 },
        velocita: { x: 0, y: -6, z: -20 },
        effetto: { x: 0, y: 0, z: 0 },
      })
      for (let i = 0; i < 3; i++) tiro.passo()
      const { pallone, ultimoContatto } = tiro.istantanea()
      expect(ultimoContatto).toBe('palo')
      expect(pallone.velocita.z).toBeGreaterThan(0)
      expect(controlla(tiro, `quota ${quota}`).esito).toBe('Palo')
    }
  })
})

describe('S7.1, S7.2 e S7.3 fuori dalla griglia', () => {
  it('4000 comandi validi a seed fisso: esito coerente con arrivo e contatti, entro 6 s', () => {
    const tra = casuale(11)
    const scenario = creaScenario('rigori', 1)
    let golDopoPalo = 0
    for (let i = 0; i < 4000; i++) {
      const comando = { ...puntoValido(tra(-0.8, 0.8), tra(-0.8, 0.8)), potenza: tra(0.1, 1) }
      const { esito, ultimoContatto, tempo } = controlla(creaTiro(scenario, comando), JSON.stringify(comando))
      if (esito !== 'Gol') expect(esito).toBe(ultimoContatto === 'palo' ? 'Palo' : 'Fuori')
      else if (ultimoContatto === 'palo') golDopoPalo++
      expect(tempo).toBeLessThanOrEqual(6)
    }
    expect(golDopoPalo).toBeGreaterThan(0)
  })
})

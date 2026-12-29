import { describe, expect, it } from 'vitest'
import type { Vec3 } from '../../src/comune/tipi'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiroDaPallone, simulaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

function finoAllaFine(posizione: Vec3, velocita: Vec3): Istantanea {
  const tiro = creaTiroDaPallone({ posizione, velocita, effetto: { x: 0, y: 0, z: 0 } })
  while (tiro.istantanea().esito === null) tiro.passo()
  return tiro.istantanea()
}

/** Tiro teso e perpendicolare alla porta, da mezzo metro. */
const teso = (x: number, y: number) => finoAllaFine({ x, y, z: 0.5 }, { x: 0, y: 0, z: -30 })

describe('S7.1 gol solo se tutto il pallone supera la linea', () => {
  it.each([
    { caso: 'al centro', x: 0, y: 1, esito: 'Gol' },
    { caso: 'sfiora il palo destro all\'interno', x: 3.549, y: 1, esito: 'Gol' },
    { caso: 'sfiora il palo sinistro all\'interno', x: -3.549, y: 1, esito: 'Gol' },
    { caso: 'sfiora il palo destro all\'esterno', x: 3.891, y: 1, esito: 'Fuori' },
    { caso: 'sfiora il palo sinistro all\'esterno', x: -3.891, y: 1, esito: 'Fuori' },
    { caso: 'sfiora la traversa da sotto', x: 0, y: 2.329, esito: 'Gol' },
    { caso: 'sfiora la traversa da sopra', x: 0, y: 2.675, esito: 'Fuori' },
  ])('$caso: $esito, senza contatti', ({ x, y, esito }) => {
    expect(teso(x, y)).toMatchObject({ esito, ultimoContatto: null })
  })

  it('finché il pallone non è tutto oltre la linea il tiro non è finito', () => {
    const tiro = creaTiroDaPallone({
      posizione: { x: 0, y: 1, z: 0.05 },
      velocita: { x: 0, y: 0, z: -1 },
      effetto: { x: 0, y: 0, z: 0 },
    })
    for (;;) {
      tiro.passo()
      const { pallone, esito } = tiro.istantanea()
      expect(esito).toBe(pallone.posizione.z <= -0.11 ? 'Gol' : null)
      if (esito !== null) break
    }
  })

  it('non è gol se il pallone si ferma sulla linea', () => {
    for (const z of [0.05, 0, -0.05, -0.1]) {
      const fine = finoAllaFine({ x: 0, y: 0.11, z }, { x: 0, y: 0, z: -0.05 })
      expect(fine.esito).toBe('Fuori')
      expect(fine.pallone.posizione.z).toBeGreaterThan(-0.11)
    }
  })

  it.each([
    { caso: 'palo destro', x: 3.57, y: 1 },
    { caso: 'palo sinistro', x: -3.57, y: 1 },
    { caso: 'traversa', x: 0, y: 2.35 },
  ])('è gol anche dopo aver toccato l\'interno: $caso', ({ x, y }) => {
    expect(teso(x, y)).toMatchObject({ esito: 'Gol', ultimoContatto: 'palo' })
  })
})

describe('S7.2 esito senza gol', () => {
  it.each([
    { caso: 'palo destro in pieno', x: 3.72, y: 1 },
    { caso: 'palo sinistro in pieno', x: -3.72, y: 1 },
    { caso: 'palo destro all\'esterno', x: 3.85, y: 1 },
    { caso: 'traversa in pieno', x: 0, y: 2.5 },
    { caso: 'traversa da sopra', x: 0, y: 2.64 },
  ])('$caso: Palo', ({ x, y }) => {
    expect(teso(x, y)).toMatchObject({ esito: 'Palo', ultimoContatto: 'palo' })
  })

  it('un rimbalzo sul terreno non conta come contatto', () => {
    const fine = finoAllaFine({ x: 6, y: 1, z: 11 }, { x: 0, y: -5, z: -12 })
    expect(fine).toMatchObject({ esito: 'Fuori', ultimoContatto: null })
  })

  it('su tutta la griglia, con e senza portiere, l\'esito corrisponde all\'ultimo contatto', () => {
    const contatti = { Parata: 0, Palo: 0, Barriera: 0, Fuori: 0 }
    for (const portiere of [true, false])
      for (const c of comandiGriglia()) {
        const { esito, ultimoContatto } = simulaTiro(creaScenario('rigori', 1), c, { portiere })
        if (!portiere) expect(ultimoContatto).not.toBe('portiere')
        if (esito === 'Gol') continue
        expect(ultimoContatto).toBe({ Parata: 'portiere', Palo: 'palo', Barriera: 'barriera', Fuori: null }[esito])
        contatti[esito]++
      }
    expect(contatti.Barriera).toBe(0)
    expect(contatti.Parata).toBeGreaterThan(0)
    expect(contatti.Palo).toBeGreaterThan(0)
    expect(contatti.Fuori).toBeGreaterThan(0)
  })
})

describe('S7.3 durata del tiro', () => {
  it('ogni tiro della griglia finisce entro 6 s simulati', () => {
    for (const c of comandiGriglia()) expect(simulaTiro(creaScenario('rigori', 1), c).tempo).toBeLessThanOrEqual(6)
  })

  it('finisce anche un pallone lento che rotola senza arrivare', () => {
    const fine = finoAllaFine({ x: 0, y: 0.11, z: 11 }, { x: 0, y: 0, z: -1.5 })
    expect(fine.esito).toBe('Fuori')
    expect(fine.tempo).toBeLessThanOrEqual(6)
  })

  it('dopo un palo il pallone che torna indietro chiude il tiro e resta fermo: nessuna ribattuta', () => {
    const tiro = creaTiroDaPallone({
      posizione: { x: 3.72, y: 1, z: 0.5 },
      velocita: { x: 0, y: 0, z: -30 },
      effetto: { x: 0, y: 0, z: 0 },
    })
    while (tiro.istantanea().esito === null) tiro.passo()
    const fine = tiro.istantanea()
    expect(fine.esito).toBe('Palo')
    expect(fine.pallone.posizione.z).toBeGreaterThan(2)
    for (let i = 0; i < 240; i++) tiro.passo()
    expect(tiro.istantanea()).toEqual(fine)
  })
})

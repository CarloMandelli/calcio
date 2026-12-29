import { describe, expect, it } from 'vitest'
import type { Vec3 } from '../../src/comune/tipi'
import { COEFFICIENTE_RESISTENZA, PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { urtaPorta, urtaPortiere, urtaTerreno } from '../../src/fisica/contatti'
import { lancia } from '../../src/fisica/lancio'
import type { Pallone } from '../../src/fisica/pallone'
import { creaScenario } from '../../src/simulazione/scenario'
import { avanzaFotogramma, creaTiro, creaTiroDaPallone, simulaTiro, type Tiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

const SCENARIO = creaScenario('rigori', 1)
const FERMO: Vec3 = { x: 0, y: 0, z: 0 }

/** Energia per unità di massa, senza la rotazione. */
const energia = ({ posizione, velocita }: Pallone) =>
  Math.hypot(velocita.x, velocita.y, velocita.z) ** 2 / 2 + 9.81 * posizione.y

/** Esegue il tiro fino alla fine; restituisce l'aumento massimo di energia in un passo e i rimbalzi visti. */
function osserva(tiro: Tiro) {
  let aumento = -Infinity
  let terreno = 0
  let prima = tiro.istantanea()
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    aumento = Math.max(aumento, energia(dopo.pallone) - energia(prima.pallone))
    if (prima.pallone.velocita.y < 0 && dopo.pallone.velocita.y > 0 && dopo.pallone.posizione.y < 0.2) terreno++
    prima = dopo
  }
  return { aumento, terreno, finale: prima }
}

describe('S4.7 rimbalzi', () => {
  it('l\'energia non aumenta in nessun passo di nessun tiro della griglia', () => {
    let terreno = 0
    let pali = 0
    let portieri = 0
    for (const portiere of [true, false])
      for (const c of comandiGriglia()) {
        const visto = osserva(creaTiro(SCENARIO, c, { portiere }))
        expect(visto.aumento, JSON.stringify(c)).toBeLessThanOrEqual(1e-9)
        terreno += visto.terreno
        if (visto.finale.ultimoContatto === 'palo') pali++
        if (visto.finale.ultimoContatto === 'portiere') portieri++
      }
    expect(portieri).toBeGreaterThan(0)
    expect(terreno).toBeGreaterThan(0)
    expect(pali).toBeGreaterThan(0)
  })

  it.each([
    { ostacolo: 'palo destro', bersagli: [3.52, 3.56, 3.6, 3.66, 3.72, 3.78, 3.84, 3.88].map((x) => ({ x, y: 1 })) },
    { ostacolo: 'palo sinistro', bersagli: [-3.52, -3.56, -3.6, -3.66, -3.72, -3.78, -3.84, -3.88].map((x) => ({ x, y: 1 })) },
    { ostacolo: 'traversa', bersagli: [2.3, 2.34, 2.4, 2.45, 2.5, 2.55, 2.6, 2.66].map((y) => ({ x: 1, y })) },
    { ostacolo: 'incrocio', bersagli: [3.6, 3.7, 3.8].flatMap((x) => [2.4, 2.5, 2.6].map((y) => ({ x, y }))) },
  ])('su $ostacolo il pallone rimbalza senza guadagnare energia, a ogni velocità', ({ bersagli }) => {
    let toccati = 0
    for (const { x, y } of bersagli)
      for (const s of [3, 12, 21, 30])
        for (const scarto of [0, 0.03, 0.06, 0.09]) {
          const visto = osserva(
            creaTiroDaPallone({ posizione: { x, y, z: 0.4 + scarto }, velocita: { x: 0, y: 0, z: -s }, effetto: FERMO }),
          )
          expect(visto.aumento).toBeLessThanOrEqual(1e-9)
          if (visto.finale.ultimoContatto === 'palo') toccati++
        }
    expect(toccati).toBeGreaterThan(bersagli.length)
  })

  it('sul terreno risale sempre meno, poi rotola', () => {
    const tiro = creaTiroDaPallone({ posizione: { x: 0, y: 1.11, z: 11 }, velocita: { x: 0, y: 0, z: -7 }, effetto: FERMO })
    const vertici: number[] = []
    let prima = tiro.istantanea().pallone
    while (tiro.istantanea().esito === null) {
      tiro.passo()
      const { pallone } = tiro.istantanea()
      expect(pallone.posizione.y).toBeGreaterThanOrEqual(0.11)
      if (prima.velocita.y > 0 && pallone.velocita.y <= 0) vertici.push(pallone.posizione.y - 0.11)
      prima = pallone
    }
    // Da 1 m, con restituzione 0,6, la risalita teorica è 0,36 m.
    expect(vertici[0]).toBeGreaterThan(0.33)
    expect(vertici[0]).toBeLessThan(0.37)
    vertici.slice(1).forEach((v, i) => expect(v).toBeLessThan(vertici[i]!))
    expect(prima.posizione.y).toBeCloseTo(0.11, 9)
    expect(prima.velocita.y).toBe(0)
    expect(prima.velocita.z).toBeLessThan(0)
  })

  it('un tocco di striscio di pochi millimetri conta, uno mancato di pochi millimetri no', () => {
    // Asse del palo a 3,72 m: il contatto inizia a 0,17 m di distanza.
    for (const scarto of [0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12])
      for (const [x, atteso] of [[3.553, 'palo'], [3.547, null], [3.887, 'palo'], [3.893, null]] as const) {
        const p = { posizione: { x, y: 1, z: 0.5 + scarto }, velocita: { x: 0, y: 0, z: -30 }, effetto: FERMO }
        expect(osserva(creaTiroDaPallone(p)).finale.ultimoContatto).toBe(atteso)
      }
  })
})

describe('Coefficienti dell\'architettura §4', () => {
  // Fino a 0,4 la deviazione è 16° · (1 − 0,45q) · |u| / 0,8; da lì sale in linea retta fino a 18,5° al bordo.
  it.each([
    { potenza: 0.1, u: 0.2, gradi: 4 },
    { potenza: 0.1, u: 0.4, gradi: 8 },
    { potenza: 0.1, u: 0.6, gradi: 13.25 },
    { potenza: 0.1, u: 0.8, gradi: 18.5 },
    { potenza: 0.55, u: 0.2, gradi: 3.1 },
    { potenza: 0.55, u: 0.4, gradi: 6.2 },
    { potenza: 0.55, u: 0.6, gradi: 12.35 },
    { potenza: 0.55, u: 0.8, gradi: 18.5 },
    { potenza: 1, u: 0.2, gradi: 2.2 },
    { potenza: 1, u: 0.4, gradi: 4.4 },
    { potenza: 1, u: 0.6, gradi: 11.45 },
    { potenza: 1, u: 0.8, gradi: 18.5 },
  ])('nei rigori, a $u di lato con potenza $potenza, la deviazione è $gradi°', ({ potenza, u, gradi }) => {
    for (const lato of [1, -1]) {
      const { velocita } = lancia('rigori', PARTENZA_RIGORE, { u: -u * lato, v: 0, potenza })
      expect((Math.atan2(velocita.x, -velocita.z) * 180) / Math.PI).toBeCloseTo(gradi * lato, 9)
    }
  })

  it('resistenza dell\'aria', () => {
    expect(COEFFICIENTE_RESISTENZA).toBe(0.25)
  })

  it('terreno: restituzione 0,60, attrito 0,30, effetto × 0,7', () => {
    const p = { posizione: { x: 0, y: 0.1, z: 5 }, velocita: { x: 0, y: -5, z: -20 }, effetto: { x: 10, y: 20, z: 30 } }
    urtaTerreno(p, 1 / 240)
    expect(p.velocita.y).toBeCloseTo(3, 9)
    expect(p.velocita.z).toBeCloseTo(-17.6, 9)
    expect(p.effetto.x).toBeCloseTo(7, 9)
    expect(p.effetto.y).toBeCloseTo(14, 9)
    expect(p.effetto.z).toBeCloseTo(21, 9)
  })

  it('terreno: sotto 0,3 m/s in verticale rotola e rallenta di 0,6 m/s²', () => {
    const p = { posizione: { x: 0, y: 0.1, z: 5 }, velocita: { x: 0, y: -0.29, z: -2 }, effetto: FERMO }
    urtaTerreno(p, 0.1)
    expect(p.velocita.y).toBe(0)
    expect(p.velocita.z).toBeCloseTo(-1.94, 9)
  })

  it('pali: restituzione 0,70, attrito 0,20, effetto × 0,7', () => {
    const prima = { posizione: { x: 3.72, y: 1, z: 0.2 }, velocita: { x: 0, y: 5, z: -10 }, effetto: { x: 0, y: 10, z: 0 } }
    const p = { ...prima, posizione: { x: 3.72, y: 1.02, z: 0.16 } }
    expect(urtaPorta(prima, p)).toBe(true)
    expect(p.velocita.z).toBeCloseTo(7, 9)
    expect(p.velocita.y).toBeCloseTo(1.6, 9)
    expect(p.effetto.y).toBeCloseTo(7, 9)
    expect(p.posizione.z).toBeCloseTo(0.17, 9)
  })
})

describe('Portiere, coefficienti dell\'architettura §4', () => {
  const corpo = { da: { x: 0, y: 0.15, z: 0 }, a: { x: 0, y: 1.9, z: 0 }, raggio: 0.2 }

  it('restituzione 0,30, velocità tangente × 0,2, effetto azzerato', () => {
    const prima = { posizione: { x: 0, y: 1, z: 0.35 }, velocita: { x: 0, y: 5, z: -10 }, effetto: { x: 1, y: 10, z: 2 } }
    const p = { ...prima, posizione: { x: 0, y: 1.02, z: 0.3 } }
    expect(urtaPortiere(prima, p, corpo)).toBe(true)
    expect(p.velocita.z).toBeCloseTo(3, 9)
    expect(p.velocita.y).toBeCloseTo(1, 9)
    expect(p.effetto).toEqual(FERMO)
    expect(p.posizione.z).toBeCloseTo(0.31, 9)
  })

  it('un pallone raggiunto dal portiere mentre si allontana è toccato, ma non accelera né sale', () => {
    const prima = { posizione: { x: 0.1, y: 1, z: -0.05 }, velocita: { x: 0, y: 0, z: -4 }, effetto: FERMO }
    const p = { ...prima, posizione: { x: 0.1, y: 1, z: -0.07 } }
    expect(urtaPortiere(prima, p, corpo)).toBe(true)
    expect(p.velocita).toEqual(prima.velocita)
    expect(p.posizione.y).toBe(1)
    expect(Math.hypot(p.posizione.x, p.posizione.z)).toBeCloseTo(0.31, 9)
    expect(p.posizione.z).toBeLessThan(0)
  })
})

describe('S4.8 riproducibilità', () => {
  const comandi = comandiGriglia()

  it('stesso seed e stessi comandi danno lo stesso risultato', () => {
    for (const seed of [0, 1, 4294967295])
      for (const c of comandi)
        expect(simulaTiro(creaScenario('rigori', seed), c)).toEqual(simulaTiro(creaScenario('rigori', seed), c))
  })

  /** Fa avanzare il tiro come il ciclo di disegno, un fotogramma alla volta. */
  function aFotogrammi(tiro: Tiro, durata: (i: number) => number) {
    let residuo = 0
    let tempo = 0
    for (let i = 0; tiro.istantanea().esito === null; i++) {
      residuo = avanzaFotogramma(tiro, residuo, durata(i))
      tempo += durata(i)
      // Il tempo simulato segue quello reale a meno di un passo.
      if (tiro.istantanea().esito === null) expect(Math.abs(tempo - tiro.istantanea().tempo)).toBeLessThan(1 / 200)
    }
    return tiro.istantanea()
  }

  it('a 30, 60 e con fotogrammi irregolari l\'arrivo cambia al massimo di 1 cm', () => {
    for (const c of comandi) {
      const a60 = aFotogrammi(creaTiro(SCENARIO, c), () => 1 / 60)
      for (const durata of [() => 1 / 30, (i: number) => [0.007, 0.041, 0.019][i % 3]!]) {
        const altro = aFotogrammi(creaTiro(SCENARIO, c), durata)
        expect(altro.esito).toBe(a60.esito)
        const [a, b] = [a60.arrivo!, altro.arrivo!]
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThanOrEqual(0.01)
      }
    }
  })

  it('un fotogramma lunghissimo fa avanzare al massimo di 0,1 s', () => {
    const tiro = creaTiro(SCENARIO, { u: 0, v: 0, potenza: 0.1 })
    avanzaFotogramma(tiro, 0, 3)
    expect(tiro.istantanea().tempo).toBeGreaterThan(0.09)
    expect(tiro.istantanea().tempo).toBeLessThanOrEqual(0.1 + 1e-9)
  })
})

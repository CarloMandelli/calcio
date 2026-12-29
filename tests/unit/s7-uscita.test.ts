import { describe, expect, it } from 'vitest'
import type { Uscita, Vec3 } from '../../src/comune/tipi'
import { contenutoEsito } from '../../src/rendering/esito'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiroDaPallone, istantaneaIniziale, simulaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

/** Finché il tiro non è finito `uscita` è null. */
function finoAllaFine(posizione: Vec3, velocita: Vec3): Istantanea {
  const tiro = creaTiroDaPallone({ posizione, velocita, effetto: { x: 0, y: 0, z: 0 } })
  while (tiro.istantanea().esito === null) {
    expect(tiro.istantanea().uscita).toBeNull()
    tiro.passo()
  }
  return tiro.istantanea()
}

/** Tiro teso e perpendicolare alla porta, da mezzo metro: `x` non cambia. */
const teso = (x: number, y: number) => finoAllaFine({ x, y, z: 0.5 }, { x: 0, y: 0, z: -30 })

describe('S7.8 lato di uscita', () => {
  it.each<{ caso: string; x: number; y: number; uscita: Uscita }>([
    { caso: 'accanto al palo sinistro', x: -3.891, y: 1, uscita: 'sinistra' },
    { caso: 'accanto al palo destro', x: 3.891, y: 1, uscita: 'destra' },
    { caso: 'appena sopra la traversa', x: 0, y: 2.675, uscita: 'sopra' },
    { caso: 'di lato e in alto, a sinistra', x: -5, y: 4, uscita: 'sinistra' },
    { caso: 'di lato e in alto, a destra', x: 5, y: 4, uscita: 'destra' },
    { caso: 'in alto, sul limite sinistro', x: -3.66, y: 4, uscita: 'sinistra' },
    { caso: 'in alto, appena dentro il limite sinistro', x: -3.6599, y: 4, uscita: 'sopra' },
    { caso: 'in alto, sul limite destro', x: 3.66, y: 4, uscita: 'destra' },
    { caso: 'in alto, appena dentro il limite destro', x: 3.6599, y: 4, uscita: 'sopra' },
  ])('$caso: $uscita', ({ x, y, uscita }) => {
    const fine = teso(x, y)
    expect(fine).toMatchObject({ esito: 'Fuori', uscita })
    expect(fine.arrivo!.x).toBe(x)
  })

  it.each([
    { caso: 'rotola e si ferma prima', posizione: { x: 0, y: 0.11, z: 11 }, velocita: { x: 0, y: 0, z: -1.5 } },
    { caso: 'si ferma sulla linea', posizione: { x: 0, y: 0.11, z: -0.1 }, velocita: { x: 0, y: 0, z: -0.05 } },
    { caso: 'si ferma di lato, prima della linea', posizione: { x: 6, y: 0.11, z: 1 }, velocita: { x: 0, y: 0, z: -0.05 } },
    { caso: 'va indietro', posizione: { x: -5, y: 3, z: 1.9 }, velocita: { x: 0, y: 0, z: 5 } },
    { caso: 'è ancora in aria allo scadere del tempo', posizione: { x: 0, y: 1, z: 11 }, velocita: { x: 0, y: 40, z: -0.5 } },
  ])('se il pallone $caso non è arrivato', ({ posizione, velocita }) => {
    const fine = finoAllaFine(posizione, velocita)
    expect(fine).toMatchObject({ esito: 'Fuori', uscita: 'non-arrivato' })
    expect(fine.arrivo!.z).toBeGreaterThan(-0.11)
  })

  it('un pallone lento che supera la linea di lato è arrivato', () => {
    expect(finoAllaFine({ x: 5, y: 1, z: -0.1 }, { x: 0, y: 0, z: -0.1 })).toMatchObject({ esito: 'Fuori', uscita: 'destra' })
  })

  it.each([
    { caso: 'gol', x: 0, y: 1, esito: 'Gol' },
    { caso: 'palo, poi oltre la linea di lato', x: 3.85, y: 1, esito: 'Palo' },
    { caso: 'traversa, poi oltre la linea', x: 0, y: 2.64, esito: 'Palo' },
    { caso: 'palo in pieno', x: -3.72, y: 1, esito: 'Palo' },
  ])('con $caso è null', ({ x, y, esito }) => {
    expect(teso(x, y)).toMatchObject({ esito, uscita: null })
  })

  it('è null prima del tiro', () => {
    expect(istantaneaIniziale(creaScenario('rigori', 1)).uscita).toBeNull()
  })

  it('visto da chi calcia: colpendo a destra esce a sinistra, e viceversa', () => {
    for (let potenza = 1; potenza <= 10; potenza++) {
      const esce = (u: number) => simulaTiro(creaScenario('rigori', 1), { u, v: 0, potenza: potenza / 10 }, { portiere: false })
      expect(esce(0.8)).toMatchObject({ esito: 'Fuori', uscita: 'sinistra' })
      expect(esce(-0.8)).toMatchObject({ esito: 'Fuori', uscita: 'destra' })
    }
  })

  it('su tutta la griglia, con e senza portiere, c\'è solo con "Fuori" e corrisponde al punto di arrivo', () => {
    const conta = { sinistra: 0, destra: 0, sopra: 0 }
    const altri = new Set<string>()
    for (const portiere of [true, false])
      for (const c of comandiGriglia()) {
        const { esito, uscita, arrivo } = simulaTiro(creaScenario('rigori', 1), c, { portiere })
        if (esito !== 'Fuori') {
          expect(uscita).toBeNull()
          altri.add(esito)
          continue
        }
        const attesa = arrivo.x <= -3.66 ? 'sinistra' : arrivo.x >= 3.66 ? 'destra' : 'sopra'
        expect(uscita, JSON.stringify(c)).toBe(attesa)
        if (attesa === 'sopra') expect(arrivo.y).toBeGreaterThanOrEqual(2.44)
        conta[attesa]++
      }
    expect([...altri].sort()).toEqual(['Gol', 'Palo', 'Parata'])
    for (const quanti of Object.values(conta)) expect(quanti).toBeGreaterThan(0)
  })
})

describe('S7.8 contenuto del riquadro (design §7)', () => {
  const FRECCIA = '<path class="tratto" d="M25 42V20H49V42M12 47V16" /><path d="M12 7L21 20H3Z" />'

  it.each<[Uscita, string]>([
    ['sinistra', 'A sinistra della porta.'],
    ['destra', 'A destra della porta.'],
    ['sopra', 'Sopra la traversa.'],
    ['non-arrivato', 'Non è arrivato alla porta.'],
  ])('%s: "%s", con titolo "Fuori"', (uscita, frase) => {
    const contenuto = contenutoEsito('Fuori', uscita)
    expect(contenuto).toContain(`<p class="titolo">Fuori</p><p class="frase">${frase}</p>`)
  })

  it('le icone sono la freccia di prima, la stessa specchiata, la freccia sopra la porta e il pallone fermo davanti', () => {
    const icona = (uscita: Uscita) => /<svg[^>]*>(.*)<\/svg>/s.exec(contenutoEsito('Fuori', uscita))![1]
    expect(icona('sinistra')).toBe(FRECCIA)
    expect(icona('destra')).toBe(`<g transform="matrix(-1 0 0 1 56 0)">${FRECCIA}</g>`)
    expect(icona('sopra')).toBe('<path class="tratto" d="M12 50V33H44V50M28 27V15" /><path d="M28 5L37 18H19Z" />')
    expect(icona('non-arrivato')).toBe('<path class="tratto" d="M12 28V10H44V28" /><circle cx="28" cy="43" r="8" />')
  })

  it('prima dell\'esito il riquadro è vuoto', () => {
    expect(contenutoEsito(null, null)).toBe('')
  })
})

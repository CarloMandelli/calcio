import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { registraTiri, type TiroRegistrato } from '../supporto/confronto'

const attesi: TiroRegistrato[] = JSON.parse(readFileSync(new URL('../supporto/confronto-1.0.1.json', import.meta.url), 'utf8'))
const attuali = registraTiri()
/** I numeri sono arrotondati a 10⁻⁶: due valori quasi uguali possono distare un arrotondamento per parte. */
const TOLLERANZA = 2.1e-6

describe('S12.2 la simulazione è identica a quella della 1.0.1', () => {
  it('i tiri registrati comprendono tutti gli esiti di ciascuna modalità', () => {
    const esiti = (modalita: string) => [...new Set(attesi.filter((t) => t.modalita === modalita).map((t) => t.esito))].sort()
    expect(attesi).toHaveLength(160)
    expect(esiti('rigori')).toEqual(['Fuori', 'Gol', 'Palo', 'Parata'])
    expect(esiti('punizioni')).toEqual(['Barriera', 'Fuori', 'Gol', 'Palo', 'Parata'])
  })

  it.each(['rigori', 'punizioni'])('%s: stesso esito, stesso istante e stesse posizioni di pallone, portiere e barriera', (modalita) => {
    const diQui = (t: TiroRegistrato) => t.modalita === modalita
    const nuovi = attuali.filter(diQui)
    for (const [i, atteso] of attesi.filter(diQui).entries()) {
      const { posizioni, ...resto } = nuovi[i]!
      const { posizioni: posizioniAttese, ...restoAtteso } = atteso
      const caso = JSON.stringify(restoAtteso)
      expect(resto, caso).toEqual(restoAtteso)
      expect(posizioni.map((p) => p.length), caso).toEqual(posizioniAttese.map((p) => p.length))
      const scarto = Math.max(...posizioni.flatMap((p, j) => p.map((n, k) => Math.abs(n - posizioniAttese[j]![k]!))))
      expect(scarto, caso).toBeLessThanOrEqual(TOLLERANZA)
    }
  })
})

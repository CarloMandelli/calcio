import { describe, expect, it } from 'vitest'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { osserva, PARTENZE } from '../supporto/punizioni'

describe.each(PARTENZE)('Griglia di S8 con portiere e barriera, seed 0-9, partenza $zona', ({ partenza }) => {
  // `osserva` controlla a ogni passo che l'energia non aumenti (S4.7).
  it('S4.7 S7.3 niente energia in più, fine entro 6 s, nessun pallone sospeso o immobile in aria', () => {
    const conta: Record<string, number> = {}
    for (let seed = 0; seed < 10; seed++) {
      const scenario = creaScenario('punizioni', seed, partenza)
      for (const c of comandiGriglia()) {
        const caso = `seed ${seed}, ${JSON.stringify(c)}`
        const { sospeso, immobile, fine } = osserva(creaTiro(scenario, c), scenario.barriera, caso)
        expect(fine.tempo, caso).toBeLessThanOrEqual(6)
        expect(sospeso, caso).toBeLessThanOrEqual(0.1)
        expect(immobile, caso).toBeLessThanOrEqual(5)
        conta[fine.esito!] = (conta[fine.esito!] ?? 0) + 1
      }
    }
    for (const esito of ['Gol', 'Parata', 'Barriera', 'Fuori']) expect(conta[esito], esito).toBeGreaterThan(50)
  })
})

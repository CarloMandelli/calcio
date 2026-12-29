import { afterAll, describe, expect, it, vi } from 'vitest'
import { creaScenario } from '../../../src/simulazione/scenario'
import { simulaTiro } from '../../../src/simulazione/tiro'
import { comandiGriglia } from '../../supporto/griglia'

const COSTANTI = '../../../src/fisica/costanti'

afterAll(() => {
  vi.doUnmock(COSTANTI)
  vi.resetModules()
})

describe('I contatti con la barriera si calcolano solo a meno di 0,6 m dal suo piano', () => {
  it.each([-9, 0, 9])('da x = %i esito, tempo e arrivo non cambiano sulla griglia', async (x) => {
    vi.doUnmock(COSTANTI)
    vi.resetModules()
    const { DISTANZA_CONTATTI_BARRIERA } = await import('../../../src/fisica/costanti')
    expect(DISTANZA_CONTATTI_BARRIERA).toBe(0.6)

    vi.resetModules()
    vi.doMock(COSTANTI, async (originale) => ({ ...(await originale<object>()), DISTANZA_CONTATTI_BARRIERA: Infinity }))
    const senzaLimite = await import('../../../src/simulazione/tiro')
    expect(senzaLimite.simulaTiro).not.toBe(simulaTiro)
    expect((await import('../../../src/fisica/costanti')).DISTANZA_CONTATTI_BARRIERA).toBe(Infinity)

    let toccati = 0
    for (const seed of [0, 1, 2, 3]) {
      const scenario = creaScenario('punizioni', seed, { x, y: 0.11, z: 22 })
      for (const c of comandiGriglia()) {
        const tiro = simulaTiro(scenario, c, { portiere: false })
        expect(tiro, `seed ${seed}, ${JSON.stringify(c)}`).toEqual(senzaLimite.simulaTiro(scenario, c, { portiere: false }))
        if (tiro.ultimoContatto === 'barriera') toccati++
      }
    }
    expect(toccati).toBeGreaterThan(100)
  })
})

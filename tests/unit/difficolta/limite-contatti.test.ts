import { afterAll, expect, it, vi } from 'vitest'
import { creaScenario } from '../../../src/simulazione/scenario'
import { simulaTiro } from '../../../src/simulazione/tiro'
import { comandiGriglia } from '../../supporto/griglia'

const COSTANTI = '../../../src/fisica/costanti'

afterAll(() => {
  vi.doUnmock(COSTANTI)
  vi.resetModules()
})

it('i contatti si calcolano solo a meno di 0,6 m dalla linea, senza cambiare esito, tempo e arrivo sulla griglia', async () => {
  const { DISTANZA_CONTATTI_PORTA } = await import('../../../src/fisica/costanti')
  expect(DISTANZA_CONTATTI_PORTA).toBe(0.6)

  vi.resetModules()
  vi.doMock(COSTANTI, async (originale) => ({ ...(await originale<object>()), DISTANZA_CONTATTI_PORTA: Infinity }))
  const senzaLimite = await import('../../../src/simulazione/tiro')
  expect(senzaLimite.simulaTiro).not.toBe(simulaTiro)
  expect((await import('../../../src/fisica/costanti')).DISTANZA_CONTATTI_PORTA).toBe(Infinity)

  for (const seed of [0, 1, 2, 3, 4]) {
    const scenario = creaScenario('rigori', seed)
    for (const c of comandiGriglia())
      expect(simulaTiro(scenario, c), `seed ${seed}, ${JSON.stringify(c)}`).toEqual(senzaLimite.simulaTiro(scenario, c))
  }
})

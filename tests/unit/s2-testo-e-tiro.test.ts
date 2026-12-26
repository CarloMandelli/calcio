import { describe, expect, it } from 'vitest'
import type { Comando } from '../../src/comune/tipi'
import { puntoValido } from '../../src/fisica/lancio'
import { descriviEffetto } from '../../src/rendering/effetto'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'

const scenario = creaScenario('rigori', 42)
const POTENZE = [0.1, 0.3, 0.5, 0.7, 1]
const PORTA_VUOTA = { portiere: false }
const VALORI = Array.from({ length: 17 }, (_, i) => (i - 8) / 10)

/** Dove va il tiro prima di rimbalzare: dopo un palo il pallone può finire dal lato opposto. */
function lateraleAllaPorta(c: Comando): number {
  const tiro = creaTiro(scenario, c, PORTA_VUOTA)
  for (;;) {
    tiro.passo()
    const { pallone, ultimoContatto, esito } = tiro.istantanea()
    if (ultimoContatto !== null || esito !== null) return pallone.posizione.x
  }
}

describe('la riga dell\'effetto descrive il tiro simulato con lo stesso punto', () => {
  it.each(POTENZE)('al %f di potenza la direzione detta è quella di arrivo', (potenza) => {
    const visti = new Set<string>()
    for (const a of VALORI) {
      for (const b of VALORI) {
        const { u, v } = puntoValido(a, b)
        const direzione = descriviEffetto(u, v).split(', ')[0]!
        const x = lateraleAllaPorta({ u, v, potenza })
        visti.add(direzione)
        const dove = `u ${u}, v ${v}: ${direzione}, arrivo x ${x}`
        if (direzione === 'Va a sinistra') expect(x, dove).toBeLessThan(-0.2)
        else if (direzione === 'Va a destra') expect(x, dove).toBeGreaterThan(0.2)
        else expect(Math.abs(x), dove).toBeLessThan(0.5)
      }
    }
    expect([...visti].sort()).toEqual(['Va a destra', 'Va a sinistra', 'Va al centro'])
  })

  it.each(POTENZE)('al %f di potenza a un testo più alto corrisponde un tiro che parte più alto', (potenza) => {
    const partenze: Record<string, number[]> = { raso: [], basso: [], medio: [], alto: [] }
    for (let i = -80; i <= 80; i++) {
      const v = i / 100
      const altezza = descriviEffetto(0, v).split(', ')[1]!
      const { velocita } = creaTiro(scenario, { u: 0, v, potenza }, PORTA_VUOTA).istantanea().pallone
      partenze[altezza]!.push(velocita.y)
    }
    const { raso, basso, medio, alto } = partenze as Record<'raso' | 'basso' | 'medio' | 'alto', number[]>
    expect(Math.max(...raso)).toBeLessThan(Math.min(...basso))
    expect(Math.max(...basso)).toBeLessThan(Math.min(...medio))
    expect(Math.max(...medio)).toBeLessThan(Math.min(...alto))
  })
})

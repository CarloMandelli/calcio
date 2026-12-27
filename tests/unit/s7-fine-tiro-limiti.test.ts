import { expect, it } from 'vitest'
import type { Vec3 } from '../../src/comune/tipi'
import { PARTENZA_RIGORE } from '../../src/fisica/costanti'
import { creaFineTiro, visibili } from '../../src/rendering/fine-tiro'
import { creaProiezione } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { MISURE } from '../supporto/misure'

// Scene di 320 × 568 e 430 × 932, il telefono più piccolo e il più grande tra quelli del design §11
it.each([
  { larghezza: 320, altezza: 320 },
  { larghezza: 430, altezza: 628 },
])('S7.2 B: pallone e ombra mai in porta con la scena $larghezza × $altezza', ({ larghezza, altezza }) => {
  const p = creaProiezione('rigori', PARTENZA_RIGORE, larghezza, altezza)
  const alto = p.proietta({ x: -3.78, y: 2.56, z: 0 })
  const basso = p.proietta({ x: 3.78, y: 0, z: 0 })
  const inPorta = (q: Vec3) => {
    const { x, y } = p.proietta(q)
    return x >= alto.x && x <= basso.x && y >= alto.y && y <= basso.y
  }
  let tiri = 0
  let nascosti = 0
  for (const comando of comandiGriglia()) {
    for (const seed of [100, 101, 102]) {
      const tiro = creaTiro(creaScenario('rigori', seed), comando)
      while (tiro.istantanea().esito === null) tiro.passo()
      const fine = creaFineTiro(tiro.istantanea(), MISURE)
      if (fine.situazione !== 'B') continue
      tiri++
      for (let t = 0; t <= 1.5; t += 0.02) {
        const q = fine.posizione(t)
        const visto = visibili(fine, t, p, MISURE)
        if (visto.pallone) expect(inPorta(q)).toBe(false)
        else nascosti++
        if (visto.ombra) expect(inPorta({ ...q, y: 0 })).toBe(false)
      }
    }
  }
  expect(tiri).toBeGreaterThan(100)
  expect(nascosti).toBeGreaterThan(100)
})

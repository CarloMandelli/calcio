import { expect, it } from 'vitest'
import { RAGGIO_PALLONE } from '../../src/fisica/costanti'
import { figuraPortiere } from '../../src/rendering/figura-portiere'
import { creaProiezione, type Punto } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

/** Pallone e figura hanno un bordo di 1,5 px a cavallo del contorno: fino a questa distanza i bordi si toccano. */
const BORDI = 1.5

const proiezione = creaProiezione('rigori', { x: 0, y: RAGGIO_PALLONE, z: 11 }, 360, 368)

/** Distanza di un punto da un contorno convesso, 0 se è dentro. */
function distanza(p: Punto, contorno: Punto[]): number {
  let minima = Infinity
  let positivi = 0
  let negativi = 0
  contorno.forEach((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const lato = dx * (p.y - a.y) - dy * (p.x - a.x)
    if (lato > 0) positivi++
    if (lato < 0) negativi++
    const quadrato = dx * dx + dy * dy
    const k = quadrato === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / quadrato))
    minima = Math.min(minima, Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy))
  })
  return positivi === 0 || negativi === 0 ? 0 : minima
}

/** Spazio sullo schermo tra i contorni di pallone e portiere, bordi esclusi, in px CSS: negativo se si sovrappongono. */
function spazio({ pallone, portiere }: Istantanea): number {
  const centro = proiezione.proietta(pallone.posizione)
  const parti = figuraPortiere(portiere!).filter(({ nome }) => nome !== 'divisione')
  const contorni = parti.map(({ contorno }) => contorno.map(({ x, y }) => proiezione.proietta({ x, y, z: 0 })))
  const vicina = Math.min(...contorni.filter((c) => c.length > 2).map((c) => distanza(centro, c)))
  return vicina - RAGGIO_PALLONE * proiezione.scala(pallone.posizione)
}

it('S5 sullo schermo il pallone tocca la figura quando il portiere lo tocca, e non quando gli passa accanto', () => {
  let toccati = 0
  let mancati = 0
  for (const c of comandiGriglia().filter((_, i) => i % 7 === 0))
    for (let seed = 0; seed < 20; seed++) {
      const caso = `seed ${seed}, ${JSON.stringify(c)}`
      const tiro = creaTiro(creaScenario('rigori', seed), c)
      let accanto: Istantanea | null = null
      while (tiro.istantanea().esito === null && tiro.istantanea().ultimoContatto !== 'portiere') {
        tiro.passo()
        const ora = tiro.istantanea()
        // Il passo in cui il pallone è più vicino al piano del portiere
        const z = Math.abs(ora.pallone.posizione.z)
        if (z < RAGGIO_PALLONE && z < Math.abs(accanto?.pallone.posizione.z ?? Infinity)) accanto = ora
      }
      const fine = tiro.istantanea()
      if (fine.ultimoContatto === 'portiere') {
        toccati++
        expect(spazio(fine), caso).toBeLessThan(BORDI)
      } else if (accanto !== null) {
        mancati++
        expect(spazio(accanto), caso).toBeGreaterThanOrEqual(0)
      }
    }
  expect(toccati).toBeGreaterThan(300)
  expect(mancati).toBeGreaterThan(300)
})

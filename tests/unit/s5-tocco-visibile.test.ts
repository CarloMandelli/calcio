import { expect, it } from 'vitest'
import { RAGGIO_PALLONE } from '../../src/fisica/costanti'
import { figuraPortiere } from '../../src/rendering/figura-portiere'
import { creaProiezione, type Punto } from '../../src/rendering/proiezione'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, type Istantanea } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'
import { dentroIlContorno } from '../supporto/sagome'

/** Pallone e figura hanno un bordo di 1,5 px a cavallo del contorno: fino a questa distanza i bordi si toccano. */
const BORDI = 1.5
/** Chi è rimasto al centro non riempie la sua sagoma: qualche pallone è respinto appena fuori dalle braccia (D62). */
const BORDI_AL_CENTRO = 2.5
/** Spalle e guanti sono un po' più larghi della sagoma del tuffo, in m: S17.6 ammette 0,10. */
const SPORGENZA = 0.07

const proiezione = creaProiezione('rigori', { x: 0, y: RAGGIO_PALLONE, z: 11 }, 360, 368)

/** Distanza di un punto da un contorno, 0 se è dentro. */
function distanza(p: Punto, contorno: Punto[]): number {
  if (dentroIlContorno(p, contorno)) return 0
  let minima = Infinity
  contorno.forEach((a, i) => {
    const b = contorno[(i + 1) % contorno.length]!
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const quadrato = dx * dx + dy * dy
    const k = quadrato === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / quadrato))
    minima = Math.min(minima, Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy))
  })
  return minima
}

/** Spazio sullo schermo tra i contorni di pallone e portiere, bordi esclusi, in px CSS: negativo se si sovrappongono. */
function spazio({ pallone, portiere }: Istantanea): number {
  const centro = proiezione.proietta(pallone.posizione)
  const contorni = figuraPortiere(portiere!).map(({ contorno }) => contorno.map(({ x, y }) => proiezione.proietta({ x, y, z: 0 })))
  const vicina = Math.min(...contorni.filter((c) => c.length > 2).map((c) => distanza(centro, c)))
  return vicina - RAGGIO_PALLONE * proiezione.scala(pallone.posizione)
}

it('S5 sullo schermo il pallone tocca la figura quando il portiere lo tocca, e non quando gli passa accanto', () => {
  const scala = proiezione.scala({ x: 0, y: 0, z: 0 })
  let toccati = 0
  let mancati = 0
  let sfiorati = 0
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
        expect(spazio(fine), caso).toBeLessThan(fine.portiere!.capsula.raggio > 0.2 ? BORDI_AL_CENTRO : BORDI)
      } else if (accanto !== null) {
        mancati++
        const libero = spazio(accanto)
        if (libero < 0) sfiorati++
        expect(libero, caso).toBeGreaterThanOrEqual(-SPORGENZA * scala)
      }
    }
  expect(toccati).toBeGreaterThan(300)
  expect(mancati).toBeGreaterThan(300)
  expect(sfiorati / mancati, 'palloni che passano sopra il bordo della figura').toBeLessThan(0.03)
})

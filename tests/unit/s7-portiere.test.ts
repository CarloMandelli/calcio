import { describe, expect, it } from 'vitest'
import type { PianoPortiere } from '../../src/avversari/portiere'
import type { Vec3 } from '../../src/comune/tipi'
import type { Pallone } from '../../src/fisica/pallone'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, type Contatto, type Istantanea, type Tiro } from '../../src/simulazione/tiro'
import { comandiGriglia } from '../supporto/griglia'

function distanzaDaSegmento(p: Vec3, a: Vec3, b: Vec3): number {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z]
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)
  const k = Math.min(1, Math.max(0, t))
  return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy, p.z - a.z - k * dz)
}

// Misure scritte qui e non importate: assi a 3,72 e 2,50 m, contatto a 0,17 m.
function distanzaDallaPorta(p: Vec3): number {
  const alto = (x: number) => ({ x, y: 2.5, z: 0 })
  return Math.min(
    distanzaDaSegmento(p, { x: 3.72, y: 0, z: 0 }, alto(3.72)),
    distanzaDaSegmento(p, { x: -3.72, y: 0, z: 0 }, alto(-3.72)),
    distanzaDaSegmento(p, alto(-3.72), alto(3.72)),
  )
}

const energia = ({ posizione, velocita: v }: Pallone) => (v.x ** 2 + v.y ** 2 + v.z ** 2) / 2 + 9.81 * posizione.y

/** Di quanto il pallone è dentro il corpo del portiere; negativo se è fuori. */
function dentroIlPortiere({ pallone, portiere }: Istantanea): number {
  const { da, a, raggio } = portiere!.capsula
  return raggio + 0.11 - distanzaDaSegmento(pallone.posizione, da, a)
}

/** Esegue il tiro controllando ogni passo; restituisce la fine e i contatti in ordine, senza ripetizioni di seguito. */
function controlla(tiro: Tiro, caso: string): { fine: Istantanea; contatti: Contatto[] } {
  const contatti: Contatto[] = []
  let prima = tiro.istantanea()
  let sovrapposti = 0
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    // Se nello stesso passo c'è anche un palo vale solo il palo (§4): il portiere, a 6 m/s, può
    // coprire il pallone di 2,5 cm, ma al passo dopo deve essere di nuovo fuori.
    const dentro = dentroIlPortiere(dopo)
    sovrapposti = dentro > 1e-3 ? sovrapposti + 1 : 0
    if (dentro > 0.026 || sovrapposti > 1) throw new Error(`il pallone entra nel portiere: ${caso}`)
    if (energia(dopo.pallone) > energia(prima.pallone) + 1e-9) throw new Error(`l'energia aumenta: ${caso}`)
    if (dopo.pallone.posizione.y < 0.11 - 1e-9) throw new Error(`il pallone entra nel terreno: ${caso}`)
    if (distanzaDallaPorta(dopo.pallone.posizione) < 0.168) throw new Error(`il pallone entra nel palo: ${caso}`)
    if (dopo.ultimoContatto !== null && dopo.ultimoContatto !== contatti.at(-1)) contatti.push(dopo.ultimoContatto)
    prima = dopo
  }
  const { x, y, z } = prima.arrivo!
  const dentro = z <= -0.11 + 1e-9 && Math.abs(x) < 3.592 && y < 2.372
  const atteso = dentro ? 'Gol' : { portiere: 'Parata', palo: 'Palo', barriera: 'Barriera', nessuno: 'Fuori' }[contatti.at(-1) ?? 'nessuno']
  if (prima.esito !== atteso) throw new Error(`esito ${prima.esito} invece di ${atteso}: ${caso}`)
  return { fine: prima, contatti }
}

/** Portiere già fermo in tuffo: il corpo va dal centro verso la direzione data. */
function inTuffo(x: number, y: number, inclinazione: number): PianoPortiere {
  const centro = { x, y, z: 0 }
  return { zona: inclinazione < 0 ? 'sinistra' : 'destra', ritardo: -10, inizioTuffo: -10, da: centro, a: centro, inclinazione }
}

const FERMO: Vec3 = { x: 0, y: 0, z: 0 }
const teso = (x: number, y: number, piano: PianoPortiere, z = 0.6) =>
  controlla(creaTiroDaPallone({ posizione: { x, y, z }, velocita: { x: 0, y: 0, z: -25 }, effetto: FERMO }, piano), `${x}; ${y}`)

describe('S7.2 parata', () => {
  it('un tiro in pieno sul corpo torna indietro: Parata', () => {
    const { fine, contatti } = teso(0, 1, { ...inTuffo(0, 0.95, 0), zona: 'centro' })
    expect(fine.esito).toBe('Parata')
    expect(contatti).toEqual(['portiere'])
    expect(fine.pallone.posizione.z).toBeGreaterThan(-0.11)
  })

  it('un tiro che non tocca il portiere non è mai Parata', () => {
    const { fine, contatti } = teso(-3, 1, inTuffo(1, 0.9, Math.PI / 2))
    expect(fine.esito).toBe('Gol')
    expect(contatti).toEqual([])
  })
})

describe('S7.1 e S7.2 dopo un tocco del portiere', () => {
  it('nei tiri veri: il pallone che entra è gol, quello che non entra è Parata, o Palo se dopo tocca il palo', () => {
    const visti: Record<string, number> = {}
    for (const c of comandiGriglia())
      for (let seed = 0; seed < 10; seed++) {
        const { fine, contatti } = controlla(creaTiro(creaScenario('rigori', seed), c), `seed ${seed}, ${JSON.stringify(c)}`)
        if (!contatti.includes('portiere')) continue
        const chiave = `${contatti.join(' ')} ${fine.esito}`
        visti[chiave] = (visti[chiave] ?? 0) + 1
      }
    expect(visti['portiere Gol']).toBeGreaterThan(0)
    expect(visti['portiere Parata']).toBeGreaterThan(0)
    expect(visti['portiere palo Palo']).toBeGreaterThan(0)
  })
})

describe('Contatti ravvicinati tra portiere e palo', () => {
  /** Generatore a seed fisso, solo per scegliere i casi di prova. */
  function casuale(seed: number) {
    let a = seed
    return (min: number, max: number) => {
      a = (a * 48271) % 2147483647
      return min + ((max - min) * a) / 2147483647
    }
  }

  it.each([
    { portiere: 'fermo con le mani vicino al palo', inMoto: false },
    { portiere: 'in movimento verso il palo', inMoto: true },
  ])('$portiere: niente energia in più, niente pallone nel palo o nel terreno, esito coerente', ({ inMoto }) => {
    const tra = casuale(17)
    const visti: Record<string, number> = {}
    for (let i = 0; i < 6000; i++) {
      const lato = i % 2 ? 1 : -1
      const inclinazione = lato * tra(1.1, 1.75)
      const mani = tra(3.2, 3.75)
      const fine = { x: lato * (mani - 1.4 * Math.abs(Math.sin(inclinazione))), y: tra(0.3, 1.8), z: 0 }
      const inizio = inMoto ? -tra(0.05, 0.45) : 0
      const piano: PianoPortiere = inMoto
        ? { ...inTuffo(0, 0.95, inclinazione), a: fine, ritardo: inizio, inizioTuffo: inizio }
        : inTuffo(fine.x, fine.y, inclinazione)
      const altezzaMani = Math.max(0.15, fine.y + 1.4 * Math.cos(inclinazione))
      const bersaglio = { x: lato * tra(3.0, 3.8), y: Math.max(0.12, altezzaMani + tra(-0.4, 0.4)), z: tra(-0.1, 0.2) }
      const d = { x: tra(-1, 1), y: tra(-0.6, 0.6), z: -1 }
      const s = tra(3, 30) / Math.hypot(d.x, d.y, d.z)
      const posizione = { x: bersaglio.x - d.x * 0.7, y: bersaglio.y - d.y * 0.7, z: bersaglio.z + 0.7 }
      if (posizione.y < 0.11) continue
      const pallone = {
        posizione,
        velocita: { x: d.x * s, y: d.y * s, z: d.z * s },
        effetto: { x: tra(-40, 40), y: tra(-40, 40), z: tra(-40, 40) },
      }
      const visto = controlla(creaTiroDaPallone(pallone, piano), JSON.stringify({ pallone, piano }))
      const chiave = `${visto.contatti.slice(-2).join(' ')} ${visto.fine.esito}`
      visti[chiave] = (visti[chiave] ?? 0) + 1
    }
    for (const chiave of ['portiere Gol', 'portiere Parata', 'portiere palo Palo', 'portiere palo Gol', 'palo portiere Parata', 'palo portiere Gol'])
      expect(visti[chiave], `${chiave} in ${JSON.stringify(visti)}`).toBeGreaterThan(0)
  })
})

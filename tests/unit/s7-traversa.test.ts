import { describe, expect, it } from 'vitest'
import type { Comando, Vec3 } from '../../src/comune/tipi'
import { puntoValido } from '../../src/fisica/lancio'
import type { Pallone } from '../../src/fisica/pallone'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, creaTiroDaPallone, type Tiro } from '../../src/simulazione/tiro'

type Caso = Comando & { seed: number }

const NULLO: Vec3 = { x: 0, y: 0, z: 0 }

/**
 * Rigori deviati dal portiere sulla traversa: senza la regola di appoggio il pallone vi restava immobile fino a 5 s. Con il
 * tuffo a tempo lo stesso seed dà un'altra deviazione, quindi si riparte dal pallone di allora un passo prima del tocco,
 * `da` secondi dopo il tiro: da lì il portiere non lo toccava più.
 */
const BLOCCATI: { seed: number; da: number; fine: number; pallone: Pallone }[] = [
  {
    seed: 64,
    da: 247 / 240,
    fine: 4.15,
    pallone: {
      posizione: { x: 0.08079492380287788, y: 2.6618581142868316, z: 0.058361084280553276 },
      velocita: { x: 2.335898865977099, y: -0.5692783764341088, z: -0.6374555810562542 },
      effetto: NULLO,
    },
  },
  {
    seed: 68,
    da: 183 / 240,
    fine: 3.9,
    pallone: {
      posizione: { x: -0.18136241857600605, y: 2.655465861987256, z: 0.06988434966960781 },
      velocita: { x: -4.007180337818152, y: -0.23586615066204236, z: -0.6520345774361179 },
      effetto: NULLO,
    },
  },
  {
    seed: 98,
    da: 223 / 240,
    fine: 4.04,
    pallone: {
      posizione: { x: -0.758042031718759, y: 2.6565366141590716, z: 0.06757182822256694 },
      velocita: { x: -2.663444334852544, y: -0.4072526495111409, z: -0.7001536215273528 },
      effetto: NULLO,
    },
  },
]

/** I comandi da cui venivano: arrivano ancora sulla traversa. */
const COMANDI_BLOCCATI: Caso[] = [
  { seed: 64, u: 0.11938560817940023, v: -0.6195986403421782, potenza: 0.3239363290480973 },
  { seed: 68, u: -0.2355516789180933, v: -0.3924534723593171, potenza: 0.6788156618731169 },
  { seed: 98, u: 0.037227035284613796, v: -0.5431101117949514, potenza: 0.4027716173803302 },
]

/** Generatore a seed fisso, solo per scegliere i casi di prova. */
function casuale(seed: number) {
  let a = seed
  return (min: number, max: number) => {
    a = (a * 48271) % 2147483647
    return min + ((max - min) * a) / 2147483647
  }
}

/** Colpi bassi e quasi centrali; restano solo quelli che toccano la porta sopra i 2,3 m. */
function mirati(): Caso[] {
  const tra = casuale(5)
  const casi: Caso[] = []
  for (let seed = 0; casi.length < 300; seed++) {
    const c = { ...puntoValido(tra(-0.5, 0.5), tra(-0.8, -0.3)), potenza: tra(0.1, 1), seed }
    const tiro = lancia(c)
    let istantanea = tiro.istantanea()
    while (istantanea.esito === null && istantanea.ultimoContatto !== 'palo') {
      tiro.passo()
      istantanea = tiro.istantanea()
    }
    if (istantanea.ultimoContatto === 'palo' && istantanea.pallone.posizione.y > 2.3) casi.push(c)
  }
  return casi
}

const lancia = ({ seed, ...comando }: Caso) => creaTiro(creaScenario('rigori', seed), comando)

// Misure scritte qui e non importate: asse dei pali a 3,72 m, asse della traversa a 2,50 m, contatto a 0,17 m.
function distanzaDallaPorta({ x, y, z }: Vec3): number {
  const palo = Math.hypot(Math.abs(x) - 3.72, Math.max(0, y - 2.5), z)
  const traversa = Math.hypot(Math.max(0, Math.abs(x) - 3.72), y - 2.5, z)
  return Math.min(palo, traversa)
}

/** Porta a termine il tiro e misura ciò che accade passo per passo. */
function osserva(tiro: Tiro) {
  let prima = tiro.istantanea()
  let fermi = 0
  const visto = { immobile: 0, aumento: -Infinity, contatti: 0, minima: Infinity }
  while (prima.esito === null) {
    tiro.passo()
    const dopo = tiro.istantanea()
    const [a, b] = [prima.pallone, dopo.pallone]
    // Lo spostamento, non la velocità: nel difetto la velocità restava 1,85 m/s.
    const spostamento = Math.hypot(b.posizione.x - a.posizione.x, b.posizione.y - a.posizione.y, b.posizione.z - a.posizione.z)
    fermi = spostamento < 1e-6 && b.posizione.y > 0.11 + 1e-4 ? fermi + 1 : 0
    visto.immobile = Math.max(visto.immobile, fermi)
    const distanza = distanzaDallaPorta(b.posizione)
    visto.minima = Math.min(visto.minima, distanza)
    if (distanza < 0.17 + 1e-6) {
      const [ea, eb] = [a, b].map(({ posizione, velocita: v }) => (v.x ** 2 + v.y ** 2 + v.z ** 2) / 2 + 9.81 * posizione.y)
      visto.aumento = Math.max(visto.aumento, eb! - ea!)
      visto.contatti++
    }
    prima = dopo
  }
  return { ...visto, fine: prima }
}

describe('Appoggio su pali e traversa', () => {
  it.each(BLOCCATI)('S7.3 caso noto, seed $seed: scivola giù dalla traversa e finisce "Palo" prima di 5 s', ({ da, fine: attesa, pallone }) => {
    const { immobile, fine } = osserva(creaTiroDaPallone(pallone))
    expect(fine).toMatchObject({ esito: 'Palo', ultimoContatto: 'palo' })
    expect(da + fine.tempo).toBeCloseTo(attesa, 1)
    expect(da + fine.tempo).toBeLessThan(5)
    expect(immobile).toBeLessThanOrEqual(5)
  })

  it('S7.3 e S4.7 pallone che rotola dal palo alla traversa: non resta immobile sull\'incrocio', () => {
    // Restava fermo per 1167 passi: la spinta fuori dal palo lo lasciava dentro la traversa di 2,8e-7 m.
    const { immobile, aumento, contatti, minima, fine } = osserva(
      creaTiroDaPallone({
        posizione: { x: -3.777974057884421, y: 2.6614038731716576, z: -0.003079780377447605 },
        velocita: { x: 0.6043574493378401, y: 0.20429095020517707, z: -0.21404141886159778 },
        effetto: { x: 4.468950368463993, y: -7.209718134254217, z: 15.407989714294672 },
      }),
    )
    expect(contatti).toBeGreaterThan(0)
    expect(immobile).toBeLessThanOrEqual(5)
    expect(aumento).toBeLessThanOrEqual(1e-9)
    expect(minima).toBeGreaterThan(0.17 - 1e-6)
    expect(fine.esito).toBe('Palo')
    expect(fine.tempo).toBeLessThan(1)
  })

  it('S7.3 e S4.7 tiri mirati alla traversa: nessun pallone immobile in aria, nessuna energia in più', () => {
    for (const c of [...COMANDI_BLOCCATI, ...mirati()]) {
      const { immobile, aumento, contatti, minima } = osserva(lancia(c))
      const caso = JSON.stringify(c)
      expect(contatti, caso).toBeGreaterThan(0)
      expect(immobile, caso).toBeLessThanOrEqual(5)
      expect(aumento, caso).toBeLessThanOrEqual(1e-9)
      expect(minima, caso).toBeGreaterThan(0.17 - 1e-6)
    }
  })

  it('S7.3 e S4.7 palloni lenti lasciati cadere sulla traversa e sugli incroci', () => {
    const tra = casuale(9)
    let contatti = 0
    for (let i = 0; i < 1000; i++) {
      const posizione = { x: tra(-3.95, 3.95), y: tra(2.68, 2.8), z: tra(-0.1, 0.17) }
      const velocita = { x: tra(-2, 2), y: tra(-1, 1), z: tra(-1, 1) }
      const effetto = { x: tra(-40, 40), y: tra(-40, 40), z: tra(-40, 40) }
      const visto = osserva(creaTiroDaPallone({ posizione, velocita, effetto }))
      const caso = JSON.stringify({ posizione, velocita, effetto })
      contatti += visto.contatti
      expect(visto.immobile, caso).toBeLessThanOrEqual(5)
      expect(visto.aumento, caso).toBeLessThanOrEqual(1e-9)
      expect(visto.minima, caso).toBeGreaterThan(0.17 - 1e-6)
    }
    expect(contatti).toBeGreaterThan(1000)
  })
})

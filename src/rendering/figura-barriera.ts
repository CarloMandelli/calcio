import type { Vec3 } from '../comune/tipi'
import { GIOCATORI, LUCE, type Giocatore } from './aspetto-figure'
import { vesti, type Coppia, type PezzoIn, type PuntoCorpo, type Scheletro } from './figura-umana'

/** Altezza a cui si riferiscono le quote dello scheletro, in m. */
const ALTEZZA_BASE = 1.8

/** Un giocatore in attesa, con le mani unite davanti al bacino (design §4, "Figura dei giocatori"). */
export function scheletroGiocatore({ altezza, corpo }: Giocatore): Scheletro {
  const coppia = (quota: number, lato: number): Coppia<PuntoCorpo> => {
    const s = (quota * altezza) / ALTEZZA_BASE
    return [{ s, lato: -lato }, { s, lato }]
  }
  return {
    piedi: coppia(0, 0.125),
    ginocchia: coppia(0.48, 0.115),
    anche: coppia(0.88, 0.095),
    spalle: coppia(1.45, 0.198),
    gomiti: coppia(1.13, 0.225),
    mani: coppia(0.88, 0.035),
    // Larghezze e testa non cambiano con l'altezza
    testa: { s: altezza - corpo.testa.altezza / 2, lato: 0 },
    collo: { s: (1.5 * altezza) / ALTEZZA_BASE, lato: 0 },
    bracciaDavanti: true,
  }
}

/**
 * I pezzi di ogni giocatore nell'ordine di disegno, a partire dai piedi. La figura sta nel piano della barriera, che va dal
 * primo all'ultimo giocatore, e sale tutta insieme nel salto.
 */
export function figuraBarriera(piedi: readonly Vec3[]): PezzoIn<Vec3>[][] {
  const primo = piedi[0]!
  const ultimo = piedi.at(-1)!
  const larghezza = Math.hypot(ultimo.x - primo.x, ultimo.z - primo.z)
  const fianco = { x: (ultimo.x - primo.x) / larghezza, z: (ultimo.z - primo.z) / larghezza }

  return piedi.map((p, posto) => {
    const giocatore = GIOCATORI[posto]!
    const nelPiano = ({ s, lato }: PuntoCorpo): Vec3 => ({ x: p.x + lato * fianco.x, y: p.y + s, z: p.z + lato * fianco.z })
    return vesti(scheletroGiocatore(giocatore), giocatore.corpo, { s: LUCE.y, lato: LUCE.x }).map((pezzo) => ({
      ...pezzo,
      contorno: pezzo.contorno.map(nelPiano),
      ombra: pezzo.ombra && pezzo.ombra.map(nelPiano),
    }))
  })
}

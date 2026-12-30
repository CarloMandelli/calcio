import type { Vec3 } from '../comune/tipi'

export type ParteGiocatore = {
  nome: 'gambe' | 'pantaloncini' | 'busto' | 'testa' | 'mani' | 'linea'
  /** Contorno convesso, in m; una `linea` è solo un tratto chiaro tra due punti. */
  contorno: Vec3[]
}

/** Punto del corpo: altezza dai piedi e scostamento di lato, in m. */
type PuntoCorpo = { quota: number; lato: number }

// Misure di design §4, in m
const FINE_GAMBE = 0.54
const FINE_PANTALONCINI = 0.86
const FINE_BUSTO = 1.46
const META_GAMBE = 0.2
const META_PANTALONCINI = 0.22
const META_BUSTO = 0.25
const TESTA = { quota: 1.64, raggio: 0.16 }
const MANI = { quota: 0.84, raggio: 0.09 }
const SPALLA = { quota: 1.25, lato: 0.15 }

const LATI_CERCHIO = 32

/**
 * Parti di ogni giocatore nell'ordine di disegno, a partire dai piedi (design §4). La figura sta nel piano della
 * barriera, che va dal primo all'ultimo giocatore, e sale tutta insieme nel salto.
 */
export function figuraBarriera(piedi: readonly Vec3[]): ParteGiocatore[][] {
  const primo = piedi[0]!
  const ultimo = piedi.at(-1)!
  const larghezza = Math.hypot(ultimo.x - primo.x, ultimo.z - primo.z)
  const fianco = { x: (ultimo.x - primo.x) / larghezza, z: (ultimo.z - primo.z) / larghezza }

  return piedi.map((p) => {
    const parte = (nome: ParteGiocatore['nome'], punti: PuntoCorpo[]): ParteGiocatore => ({
      nome,
      contorno: punti.map(({ quota, lato }) => ({ x: p.x + lato * fianco.x, y: p.y + quota, z: p.z + lato * fianco.z })),
    })
    return [
      parte('gambe', fascia(0, FINE_GAMBE, META_GAMBE)),
      parte('linea', [{ quota: 0, lato: 0 }, { quota: FINE_GAMBE, lato: 0 }]),
      parte('pantaloncini', fascia(FINE_GAMBE, FINE_PANTALONCINI, META_PANTALONCINI)),
      parte('busto', fascia(FINE_PANTALONCINI, FINE_BUSTO, META_BUSTO)),
      ...[-1, 1].map((verso) =>
        parte('linea', [{ quota: SPALLA.quota, lato: verso * SPALLA.lato }, { quota: MANI.quota, lato: 0 }]),
      ),
      parte('testa', cerchio(TESTA)),
      parte('mani', cerchio(MANI)),
    ]
  })
}

function fascia(da: number, a: number, meta: number): PuntoCorpo[] {
  return [
    { quota: da, lato: -meta },
    { quota: a, lato: -meta },
    { quota: a, lato: meta },
    { quota: da, lato: meta },
  ]
}

function cerchio({ quota, raggio }: { quota: number; raggio: number }): PuntoCorpo[] {
  return Array.from({ length: LATI_CERCHIO }, (_, i) => {
    const angolo = (i / LATI_CERCHIO) * 2 * Math.PI
    return { quota: quota + raggio * Math.cos(angolo), lato: raggio * Math.sin(angolo) }
  })
}

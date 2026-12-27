import type { Vec3 } from '../comune/tipi'

/** Secondi di volo che la scia mostra (design §4). */
export const DURATA_SCIA = 0.4

/** Dove il pallone è passato e da quanti secondi. */
export type PuntoScia = { posizione: Vec3; eta: number }

export type Scia = {
  /** Fa passare il tempo: i punti troppo vecchi spariscono. */
  invecchia(secondi: number): void
  aggiungi(posizione: Vec3): void
  svuota(): void
  /** Dal più vecchio al più recente. */
  punti(): readonly PuntoScia[]
}

export function creaScia(): Scia {
  let punti: PuntoScia[] = []
  return {
    invecchia(secondi) {
      punti = punti.map((p) => ({ ...p, eta: p.eta + secondi })).filter((p) => p.eta < DURATA_SCIA)
    },
    aggiungi(posizione) {
      punti.push({ posizione, eta: 0 })
    },
    svuota() {
      punti = []
    },
    punti: () => punti,
  }
}

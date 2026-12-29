export type Vec3 = { x: number; y: number; z: number }

export type Modalita = 'rigori'

/** Punto di impatto in frazioni del raggio (u a destra, v in alto) e potenza 0-1. */
export type Comando = { u: number; v: number; potenza: number }

export type Esito = 'Gol' | 'Parata' | 'Palo' | 'Fuori'

/** Dov'è finito un tiro con esito "Fuori", visto da chi calcia. */
export type Uscita = 'sinistra' | 'destra' | 'sopra' | 'non-arrivato'

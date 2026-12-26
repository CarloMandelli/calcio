/** Tendenza del tiro descritta a parole (design §5): non promette il punto di arrivo. */
export function descriviEffetto(u: number, v: number): string {
  const direzione = u > 0.1 ? 'Va a sinistra' : u < -0.1 ? 'Va a destra' : 'Va al centro'
  const altezza = v > 0.2 ? 'raso' : v >= -0.2 ? 'basso' : v >= -0.5 ? 'medio' : 'alto'
  return `${direzione}, ${altezza}`
}

import { POTENZA_MINIMA } from '../simulazione/tiro'

/** Da 0 a 100%, in ms; altrettanto per tornare a 0. */
const DURATA_SALITA = 1200

/** Potenza 0-1 dopo `ms` di pressione: sale, scende e ricomincia (S3.1). */
export function potenzaDopo(ms: number): number {
  const nelCiclo = ms % (2 * DURATA_SALITA)
  return (nelCiclo <= DURATA_SALITA ? nelCiclo : 2 * DURATA_SALITA - nelCiclo) / DURATA_SALITA
}

/** Sotto la potenza minima il rilascio annulla il tiro (S3.3). */
export function siAnnulla(potenza: number): boolean {
  return potenza < POTENZA_MINIMA
}

/** Potenza da mostrare, 0-100: arrotondata, ma mai 10 quando il rilascio annullerebbe il tiro. */
export function percentuale(potenza: number): number {
  const intera = Math.round(potenza * 100)
  return siAnnulla(potenza) ? Math.min(intera, Math.round(POTENZA_MINIMA * 100) - 1) : intera
}

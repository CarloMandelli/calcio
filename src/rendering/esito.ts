import type { Esito, Uscita } from '../comune/tipi'

type Dettaglio = { frase: string; icona: string }

const TITOLI: Record<Esito, string> = { Gol: 'Gol!', Parata: 'Parata', Palo: 'Palo', Barriera: 'Barriera', Fuori: 'Fuori' }

/** Con "Parata", se il portiere ha trattenuto il pallone (S16.12). */
const FRASE_PRESA = 'Il portiere ha bloccato il pallone.'

/** Icone da 56 × 56, disegnate con il colore del testo (design §7). */
const DETTAGLI: Record<Exclude<Esito, 'Fuori'>, Dettaglio> = {
  Gol: {
    frase: 'Il pallone è in rete.',
    icona: '<path class="tratto" d="M9 45V13H47V45" /><circle cx="28" cy="34" r="9" />',
  },
  Parata: {
    frase: 'Il portiere ha deviato il pallone.',
    icona: `<path class="dita" d="M19 30V17M26 28V11M33 28V12M40 30V18M19 36L10 28" />
      <path d="M16 27H43V36Q43 42 38 42H21Q16 42 16 36ZM20 45H39V50H20Z" />`,
  },
  Palo: {
    frase: 'Il pallone ha colpito il palo o la traversa.',
    icona: '<path class="tratto" d="M13 48V13H48" /><path d="M36 20L22 36H31L27 50L43 31H33Z" />',
  },
  Barriera: {
    frase: 'La barriera ha deviato il pallone.',
    icona: `<circle cx="12" cy="15" r="5" /><circle cx="28" cy="15" r="5" /><circle cx="44" cy="15" r="5" />
      <path d="M6 23H18V48H6ZM22 23H34V48H22ZM38 23H50V48H38Z" />`,
  },
}

const FRECCIA_A_SINISTRA = '<path class="tratto" d="M25 42V20H49V42M12 47V16" /><path d="M12 7L21 20H3Z" />'

/** Frase e icona di "Fuori" (S7.8). */
const USCITE: Record<Uscita, Dettaglio> = {
  sinistra: { frase: 'A sinistra della porta.', icona: FRECCIA_A_SINISTRA },
  destra: { frase: 'A destra della porta.', icona: `<g transform="matrix(-1 0 0 1 56 0)">${FRECCIA_A_SINISTRA}</g>` },
  sopra: {
    frase: 'Sopra la traversa.',
    icona: '<path class="tratto" d="M12 50V33H44V50M28 27V15" /><path d="M28 5L37 18H19Z" />',
  },
  'non-arrivato': {
    frase: 'Non è arrivato alla porta.',
    icona: '<path class="tratto" d="M12 28V10H44V28" /><circle cx="28" cy="43" r="8" />',
  },
}

function dettaglio(esito: Esito, uscita: Uscita | null): Dettaglio {
  if (esito !== 'Fuori') return DETTAGLI[esito]
  if (uscita === null) throw new Error('Esito "Fuori" senza il lato di uscita')
  return USCITE[uscita]
}

/** Contenuto del riquadro dell'esito; vuoto prima dell'esito. `presa`: il portiere ha trattenuto il pallone. */
export function contenutoEsito(esito: Esito | null, uscita: Uscita | null, presa = false): string {
  if (esito === null) return ''
  const { frase, icona } = dettaglio(esito, uscita)
  return `<svg class="icona" viewBox="0 0 56 56" aria-hidden="true">${icona}</svg>
    <div><p class="titolo">${TITOLI[esito]}</p><p class="frase">${presa && esito === 'Parata' ? FRASE_PRESA : frase}</p></div>`
}

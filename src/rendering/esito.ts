import type { Esito } from '../comune/tipi'

/** Icone da 56 × 56, disegnate con il colore del testo (design §7). */
const ESITI: Record<Esito, { titolo: string; frase: string; icona: string }> = {
  Gol: {
    titolo: 'Gol!',
    frase: 'Il pallone è in rete.',
    icona: '<path class="tratto" d="M9 45V13H47V45" /><circle cx="28" cy="34" r="9" />',
  },
  Parata: {
    titolo: 'Parata',
    frase: 'Il portiere ha deviato il pallone.',
    icona: `<path class="dita" d="M19 30V17M26 28V11M33 28V12M40 30V18M19 36L10 28" />
      <path d="M16 27H43V36Q43 42 38 42H21Q16 42 16 36ZM20 45H39V50H20Z" />`,
  },
  Palo: {
    titolo: 'Palo',
    frase: 'Il pallone ha colpito il palo o la traversa.',
    icona: '<path class="tratto" d="M13 48V13H48" /><path d="M36 20L22 36H31L27 50L43 31H33Z" />',
  },
  Fuori: {
    titolo: 'Fuori',
    frase: 'Il pallone non è entrato in porta.',
    icona: '<path class="tratto" d="M25 42V20H49V42M12 47V16" /><path d="M12 7L21 20H3Z" />',
  },
}

/** Contenuto del riquadro dell'esito; vuoto prima dell'esito. */
export function contenutoEsito(esito: Esito | null): string {
  if (esito === null) return ''
  const { titolo, frase, icona } = ESITI[esito]
  return `<svg class="icona" viewBox="0 0 56 56" aria-hidden="true">${icona}</svg>
    <div><p class="titolo">${titolo}</p><p class="frase">${frase}</p></div>`
}

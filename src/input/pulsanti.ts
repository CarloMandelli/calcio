import type { Schermata } from '../comune/tipi'

/** Un tocco che comincia entro questo tempo dalla fine del precedente è il secondo di un doppio tocco, in ms. */
const DOPPIO_TOCCO = 300

/**
 * I comandi di schermate diverse stanno negli stessi punti dello schermo: un gesto iniziato in una schermata, compreso
 * il secondo tocco di un doppio tocco e quelli che lo seguono a raffica, non deve valere per l'altra. Un tocco isolato
 * vale invece da subito.
 * Dà la funzione che dice se il gesto in corso va ignorato dai comandi della schermata indicata.
 */
export function osservaScambio(contenitore: HTMLElement, visibile: () => Schermata): (schermata: Schermata) => boolean {
  let puntatore: number | null = null
  let gesto: { schermata: Schermata; valido: boolean } | null = null
  let fine = -Infinity

  const appenaFinito = () => performance.now() - fine < DOPPIO_TOCCO
  const termina = (e: PointerEvent) => {
    if (e.pointerId !== puntatore) return
    puntatore = null
    fine = performance.now()
  }

  // In cattura: il gesto è registrato prima che i comandi lo ricevano.
  contenitore.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return
      const schermata = visibile()
      // L'esclusione passa da un tocco al successivo finché non c'è una pausa
      const valido = gesto === null || !appenaFinito() || (gesto.valido && gesto.schermata === schermata)
      gesto = { schermata, valido }
      puntatore = e.pointerId
    },
    true,
  )
  window.addEventListener('pointerup', termina, true)
  window.addEventListener('pointercancel', termina, true)

  // Lontano da un tocco non si ignora nulla: tastiera e tecnologie assistive non passano da qui.
  return (schermata) => gesto !== null && appenaFinito() && !(gesto.valido && gesto.schermata === schermata)
}

/** Un pulsante che risponde a un tocco normale. */
export function collegaPulsante(pulsante: HTMLButtonElement, ignora: () => boolean, azione: () => void): void {
  pulsante.addEventListener('click', () => {
    if (!ignora()) azione()
  })
  // Come "Tira": un tocco senza effetto non toglie il focus al titolo della schermata appena comparsa
  pulsante.addEventListener('mousedown', (e) => {
    if (ignora()) e.preventDefault()
  })
  pulsante.addEventListener('contextmenu', (e) => e.preventDefault())
}

/**
 * Un tocco fuori dai pulsanti non toglie il focus (design §9): Chromium lo farebbe al `mousedown` che segue il tocco.
 * I pulsanti che ignorano un tocco ci pensano da sé.
 */
export function conservaFocus(contenitore: HTMLElement): void {
  contenitore.addEventListener('mousedown', (e) => {
    if (!(e.target as Element).closest('button')) e.preventDefault()
  })
}

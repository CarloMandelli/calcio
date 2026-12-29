/** Un tocco che comincia entro questo tempo dalla fine del precedente è il secondo di un doppio tocco, in ms. */
const DOPPIO_TOCCO = 300

export type Schermata = 'tiro' | 'fine'

/**
 * "Rigioca" e i comandi del tiro stanno negli stessi punti dello schermo: un gesto iniziato in una schermata, compreso
 * il secondo tocco di un doppio tocco, non deve valere per l'altra. Un tocco isolato vale invece da subito.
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
      gesto = { schermata, valido: gesto === null || gesto.schermata === schermata || !appenaFinito() }
      puntatore = e.pointerId
    },
    true,
  )
  window.addEventListener('pointerup', termina, true)
  window.addEventListener('pointercancel', termina, true)

  // Lontano da un tocco non si ignora nulla: tastiera e tecnologie assistive non passano da qui.
  return (schermata) => gesto !== null && appenaFinito() && !(gesto.valido && gesto.schermata === schermata)
}

export function collegaRigioca(pulsante: HTMLButtonElement, ignora: () => boolean, rigioca: () => void): void {
  pulsante.addEventListener('click', () => {
    if (!ignora()) rigioca()
  })
  pulsante.addEventListener('contextmenu', (e) => e.preventDefault())
}

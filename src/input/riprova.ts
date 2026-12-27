/** Un tocco che comincia entro questo tempo dalla fine del precedente è il secondo di un doppio tocco, in ms. */
const DOPPIO_TOCCO = 300

/**
 * "Tira" e "Riprova" si scambiano nello stesso rettangolo: un gesto iniziato su un pulsante, compreso il secondo
 * tocco di un doppio tocco, non deve valere per l'altro. Un tocco isolato vale invece da subito.
 * Dà la funzione che dice se il gesto in corso va ignorato dal pulsante indicato.
 */
export function osservaScambio(contenitore: HTMLElement, visibile: () => HTMLElement): (pulsante: HTMLElement) => boolean {
  let puntatore: number | null = null
  let gesto: { pulsante: HTMLElement; valido: boolean } | null = null
  let fine = -Infinity

  const appenaFinito = () => performance.now() - fine < DOPPIO_TOCCO
  const termina = (e: PointerEvent) => {
    if (e.pointerId !== puntatore) return
    puntatore = null
    fine = performance.now()
  }

  // In cattura: il gesto è registrato prima che i pulsanti lo ricevano.
  contenitore.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return
      const pulsante = visibile()
      gesto = { pulsante, valido: gesto === null || gesto.pulsante === pulsante || !appenaFinito() }
      puntatore = e.pointerId
    },
    true,
  )
  window.addEventListener('pointerup', termina, true)
  window.addEventListener('pointercancel', termina, true)

  // Lontano da un tocco non si ignora nulla: tastiera e tecnologie assistive non passano da qui.
  return (pulsante) => gesto !== null && appenaFinito() && !(gesto.valido && gesto.pulsante === pulsante)
}

export function collegaRiprova(pulsante: HTMLButtonElement, ignora: () => boolean, riprova: () => void): void {
  pulsante.addEventListener('click', () => {
    if (!ignora()) riprova()
  })
  pulsante.addEventListener('contextmenu', (e) => e.preventDefault())
}

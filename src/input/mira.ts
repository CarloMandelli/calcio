export type AzioniMira = {
  /** Punto toccato in frazioni del raggio, anche fuori dalla zona valida. */
  punta(u: number, v: number): void
  /** Il dito si è alzato o il sistema ha interrotto il gesto. */
  rilascia(): void
}

export type GestoMira = {
  /** Chiude il gesto in corso, se c'è: il punto resta l'ultimo scelto e il dito ancora appoggiato non conta più. */
  interrompi(): void
}

/** L'area di tocco è tutto il quadrato di `pallone`; il gesto continua anche se il dito ne esce. */
export function collegaMira(pallone: HTMLElement, ignora: () => boolean, { punta, rilascia }: AzioniMira): GestoMira {
  let puntatore: number | null = null

  const leggi = (e: PointerEvent) => {
    const { left, top, width, height } = pallone.getBoundingClientRect()
    punta((e.clientX - left - width / 2) / (width / 2), (top + height / 2 - e.clientY) / (height / 2))
  }
  const interrompi = () => {
    if (puntatore === null) return
    puntatore = null
    rilascia()
  }
  const termina = (e: PointerEvent) => {
    if (e.pointerId === puntatore) interrompi()
  }

  pallone.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || ignora()) return
    puntatore = e.pointerId
    leggi(e)
  })
  // Su window: il gesto si segue ovunque vada il dito, senza dipendere dalla cattura del puntatore.
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId === puntatore) leggi(e)
  })
  window.addEventListener('pointerup', termina)
  window.addEventListener('pointercancel', termina)
  pallone.addEventListener('contextmenu', (e) => e.preventDefault())

  return { interrompi }
}

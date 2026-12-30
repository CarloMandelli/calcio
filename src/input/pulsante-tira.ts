import { potenzaDopo } from '../gioco/potenza'

export type AzioniTira = {
  premi(): void
  /** Il dito si è mosso: `dentro` dice se è ancora sul pulsante. */
  sposta(dentro: boolean): void
  rilascia(potenza: number, dentro: boolean): void
  /** Il sistema ha interrotto il gesto o la pagina è stata nascosta. */
  interrompi(): void
}

export type CaricaTira = {
  /** Potenza in questo istante; 0 se il pulsante non è premuto. */
  potenza(): number
  /** Annulla la carica in corso, se c'è: il rilascio successivo non conta. */
  interrompi(): void
}

/** La potenza dipende dai tempi di pressione e rilascio, non dai fotogrammi disegnati. */
export function collegaTira(
  pulsante: HTMLButtonElement,
  ignora: () => boolean,
  { premi, sposta, rilascia, interrompi }: AzioniTira,
): CaricaTira {
  let pressione: { puntatore: number; inizio: number } | null = null

  const potenza = () => (pressione ? potenzaDopo(performance.now() - pressione.inizio) : 0)
  // Con il tocco il puntatore resta catturato: pointerleave non è affidabile, le coordinate sì.
  const eDentro = ({ clientX, clientY }: PointerEvent) => {
    const { left, right, top, bottom } = pulsante.getBoundingClientRect()
    return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom
  }
  const abbandona = () => {
    if (!pressione) return
    pressione = null
    interrompi()
  }

  pulsante.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || ignora()) return
    pressione = { puntatore: e.pointerId, inizio: performance.now() }
    premi()
  })
  // Un tocco senza effetto non sposta nemmeno il focus: Safari lo toglierebbe al pulsante
  pulsante.addEventListener('mousedown', (e) => {
    if (ignora()) e.preventDefault()
  })
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId === pressione?.puntatore) sposta(eDentro(e))
  })
  window.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pressione?.puntatore) return
    const finale = potenza()
    pressione = null
    rilascia(finale, eDentro(e))
  })
  window.addEventListener('pointercancel', (e) => {
    if (e.pointerId === pressione?.puntatore) abbandona()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) abbandona()
  })
  pulsante.addEventListener('contextmenu', (e) => e.preventDefault())

  return { potenza, interrompi: abbandona }
}

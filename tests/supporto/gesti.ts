import type { Page } from '@playwright/test'

export type PuntoSchermo = { x: number; y: number }

/** Un dito sul pallone da colpire: Playwright non ha un trascinamento a tocco comune ai due motori. */
export function dito(page: Page, puntatore = { pointerId: 7, isPrimary: true }) {
  const invia = (tipo: string, { x, y }: PuntoSchermo) =>
    page.locator('#pallone').dispatchEvent(tipo, { ...puntatore, pointerType: 'touch', clientX: x, clientY: y })
  return {
    appoggia: (p: PuntoSchermo) => invia('pointerdown', p),
    sposta: (p: PuntoSchermo) => invia('pointermove', p),
    alza: (p: PuntoSchermo) => invia('pointerup', p),
    interrompi: (p: PuntoSchermo) => invia('pointercancel', p),
  }
}

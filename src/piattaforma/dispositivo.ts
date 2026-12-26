export const LATO_CORTO_MASSIMO = 500

export type Dispositivo = {
  puntatoreTocco: boolean
  larghezzaSchermo: number
  altezzaSchermo: number
}

/** S9.1: puntatore principale a tocco e lato corto dello schermo entro 500 px CSS. */
export function eSmartphone(d: Dispositivo): boolean {
  return d.puntatoreTocco && Math.min(d.larghezzaSchermo, d.altezzaSchermo) <= LATO_CORTO_MASSIMO
}

export function leggiDispositivo(): Dispositivo {
  return {
    puntatoreTocco: window.matchMedia('(pointer: coarse)').matches,
    larghezzaSchermo: window.screen.width,
    altezzaSchermo: window.screen.height,
  }
}

import { describe, expect, it } from 'vitest'
import { eSmartphone } from '../../src/piattaforma/dispositivo'

describe('S9.1 riconoscimento dello smartphone', () => {
  it.each([
    { caso: 'telefono in verticale', tocco: true, l: 360, a: 640, atteso: true },
    { caso: 'telefono in orizzontale', tocco: true, l: 844, a: 390, atteso: true },
    { caso: 'lato corto 500', tocco: true, l: 500, a: 900, atteso: true },
    { caso: 'lato corto 501', tocco: true, l: 501, a: 900, atteso: false },
    { caso: 'lato corto 501 in orizzontale', tocco: true, l: 900, a: 501, atteso: false },
    { caso: 'tablet', tocco: true, l: 768, a: 1024, atteso: false },
    { caso: 'desktop', tocco: false, l: 1920, a: 1080, atteso: false },
    { caso: 'puntatore fine su schermo piccolo', tocco: false, l: 360, a: 640, atteso: false },
  ])('$caso: $atteso', ({ tocco, l, a, atteso }) => {
    expect(eSmartphone({ puntatoreTocco: tocco, larghezzaSchermo: l, altezzaSchermo: a })).toBe(atteso)
  })
})

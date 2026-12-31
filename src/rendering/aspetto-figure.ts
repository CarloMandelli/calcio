import type { Corporatura, Materiale } from './figura-umana'

/** Parte in luce e parte in ombra. */
export type Tinta = readonly [luce: string, ombra: string]
export type Divisa = Record<Exclude<Materiale, 'pelle' | 'capelli'>, Tinta>
export type Tinte = Record<Materiale, Tinta>

/** Da dove arriva la luce nel piano della figura: da sinistra e un po' dall'alto, come sui pali. */
export const LUCE = { x: -0.9, y: 0.44 }

// Misure e colori di design §4, "Aspetto delle figure". Le lunghezze sono in m
export const CORPO_PORTIERE: Corporatura = {
  testa: { altezza: 0.32, larghezza: 0.26 },
  taglio: 0.32,
  collo: 0.08,
  spalle: 0.25,
  vita: 0.22,
  fianchi: 0.23,
  braccio: { spalla: 0.075, gomito: 0.07, polso: 0.06 },
  manicaCorta: null,
  mano: 0.07,
  coscia: 0.125,
  ginocchio: 0.1,
  calzettone: { alto: 0.11, caviglia: 0.085 },
  scarpa: { altezza: 0.09, interno: 0.08, esterno: 0.09 },
}
/** Il guanto aperto, a braccia tese. */
export const GUANTO_TESO = 0.08

const CORPO_GIOCATORE: Omit<Corporatura, 'taglio'> = {
  testa: { altezza: 0.268, larghezza: 0.236 },
  collo: 0.08,
  spalle: 0.25,
  vita: 0.235,
  fianchi: 0.23,
  braccio: { spalla: 0.06, gomito: 0.056, polso: 0.05 },
  manicaCorta: { quota: 0.55, raggio: 0.077 },
  mano: 0.06,
  coscia: 0.125,
  ginocchio: 0.1,
  calzettone: { alto: 0.105, caviglia: 0.08 },
  scarpa: { altezza: 0.08, interno: 0.075, esterno: 0.085 },
}

const GIALLO: Tinta = ['#FFC53D', '#E0A21F']
const BLU: Tinta = ['#22354C', '#14202E']

export const TINTE_PORTIERE: Tinte = {
  maglia: GIALLO,
  calzettoni: GIALLO,
  pantaloncini: BLU,
  scarpe: ['#2B3A4B', '#1A2533'],
  guanti: ['#7DD3F5', '#66C4EA'],
  pelle: ['#FFD9B8', '#E3B08A'],
  capelli: ['#4A2E1C', '#33200F'],
}

const DIVISA_BARRIERA: Omit<Divisa, 'guanti'> = {
  maglia: BLU,
  calzettoni: BLU,
  pantaloncini: ['#566B80', '#43566A'],
  scarpe: ['#8C9BAB', '#6E7D8E'],
}

export type Giocatore = { altezza: number; corpo: Corporatura; tinte: Omit<Tinte, 'guanti'> }

const giocatore = (altezza: number, pelle: Tinta, capelli: Tinta, taglio: number): Giocatore => ({
  altezza,
  corpo: { ...CORPO_GIOCATORE, taglio },
  tinte: { ...DIVISA_BARRIERA, pelle, capelli },
})

/** Per posto, da sinistra: sempre gli stessi. Nelle barriere da tre manca l'ultimo. */
export const GIOCATORI: readonly [Giocatore, Giocatore, Giocatore, Giocatore] = [
  giocatore(1.8, ['#F0C3A0', '#D0A380'], ['#2A1D16', '#1A110C'], 0.32),
  giocatore(1.76, ['#FFD9B8', '#E3B08A'], ['#A87A3C', '#86602C'], 0.38),
  giocatore(1.79, ['#8A5A3C', '#6E452C'], ['#14100E', '#0A0807'], 0.26),
  giocatore(1.75, ['#D9A47C', '#B9855F'], ['#6B3F24', '#4E2C18'], 0.34),
]

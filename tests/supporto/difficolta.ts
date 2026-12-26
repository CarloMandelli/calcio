import type { Comando } from '../../src/comune/tipi'
import type { Scenario } from '../../src/simulazione/scenario'
import { prevediArrivoTiro, simulaTiro } from '../../src/simulazione/tiro'

/** Dice se il tiro con quel seed è gol. */
export type Tira = (seed: number) => boolean
/** Prepara una combinazione della griglia: qui si calcola una volta sola ciò che non dipende dal seed. */
export type Prepara = (c: Comando) => Tira

export type Migliore = {
  comando: Comando
  /** Gol sui seed della selezione. */
  gol: number
  /** Tiri simulati per trovarla. */
  simulazioni: number
}

const intervallo = (da: number, quanti: number) => Array.from({ length: quanti }, (_, i) => da + i)

/** Metodo di S8: selezione su 200 seed, seconda misura su altri 1000. */
export const SEED_SELEZIONE = intervallo(0, 200)
export const SEED_VERIFICA = intervallo(1000, 1000)
/** Seed provati su tutte le combinazioni per decidere da quali cominciare. */
const SEED_ORDINAMENTO = 10

/**
 * Tiri nello scenario dato, che può cambiare con il seed in tutto tranne che nella partenza.
 * Esempio per i rigori: `tiriIn((seed) => creaScenario('rigori', seed))`.
 */
export function tiriIn(scenarioDi: (seed: number) => Scenario): Prepara {
  const scenari = new Map<number, Scenario>()
  const riferimento = scenarioDi(0)
  const scenario = (seed: number) => {
    let s = scenari.get(seed)
    if (s === undefined) {
      s = scenarioDi(seed)
      const [a, b] = [s.partenza, riferimento.partenza]
      if (a.x !== b.x || a.y !== b.y || a.z !== b.z) throw new Error('La partenza deve essere la stessa per ogni seed')
      scenari.set(seed, s)
    }
    return s
  }
  return (c) => {
    const arrivoPrevisto = prevediArrivoTiro(riferimento, c)
    return (seed) => simulaTiro(scenario(seed), c, { portiere: true, arrivoPrevisto }).esito === 'Gol'
  }
}

export function contaGol(tira: Tira, seed: readonly number[]): number {
  return seed.reduce((gol, s) => gol + (tira(s) ? 1 : 0), 0)
}

/** Percentuale di gol di un comando sui 1000 seed della seconda misura. */
export function percentualeGol(prepara: Prepara, c: Comando, seed: readonly number[] = SEED_VERIFICA): number {
  return (100 * contaGol(prepara(c), seed)) / seed.length
}

/** Prova ogni combinazione su tutti i seed; a parità di gol vince la prima nell'ordine dato. */
export function migliorePerEsteso(prepara: Prepara, comandi: readonly Comando[], seed = SEED_SELEZIONE): Migliore {
  let migliore: { comando: Comando; gol: number } | null = null
  for (const comando of comandi) {
    const gol = contaGol(prepara(comando), seed)
    if (migliore === null || gol > migliore.gol) migliore = { comando, gol }
  }
  if (migliore === null) throw new Error('Nessuna combinazione da provare')
  return { ...migliore, simulazioni: comandi.length * seed.length }
}

/**
 * Stesso risultato di `migliorePerEsteso` con meno tiri: parte dalle combinazioni più promettenti e
 * abbandona quelle che non possono più vincere, nemmeno segnando sempre.
 */
export function miglioreConAbbandono(prepara: Prepara, comandi: readonly Comando[], seed = SEED_SELEZIONE): Migliore {
  const primi = seed.slice(0, SEED_ORDINAMENTO)
  const altri = seed.slice(SEED_ORDINAMENTO)
  let simulazioni = comandi.length * primi.length
  const candidati = comandi
    .map((comando, indice) => {
      const tira = prepara(comando)
      return { comando, indice, tira, gol: contaGol(tira, primi) }
    })
    .sort((a, b) => b.gol - a.gol || a.indice - b.indice)

  let migliore = candidati[0]
  if (migliore === undefined) throw new Error('Nessuna combinazione da provare')
  for (const s of altri) if (migliore.tira(s)) migliore.gol++
  simulazioni += altri.length

  for (const candidato of candidati.slice(1)) {
    // A pari gol vince chi viene prima nella griglia: chi viene dopo deve fare meglio.
    const daRaggiungere: number = migliore.gol + (candidato.indice < migliore.indice ? 0 : 1)
    let provati = 0
    while (provati < altri.length && candidato.gol + altri.length - provati >= daRaggiungere) {
      if (candidato.tira(altri[provati]!)) candidato.gol++
      provati++
    }
    simulazioni += provati
    if (provati === altri.length && candidato.gol >= daRaggiungere) migliore = candidato
  }
  return { comando: migliore.comando, gol: migliore.gol, simulazioni }
}

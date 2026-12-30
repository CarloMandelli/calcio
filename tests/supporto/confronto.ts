import { mescola } from '../../src/comune/casuale'
import type { Comando, Esito, Modalita, Uscita, Vec3 } from '../../src/comune/tipi'
import { creaScenario } from '../../src/simulazione/scenario'
import { creaTiro, type Istantanea } from '../../src/simulazione/tiro'

/**
 * Tiri registrati per confrontare la simulazione con quella della 1.0.1 (S12.2). `confronto-1.0.1.json` è stato
 * scritto una volta sola da questa funzione, eseguita sul codice della tag. Non si rigenera dal codice corrente: un cambio
 * voluto della simulazione richiede una decisione del product owner. Il file è nato così, dalla radice del progetto:
 *
 *   T=$(mktemp -d) && git archive v1.0.1 | tar -x -C "$T" && ln -s "$PWD/node_modules" "$T/node_modules"
 *   cp tests/supporto/confronto.ts "$T/tests/supporto/"
 *   (cd "$T" && npx vite build --ssr tests/supporto/confronto.ts --outDir traccia)
 *   node -e 'import(process.argv[1]).then((m) => console.log(m.scriviTraccia()))' "$T/traccia/confronto.js" \
 *     > tests/supporto/confronto-1.0.1.json
 */
export type TiroRegistrato = {
  modalita: Modalita
  seed: number
  comando: Comando
  esito: Esito
  uscita: Uscita | null
  /** Alla partenza, ogni 0,25 s e all'esito: tempo, pallone, estremi del corpo del portiere, piedi dei giocatori. */
  posizioni: number[][]
}

const PASSI_TRA_POSIZIONI = 60
const SEED = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const COMANDI: Comando[] = [
  { u: 0, v: 0, potenza: 0.3 },
  { u: 0, v: 0, potenza: 0.6 },
  { u: 0.4, v: 0.3, potenza: 0.5 },
  { u: -0.4, v: 0.3, potenza: 0.5 },
  { u: 0.3, v: -0.4, potenza: 0.4 },
  { u: -0.3, v: -0.5, potenza: 0.8 },
  { u: 0.74, v: 0, potenza: 0.8 },
  { u: -0.2, v: 0.6, potenza: 1 },
]

export function registraTiri(): TiroRegistrato[] {
  return (['rigori', 'punizioni'] as const).flatMap((modalita) =>
    SEED.flatMap((seed) => COMANDI.map((comando) => registraTiro(modalita, seed, comando))),
  )
}

/** Un tiro per riga. */
export function scriviTraccia(): string {
  return `[\n${registraTiri().map((t) => JSON.stringify(t)).join(',\n')}\n]`
}

function registraTiro(modalita: Modalita, seed: number, comando: Comando): TiroRegistrato {
  const tiro = creaTiro(creaScenario(modalita, mescola(seed, 0)), comando)
  let ora = tiro.istantanea()
  const posizioni = [numeri(ora)]
  for (let passi = 1; ora.esito === null; passi++) {
    tiro.passo()
    ora = tiro.istantanea()
    if (ora.esito !== null || passi % PASSI_TRA_POSIZIONI === 0) posizioni.push(numeri(ora))
  }
  return { modalita, seed, comando, esito: ora.esito, uscita: ora.uscita, posizioni }
}

function numeri({ tempo, pallone, portiere, barriera }: Istantanea): number[] {
  if (!portiere) throw new Error('Manca il portiere')
  const punti: Vec3[] = [pallone.posizione, portiere.capsula.da, portiere.capsula.a, ...(barriera ?? [])]
  return [tempo, ...punti.flatMap(({ x, y, z }) => [x, y, z])].map((n) => Math.round(n * 1e6) / 1e6)
}

import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const PROGETTO = fileURLToPath(new URL('../..', import.meta.url))
const VERSIONE = 'src/comune/versione.ts'
const legge = (file: string) => readFileSync(join(PROGETTO, file), 'utf8')

/**
 * Senza le variabili GIT_* ereditate, che porterebbero i comandi su un altro repository, e senza la configurazione di
 * chi esegue i test.
 */
const AMBIENTE: NodeJS.ProcessEnv = {
  ...Object.fromEntries(Object.entries(process.env).filter(([nome]) => !nome.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_EDITOR: 'true',
  GIT_AUTHOR_NAME: 'Prova',
  GIT_AUTHOR_EMAIL: 'prova@example.invalid',
  GIT_COMMITTER_NAME: 'Prova',
  GIT_COMMITTER_EMAIL: 'prova@example.invalid',
}

/** Cartella usa e getta: tutto ciò che segue lavora solo qui dentro. */
let cartella: string
beforeEach(() => {
  cartella = mkdtempSync(join(tmpdir(), 'calcio-versione-'))
})
afterEach(() => rmSync(cartella, { recursive: true, force: true, maxRetries: 3 }))

function lancia(comando: string, argomenti: string[], dove: string) {
  const { status, stdout, stderr, error } = spawnSync(comando, argomenti, { cwd: dove, env: AMBIENTE, encoding: 'utf8' })
  if (error) throw error
  return { codice: status, uscita: stdout + stderr, stdout }
}
const provaGit = (argomenti: string[], dove = cartella) => lancia('git', argomenti, dove)
/** Lancia git e pretende che riesca. */
function git(argomenti: string[], dove = cartella): string {
  const { codice, uscita, stdout } = provaGit(argomenti, dove)
  expect(codice, `git ${argomenti.join(' ')}\n${uscita}`).toBe(0)
  return stdout.trim()
}

function scrivi(file: string, testo: string, dove = cartella) {
  mkdirSync(dirname(join(dove, file)), { recursive: true })
  writeFileSync(join(dove, file), testo)
}
/** Il vero file della versione, con un altro numero: se cambia il formato, l'hook si ferma e i test falliscono. */
const conNumero = (numero: string) => legge(VERSIONE).replace(/\d+\.\d+\.\d+/, numero)
const numeroIn = (testo: string) => /'(.*)'/.exec(testo)?.[1]
const nelCommit = (dove = cartella) => numeroIn(git(['show', `HEAD:${VERSIONE}`], dove))
const nelFile = (dove = cartella) => numeroIn(readFileSync(join(dove, VERSIONE), 'utf8'))
const quantiCommit = () => Number(git(['rev-list', '--count', 'HEAD']))
const fileDelCommit = () => git(['show', '--name-only', '--format=', 'HEAD']).split('\n').filter(Boolean).sort()

/** Repository di prova con il vero hook del progetto. Il primo commit non lo esegue. */
function creaRepository(numero = '1.0.9') {
  git(['init', '-q', '-b', 'main'])
  git(['config', 'core.hooksPath', join(PROGETTO, '.githooks')])
  scrivi(VERSIONE, conNumero(numero))
  scrivi('src/gioco.ts', 'export const a = 1\n')
  scrivi('src/altro.ts', 'export const b = 1\n')
  scrivi('docs/spec.md', 'spec\n')
  scrivi('docs/schema.svg', '<svg/>\n')
  scrivi('README.md', 'leggimi\n')
  scrivi('.claude/agente.json', '{}\n')
  git(['add', '-A'])
  git(['commit', '-q', '--no-verify', '-m', 'base'])
}

/** Il commit è riuscito con questo numero, uguale nei file, e non lascia nulla in sospeso. */
function attesa(numero: string, commit = 2) {
  expect(quantiCommit()).toBe(commit)
  expect(nelCommit()).toBe(numero)
  expect(nelFile()).toBe(numero)
  expect(git(['status', '--porcelain'])).toBe('')
}

describe('S11.4 un commit con codice aumenta la patch', () => {
  beforeEach(() => creaRepository())

  it('da 1.0.9 passa a 1.0.10, nello stesso commit', () => {
    scrivi('src/gioco.ts', 'export const a = 2\n')
    git(['add', '-A'])
    const { codice, uscita } = provaGit(['commit', '-m', 'codice'])
    expect(codice, uscita).toBe(0)
    expect(uscita).toContain('Versione: 1.0.9 -> 1.0.10')
    attesa('1.0.10')
    expect(fileDelCommit()).toEqual([VERSIONE, 'src/gioco.ts'].sort())
    // Cambia solo il numero
    expect(readFileSync(join(cartella, VERSIONE), 'utf8')).toBe(conNumero('1.0.10'))
  })

  const CASI: [string, () => void][] = [
    ['file nuovo, con spazi nel nome', () => scrivi('src/file nuovo.ts', 'x\n')],
    ['file fuori da src', () => scrivi('package.json', '{}\n')],
    ['file cancellato', () => rmSync(join(cartella, 'src/altro.ts'))],
    ['permessi cambiati', () => chmodSync(join(cartella, 'src/altro.ts'), 0o755)],
    ['codice e documenti insieme', () => (scrivi('src/gioco.ts', 'x\n'), scrivi('docs/spec.md', 'x\n'))],
    ['file spostato dal codice ai documenti', () => renameSync(join(cartella, 'src/altro.ts'), join(cartella, 'docs/altro.ts'))],
    ['file spostato dai documenti al codice', () => renameSync(join(cartella, 'docs/schema.svg'), join(cartella, 'src/schema.svg'))],
  ]
  it.each(CASI)('%s', (_, modifica) => {
    modifica()
    git(['add', '-A'])
    git(['commit', '-m', 'codice'])
    attesa('1.0.10')
  })

  it('git commit -a', () => {
    scrivi('src/gioco.ts', 'x\n')
    git(['commit', '-a', '-m', 'codice'])
    attesa('1.0.10')
  })

  it('da una sottocartella', () => {
    scrivi('src/gioco.ts', 'x\n')
    git(['add', 'gioco.ts'], join(cartella, 'src'))
    git(['commit', '-m', 'codice'], join(cartella, 'src'))
    attesa('1.0.10')
  })

  it('in un worktree, senza toccare la cartella principale', () => {
    const altra = join(cartella, 'altra')
    git(['worktree', 'add', '-q', '-b', 'ramo', altra])
    scrivi('src/gioco.ts', 'x\n', altra)
    git(['add', '-A'], altra)
    git(['commit', '-m', 'codice'], altra)
    expect([nelCommit(altra), nelFile(altra)]).toEqual(['1.0.10', '1.0.10'])
    expect([nelCommit(), nelFile()]).toEqual(['1.0.9', '1.0.9'])
  })

  it('--amend con altro codice aumenta di nuovo', () => {
    scrivi('src/gioco.ts', 'x\n')
    git(['commit', '-a', '-m', 'codice'])
    scrivi('src/altro.ts', 'x\n')
    git(['add', '-A'])
    git(['commit', '--amend', '--no-edit'])
    attesa('1.0.11')
  })
})

describe('S11.5 senza codice la versione non cambia', () => {
  beforeEach(() => creaRepository())

  it.each(['docs/spec.md', 'docs/schema.svg', 'docs/a/b/c.txt', 'README.md', 'src/note.md', '.claude/agente.json', '.claude/a/b.sh'])(
    'solo %s',
    (file) => {
      scrivi(file, 'nuovo\n')
      git(['add', '-A'])
      git(['commit', '-m', 'documenti'])
      attesa('1.0.9')
      expect(fileDelCommit()).toEqual([file])
    },
  )

  it('codice modificato ma non aggiunto: resta fuori dal commit e com\'era', () => {
    scrivi('docs/spec.md', 'nuovo\n')
    scrivi('src/gioco.ts', 'in sospeso\n')
    git(['add', 'docs'])
    git(['commit', '-m', 'documenti'])
    expect([nelCommit(), nelFile()]).toEqual(['1.0.9', '1.0.9'])
    expect(fileDelCommit()).toEqual(['docs/spec.md'])
    expect(git(['status', '--porcelain'])).toBe('M src/gioco.ts')
    expect(readFileSync(join(cartella, 'src/gioco.ts'), 'utf8')).toBe('in sospeso\n')
  })

  it('git commit <file> con soli documenti', () => {
    scrivi('docs/spec.md', 'nuovo\n')
    git(['commit', '-m', 'documenti', 'docs/spec.md'])
    attesa('1.0.9')
  })

  it('commit vuoto', () => {
    git(['commit', '--allow-empty', '-m', 'vuoto'])
    attesa('1.0.9')
  })

  it('--amend del solo messaggio', () => {
    scrivi('src/gioco.ts', 'x\n')
    git(['commit', '-a', '-m', 'codice'])
    git(['commit', '--amend', '-m', 'altro messaggio'])
    attesa('1.0.10')
  })
})

describe('S11.6 maggiore e minore si cambiano solo a mano', () => {
  it.each([
    ['1.0.0', '1.0.1'],
    ['1.0.99', '1.0.100'],
    ['1.9.9', '1.9.10'],
    ['12.34.56', '12.34.57'],
  ])('da %s a %s', (prima, dopo) => {
    creaRepository(prima)
    scrivi('src/gioco.ts', 'x\n')
    git(['commit', '-a', '-m', 'codice'])
    attesa(dopo)
  })

  it('dopo una modifica a mano si riparte dal numero scritto', () => {
    creaRepository('1.0.9')
    scrivi(VERSIONE, conNumero('1.1.0'))
    git(['add', '-A'])
    git(['commit', '-m', 'minore'])
    attesa('1.1.1')
    scrivi('src/gioco.ts', 'x\n')
    git(['commit', '-a', '-m', 'codice'])
    attesa('1.1.2', 3)
  })
})

describe('commit fermati o annullati', () => {
  beforeEach(() => creaRepository())

  it('git commit <file> con codice: fermato, nulla cambia', () => {
    scrivi('src/gioco.ts', 'x\n')
    const { codice, uscita } = provaGit(['commit', '-m', 'codice', 'src/gioco.ts'])
    expect(codice).not.toBe(0)
    expect(uscita).toContain('git add')
    expect([quantiCommit(), nelCommit(), nelFile()]).toEqual([1, '1.0.9', '1.0.9'])
    expect(git(['status', '--porcelain'])).toBe('M src/gioco.ts')
  })

  it('versione con modifiche non aggiunte: fermato, niente entra di nascosto', () => {
    scrivi('src/gioco.ts', 'x\n')
    git(['add', '-A'])
    scrivi(VERSIONE, conNumero('2.0.0'))
    const { codice, uscita } = provaGit(['commit', '-m', 'codice'])
    expect(codice).not.toBe(0)
    expect(uscita).toContain(`${VERSIONE} ha modifiche non aggiunte`)
    expect([quantiCommit(), nelCommit(), nelFile()]).toEqual([1, '1.0.9', '2.0.0'])
    expect(git(['diff', '--cached', '--name-only'])).toBe('src/gioco.ts')
  })

  it('riga della versione non riconosciuta: fermato', () => {
    scrivi(VERSIONE, 'export const VERSIONE = "1.0.9"\n')
    git(['add', '-A'])
    const { codice, uscita } = provaGit(['commit', '-m', 'codice'])
    expect(codice).not.toBe(0)
    expect(uscita).toContain('manca la riga')
    expect(quantiCommit()).toBe(1)
  })

  it('messaggio vuoto: il numero resta aumentato e il tentativo dopo ne salta uno', () => {
    scrivi('src/gioco.ts', 'x\n')
    git(['add', '-A'])
    // L'editor finto lascia il messaggio vuoto
    expect(provaGit(['commit']).codice).not.toBe(0)
    expect([quantiCommit(), nelFile()]).toEqual([1, '1.0.10'])
    git(['commit', '-m', 'codice'])
    attesa('1.0.11')
  })

  it('messaggio vuoto con -a: senza -a il tentativo dopo è fermato, con -a riesce', () => {
    scrivi('src/gioco.ts', 'x\n')
    expect(provaGit(['commit', '-a']).codice).not.toBe(0)
    expect([quantiCommit(), nelFile()]).toEqual([1, '1.0.10'])
    git(['add', 'src/gioco.ts'])
    expect(provaGit(['commit', '-m', 'codice']).codice).not.toBe(0)
    git(['commit', '-a', '-m', 'codice'])
    attesa('1.0.11')
  })
})

it('i percorsi esclusi dall\'hook sono quelli di paths-ignore, in entrambi gli elenchi', () => {
  const elenchi = [...legge('.github/workflows/deploy.yml').matchAll(/paths-ignore: \[(.*)\]/g)].map((m) =>
    [...m[1]!.matchAll(/'([^']+)'/g)].map((p) => p[1]!).sort(),
  )
  const esclusi = [...legge('.githooks/pre-commit').matchAll(/':\(exclude,glob\)([^']+)'/g)].map((m) => m[1]!).sort()
  expect(esclusi.length).toBeGreaterThan(0)
  expect(elenchi).toEqual([esclusi, esclusi])
})

describe('S11.3 il numero sta in un solo punto', () => {
  it('package.json e package-lock.json non dichiarano una versione del gioco', () => {
    const blocco = JSON.parse(legge('package-lock.json'))
    for (const dati of [JSON.parse(legge('package.json')), blocco, blocco.packages['']]) {
      expect(dati.name).toBe('calcio')
      expect(dati).not.toHaveProperty('version')
    }
  })
})

describe('lo script prepare attiva l\'hook', () => {
  const prepara = (dove: string) => lancia('sh', ['-c', JSON.parse(legge('package.json')).scripts.prepare], dove)
  const percorsoHook = (dove: string) => provaGit(['config', '--local', '--get', 'core.hooksPath'], dove).stdout.trim()

  it('in un repository', () => {
    git(['init', '-q'])
    expect(prepara(cartella).codice).toBe(0)
    expect(percorsoHook(cartella)).toBe('.githooks')
  })

  it('in un worktree, dove .git è un file', () => {
    creaRepository()
    git(['config', '--unset', 'core.hooksPath'])
    const altra = join(cartella, 'altra')
    git(['worktree', 'add', '-q', '-b', 'ramo', altra])
    expect(prepara(altra).codice).toBe(0)
    expect(percorsoHook(altra)).toBe('.githooks')
  })

  it('fuori da un repository termina con 0 e non crea nulla', () => {
    expect(prepara(cartella).codice).toBe(0)
    expect(existsSync(join(cartella, '.git'))).toBe(false)
  })

  it('in una cartella dentro un altro repository termina con 0 e non lo cambia', () => {
    git(['init', '-q'])
    const prima = readFileSync(join(cartella, '.git/config'), 'utf8')
    const interna = join(cartella, 'interna')
    mkdirSync(interna)
    expect(prepara(interna).codice).toBe(0)
    expect(readFileSync(join(cartella, '.git/config'), 'utf8')).toBe(prima)
  })
})

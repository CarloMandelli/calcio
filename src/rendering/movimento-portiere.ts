import {
  ABBASSAMENTO,
  ALTEZZA_CENTRO,
  ALTEZZA_MINIMA_ESTREMI,
  BASE_AL_CENTRO,
  CIMA_AL_CENTRO,
  CORPO_DAVANTI,
  CORPO_DAVANTI_TESO,
  CORPO_DIETRO,
  RAGGIO_AL_CENTRO,
  RAGGIO_CORPO,
} from '../avversari/parametri'
import { fineTuffo, portiereAl, type PianoPortiere, type Portiere } from '../avversari/portiere'
import type { Vec3 } from '../comune/tipi'
import { modulo, prodottoScalare } from '../comune/vettori'
import { DT, LARGHEZZA_PORTA, RAGGIO_PALLONE, VELOCITA_FERMO } from '../fisica/costanti'
import type { Svolgimento } from '../simulazione/svolgimento'
import type { ContattoAvvenuto } from '../simulazione/tiro'
import { GAMBE_RACCOLTE, maniLungoIlCorpo, misuraFigura, type PuntoFigura } from './figura-portiere'
import { spinto } from './fine-tiro'
import { DURATA_MOVIMENTO } from './rete'

/**
 * Il portiere disegnato dopo lo stacco dalla simulazione (S16): cade, trattiene il pallone, si rialza. La simulazione è
 * già conclusa e qui si legge soltanto. Tutto è in formule chiuse nel tempo, quindi non dipende dal ritmo dei fotogrammi.
 * L'aspetto sta altrove: qui si decide solo che cosa fa, in `PortiereMostrato`.
 */
export type PortiereMostrato = Portiere & {
  /** Gambe piegate di chi si rialza, da 0 a 1. */
  raccolta: number
  /** Busto piegato in avanti di chi raccoglie da terra, da 0 a 1; mai insieme a `raccolta`. */
  chinato: number
  /** Dove stanno le mani, nel piano della porta; null: lungo il corpo, secondo `posa`. */
  mani: readonly [PuntoFigura, PuntoFigura] | null
  /** Di quanto può sporgere ogni gomito dalla retta tra spalla e mano, in m; con 0 il braccio è diritto. */
  gomiti: readonly [number, number]
  /** Le braccia passano davanti al busto. */
  bracciaDavanti: boolean
}

export type Presa = {
  /** Istante del tocco che la decide. */
  tempo: number
  /** Si china e prende il pallone da terra. */
  raccoglie: boolean
  /** Il pallone si è fermato addosso a lui, invece di essere bloccato al primo tocco. */
  fermato: boolean
}

/** Ogni tempo è in secondi dalla partenza del tiro. */
export type MovimentoPortiere = {
  /** Da qui il portiere disegnato non è più quello simulato. */
  stacco: number
  presa: Presa | null
  /** null se non cade. */
  aTerra: number | null
  /** null se non cade o se resta a terra. */
  inizioRialzata: number | null
  /** Da qui portiere e pallone tenuto sono fermi. */
  fine: number
  /** Quando compare l'esito: dopo una presa appena il pallone è bloccato, altrimenti alla fine della simulazione. */
  esito: number
  /** Quanto il corpo che cade spinge dentro la porta un pallone quasi fermo, dopo un gol: da passare a `creaFineTiro`. */
  spinta: number
  /** Prima dello stacco è quello simulato. */
  portiere(t: number): PortiereMostrato
  /** Centro del pallone tenuto; null se segue la simulazione. */
  pallone(t: number): Vec3 | null
}

/** Quando il portiere blocca il pallone (S16.6). Velocità in m/s, lunghezze in m. */
export const LIMITI = {
  velocitaLento: 15,
  velocitaCentrale: 22,
  distanzaCentrale: 1,
  angoloGradi: 45,
  /** Pallone fermato: in pianta dal punto toccato e dal piano della porta. */
  distanzaFermato: 0.6,
  distanzaDallaPorta: 0.45,
} as const
/** Contatti più vicini di così, in s, sono un solo tocco. */
const STESSO_TOCCO = 0.1
/** Dopo la fine del tuffo il portiere può restare in aria al massimo per questi secondi (S16.1). */
const ATTESA_MASSIMA = 0.2
/** Sotto questa quota il pallone fermato da chi è rimasto al centro si prende chinandosi. */
const QUOTA_RACCOLTA = 0.9
/** Secondi dal tocco alla scritta (D54): un numero intero di passi. */
const SCRITTA = 84 * DT

// Caduta (design §4, "Caduta, presa e rialzata")
/** Un po' più della gravità vera: con quella, dopo "Barriera", S16.1 non ha margine. */
const GRAVITA_CADUTA = 11
/** Centro del corpo disteso. */
const QUOTA_A_TERRA = 0.2
/** Quanto può salire ancora oltre la fine prevista del tuffo. */
const SALITA_MASSIMA = 0.08
/** Quanto può salire se era già più in alto. */
const SALITA_MINIMA = 0.02
/** A terra entro questi secondi dall'esito: S16.1 ne concede 1,25. */
const A_TERRA_ENTRO = 1.24
/** Se l'esito compare all'inizio di un tuffo lungo e alto non basta: sale meno e cade più in fretta, fino a qui. */
const GRAVITA_IN_RITARDO = 12.5
const CADUTA_MINIMA = 0.12
/** In quanto tempo si ferma di lato, e quanto scivola al massimo a terra. */
const DURATA_FRENATA = 0.45
const SCIVOLATA = 0.45
const RIMBALZO = { velocita: 0.12, massimo: 0.06 }
/** Braccia tese in avanti a terra, come quota di `posa`: con mezza posa sono già sopra la testa. */
const POSA_A_TERRA = 0.5
const PAUSA = 0.15
const PALO = LARGHEZZA_PORTA / 2

// Rialzata
const RIALZATA = 0.7
const RIALZATA_MINIMA = 0.42
/** Entro quanti secondi dall'esito è in piedi: S16.17 ne concede 1,9. */
const IN_PIEDI_ENTRO = 1.8
/** Di quanto si sposta verso i piedi; senza spostarsi, se lì starebbe per passare un pallone lento. */
const PASSI_RIALZANDOSI = [0.35, 0] as const
/** Dove si appoggia la mano, oltre la spalla, e quanto può sporgere quel gomito. */
const APPOGGIO = { distanza: 0.2, quota: 0.08, gomito: 0.33 }

// Chi non cade
const IN_PIEDI = 0.4
const DISCESA_CHINATO = 0.25
const PAUSA_CHINATO = 0.05
const RISALITA_CHINATO = 0.5
/** Cima della capsula di chi è chinato: con il raggio fa 1,08 m. */
const CIMA_CHINATO = 0.88

// Pallone tenuto
/** Dove lo tiene, come quota dell'altezza. */
const PETTO = 0.62
const MANI_SUL_PALLONE = 0.3
/** Le mani prendono il pallone prima che cominci a spostarsi. */
const RITARDO_PALLONE = 0.05
const PORTA_AL_PETTO = 0.3
/** Chi raccoglie lo solleva dopo essersi chinato. */
const SOLLEVA = { inizio: 0.27, durata: 0.45 }
const DISTANZA_MANI = 0.12
const GOMITI_CON_IL_PALLONE = 0.16
/** Il pallone si schiaccia un po' sulla maglia: così il contatto si vede. */
const AFFONDA = 0.01
const ADERISCE = 0.08

type Caduta = {
  gravita: number
  /** Quota della corsa di lato, da 0 a 1. */
  corsa: number
  /** Le braccia restano tese in avanti, se il palo lo permette; altrimenti si raccolgono lungo il corpo. */
  tese: boolean
}
/** Modi di cadere, dal preferito. Gli altri servono solo a non finire sul pallone. */
const CADUTE: readonly [Caduta, ...Caduta[]] = [
  { gravita: GRAVITA_CADUTA, corsa: 1, tese: true },
  { gravita: GRAVITA_CADUTA, corsa: 0.12, tese: true },
  { gravita: GRAVITA_CADUTA, corsa: 1, tese: false },
  { gravita: GRAVITA_CADUTA, corsa: 0.5, tese: false },
  { gravita: GRAVITA_CADUTA, corsa: 0.12, tese: false },
  // Un pallone lento appena oltre la linea ha così il tempo di allontanarsi
  { gravita: 7.2, corsa: 0.12, tese: false },
]
/** In quanto tempo, almeno, le braccia si raccolgono, in s: più in fretta le mani supererebbero 0,25 m in 1/60 s (S16.2). */
const RACCOGLIE_LE_BRACCIA = 0.36
/** Per ciascuno, a che passo si prova ad aspettare ancora in aria per non cadere sul pallone, in s. */
const PASSO_ATTESA = 0.05
/** Il pallone può entrare nel corpo di 2 cm (S16.9): qui si tiene un margine. */
const TOLLERANZA_URTO = 0.015
/** Dopo un gol sono ammessi, di rado, 10 cm: un pallone quasi fermo sulla linea a volte non si evita nemmeno così. */
const TOLLERANZA_DOPO_UN_GOL = 0.09
/** Di quanto, in quei casi, il corpo spinge il pallone più dentro la porta, in m: basta il primo valore sufficiente. */
const SPINTE = [0.05, 0.1, 0.15, 0.2, 0.25]

/** Posizione e postura: da qui si ricava la stessa capsula della simulazione. */
type Corpo = {
  /** Centro del corpo. */
  x: number
  y: number
  /** Rispetto alla verticale, positivo verso destra. */
  angolo: number
  posa: number
  preparazione: number
  raccolta: number
  chinato: number
}

/** Un movimento dopo lo stacco: i tempi si contano da lì. */
type Moto = { corpo(t: number): Corpo; aTerra: number | null; inizioRialzata: number | null; fine: number }

const limita = (valore: number, minimo: number, massimo: number) => Math.min(massimo, Math.max(minimo, valore))
const mescola = (a: number, b: number, w: number) => a + (b - a) * w
/** Da 0 a 1, con velocità nulla ai due estremi. */
const liscia = (u: number) => {
  const q = limita(u, 0, 1)
  return q * q * (3 - 2 * q)
}

/** Secondi in cui si smaltisce una velocità che va dalla parte sbagliata. */
const SMALTIMENTO = 0.1

/**
 * Va da `da`, con velocità iniziale `v`, ad `a` in `durata` secondi al massimo e lì si ferma, senza superarlo: se la
 * velocità lo porterebbe oltre, ci arriva prima.
 */
export function raggiungi(da: number, v: number, a: number, durata: number, t: number): number {
  if (t <= 0) return da
  const distanza = a - da
  const verso = v * distanza > 0 ? Math.min(durata, (3 * distanza) / v) : 0
  if (verso < SMALTIMENTO) {
    // Quasi arrivato, o lanciato dalla parte opposta
    const breve = Math.min(durata, SMALTIMENTO)
    const u = Math.min(1, t / breve)
    return da + v * breve * u * (1 - u) ** 2 + distanza * liscia(t / durata)
  }
  if (t >= verso) return a
  const u = t / verso
  return da + v * verso * u * (1 - u) ** 2 + distanza * liscia(u)
}

/** Quando il disegno si stacca dalla simulazione e se il portiere trattiene il pallone. null a porta vuota. */
export function classifica({ finale, contatti, piano }: Svolgimento): { stacco: number; presa: Presa | null } | null {
  if (!piano) return null
  const fine = fineTuffo(piano)
  const suoi = contatti.filter(({ tipo }) => tipo === 'portiere')
  // Con più tocchi vale l'ultimo che può aspettare in aria
  const utili = suoi.filter(({ tempo }) => tempo <= fine + ATTESA_MASSIMA)
  const [primo, ultimo] = [utili[0], utili.at(-1)]
  if (!primo || !ultimo) {
    // Se l'esito arriva prima del tuffo il portiere non si tuffa
    return { stacco: finale.tempo < piano.inizioTuffo ? finale.tempo : fine, presa: null }
  }
  // "Parata" anche oltre la linea, sopra o di fianco alla porta: lì il pallone non si può tenere
  if (finale.esito === 'Parata' && finale.pallone.posizione.z > -RAGGIO_PALLONE) {
    const soloUnTocco = contatti.every(
      ({ tipo, tempo }) => tempo <= primo.tempo || (tipo === 'portiere' && tempo - primo.tempo < STESSO_TOCCO),
    )
    const modo = soloUnTocco ? blocca(primo, piano) : null
    if (modo) return { stacco: primo.tempo, presa: { tempo: primo.tempo, raccoglie: modo === 'raccolta', fermato: false } }
    if (contatti.every(({ tipo, tempo }) => tipo === 'portiere' || tempo < ultimo.tempo) && fermato(ultimo, finale.pallone)) {
      const raccoglie = piano.zona === 'centro' && ultimo.dopo.posizione.y < QUOTA_RACCOLTA
      return { stacco: ultimo.tempo, presa: { tempo: ultimo.tempo, raccoglie, fermato: true } }
    }
  }
  return { stacco: ultimo.tempo, presa: null }
}

/** Pallone bloccato al tocco: come, o null se è troppo veloce, di striscio o sulla parte sbagliata del corpo. */
function blocca({ tempo, prima, dopo }: ContattoAvvenuto, piano: PianoPortiere): 'braccia' | 'raccolta' | null {
  const portiere = portiereAl(piano, tempo)
  const { posizione: q } = dopo
  const velocita = modulo(prima.velocita)
  const centrale = velocita <= LIMITI.velocitaCentrale && Math.abs(q.x - portiere.centro.x) <= LIMITI.distanzaCentrale
  if (velocita > LIMITI.velocitaLento && !centrale) return null

  const normale = dallAsse(portiere, q)
  const coseno = -prodottoScalare(prima.velocita, normale) / (velocita * modulo(normale))
  if (coseno < Math.cos((LIMITI.angoloGradi * Math.PI) / 180)) return null

  // Le parti di design §4: gambe e pantaloncini fino a 0,43 H, il busto fino a 0,29 m dalla cima della testa
  const { asse, base, altezza } = misuraFigura(portiere)
  const quota = (q.x - base.x) * asse.x + (q.y - base.y) * asse.y
  if (quota < 0.43 * altezza - 0.14 * portiere.preparazione) return piano.zona === 'centro' ? 'raccolta' : null
  return quota >= altezza - 0.29 && quota < altezza ? null : 'braccia'
}

/** Il pallone si è fermato vicino a dove il portiere lo ha toccato: l'altezza non conta (D56). */
function fermato({ dopo: { posizione: p } }: ContattoAvvenuto, { posizione: q, velocita }: Svolgimento['finale']['pallone']): boolean {
  return (
    modulo(velocita) < VELOCITA_FERMO &&
    q.z < LIMITI.distanzaDallaPorta &&
    Math.hypot(q.x - p.x, q.z - p.z) < LIMITI.distanzaFermato
  )
}

/** Dal punto più vicino dell'asse della capsula a `q`. */
function dallAsse({ capsula: { da, a } }: Pick<Portiere, 'capsula'>, q: Vec3): Vec3 {
  const [dx, dy] = [a.x - da.x, a.y - da.y]
  const k = limita(((q.x - da.x) * dx + (q.y - da.y) * dy) / (dx * dx + dy * dy), 0, 1)
  return { x: q.x - da.x - k * dx, y: q.y - da.y - k * dy, z: q.z - da.z }
}

/**
 * Il movimento del portiere per un tiro già svolto. `palloneDopo` è dove va il pallone `t` secondi dopo la fine della
 * simulazione, se non è tenuto. Con `ridotto` cade allo stesso modo ma resta a terra (D50). null a porta vuota.
 */
export function creaMovimentoPortiere(
  sv: Svolgimento,
  { ridotto }: { ridotto: boolean },
  palloneDopo: (t: number) => Vec3,
): MovimentoPortiere | null {
  const { piano } = sv
  const scelta = classifica(sv)
  if (!piano || !scelta) return null
  const { stacco, presa } = scelta
  const esito = presa ? Math.min(sv.finale.tempo, presa.tempo + SCRITTA) : sv.finale.tempo
  const cadeDa = (istante: number, caduta: Caduta, passo: number, fermo: boolean) =>
    distacco(piano, istante, { ...caduta, passo, presa, ridotto: fermo, esito: esito - istante })
  const primo = cadeDa(stacco, CADUTE[0], PASSI_RIALZANDOSI[0], ridotto)
  if (presa || primo.moto.aTerra === null) return { ...completa(sv, presa, esito, primo), spinta: 0 }

  // Cadendo o rialzandosi finirebbe sul pallone? Si provano gli altri modi: aspetta un po' in aria, poi cade quasi in
  // verticale, infine raccoglie le braccia. Conta anche il movimento ridotto, che così si stacca sempre allo stesso istante
  const attesaMassima = Math.max(0, fineTuffo(piano) + ATTESA_MASSIMA - stacco)
  const attese = [0, 1, 2, 3, 4].map((n) => n * PASSO_ATTESA).filter((attesa) => attesa < attesaMassima)
  const ostacoli = palloneVicino(sv, stacco, palloneDopo)
  function* prove() {
    for (const caduta of CADUTE) {
      for (const attesa of [...attese, attesaMassima]) {
        const inPiedi = PASSI_RIALZANDOSI.map((passo) => cadeDa(stacco + attesa, caduta, passo, false))
        const siRialza = primoLibero(inPiedi, (d) => urtoMassimo(d, ostacoli)).scelto
        yield { siRialza, resta: cadeDa(stacco + attesa, caduta, 0, true) }
      }
    }
  }
  const urtoDi = ({ siRialza, resta }: { siRialza: Distacco; resta: Distacco }, passaggi: readonly Passaggio[]) =>
    Math.max(urtoMassimo(siRialza, passaggi), urtoMassimo(resta, passaggi))
  const { scelto, urto } = primoLibero(prove(), (d) => urtoDi(d, ostacoli))

  let spinta = 0
  if (sv.finale.esito === 'Gol' && urto > TOLLERANZA_DOPO_UN_GOL) {
    const conSpinta = (s: number) => palloneVicino(sv, stacco, (t) => spinto(palloneDopo(t), s, t))
    spinta = SPINTE.find((s) => urtoDi(scelto, conSpinta(s)) <= TOLLERANZA_DOPO_UN_GOL) ?? 0
  }
  return { ...completa(sv, presa, esito, ridotto ? scelto.resta : scelto.siRialza), spinta }
}

/** Il primo candidato con un urto tollerato o, se nessuno lo è, quello con l'urto minore. */
function primoLibero<T>(candidati: Iterable<T>, urtoDi: (candidato: T) => number): { scelto: T; urto: number } {
  let migliore: { scelto: T; urto: number } | null = null
  for (const scelto of candidati) {
    const urto = urtoDi(scelto)
    if (!migliore || urto < migliore.urto) migliore = { scelto, urto }
    if (urto <= TOLLERANZA_URTO) break
  }
  if (!migliore) throw new Error('Nessun modo di cadere da provare')
  return migliore
}

/** Un modo di staccarsi dalla simulazione: il moto del corpo, senza le braccia. */
type Distacco = { piano: PianoPortiere; istante: number; moto: Moto; corpo0: Corpo; senzaBraccia(c: Corpo): SenzaBraccia }

type Scelte = Caduta & {
  /** Spostamento nel rialzarsi, in m. */
  passo: number
  presa: Presa | null
  ridotto: boolean
  /** Secondi dallo stacco all'esito; negativi se l'esito è già comparso. */
  esito: number
}

function distacco(piano: PianoPortiere, istante: number, scelte: Scelte): Distacco {
  const alCentro = piano.zona === 'centro'
  const corpo0 = corpoSimulato(piano, istante)
  const v = velocita(corpoSimulato(piano, istante - DT), corpo0)
  const inVolo = !alCentro && istante > piano.inizioTuffo
  return {
    piano,
    istante,
    moto: inVolo ? caduta(corpo0, v, piano, scelte) : restaInPiedi(corpo0, v, scelte.presa?.raccoglie ?? false),
    corpo0,
    senzaBraccia: (c) => ({ ...daCorpo(c, alCentro), raccolta: c.raccolta, chinato: c.chinato }),
  }
}

type Passaggio = { t: number; q: Vec3 }

/** Dov'è il pallone, dallo stacco in poi, quando può toccare il portiere. */
function palloneVicino({ percorso, finale }: Svolgimento, stacco: number, palloneDopo: (t: number) => Vec3): Passaggio[] {
  const passaggi: Passaggio[] = []
  const aggiungi = (t: number, q: Vec3) => {
    if (Math.abs(q.z) <= RAGGIO_CORPO + RAGGIO_PALLONE) passaggi.push({ t, q })
  }
  for (let i = Math.ceil(stacco / DT); i < percorso.length; i++) aggiungi(i * DT, percorso[i]!)
  for (let t = 0; t <= DURATA_MOVIMENTO; t += 1 / 60) aggiungi(finale.tempo + t, palloneDopo(t))
  return passaggi
}

/**
 * Di quanto, al massimo, il pallone entra nel corpo disegnato, oltre a quanto già vi entra al primo passaggio. Chi aspetta
 * intanto segue ancora la simulazione, che dopo l'esito non vede più il pallone.
 */
function urtoMassimo({ piano, istante, moto, senzaBraccia }: Distacco, passaggi: readonly Passaggio[]): number {
  let iniziale: number | null = null
  let massimo = 0
  for (const { t, q } of passaggi) {
    const portiere = t < istante ? portiereAl(piano, t) : senzaBraccia(moto.corpo(t - istante))
    const urto = portiere.capsula.raggio + RAGGIO_PALLONE - modulo(dallAsse(portiere, q))
    // Nella simulazione il portiere in moto può coprire il pallone per un passo
    iniziale ??= Math.max(0, urto)
    massimo = Math.max(massimo, urto - iniziale)
  }
  return massimo
}

/** Aggiunge al moto del corpo le braccia e il pallone tenuto. */
function completa(sv: Svolgimento, presa: Presa | null, esito: number, d: Distacco): Omit<MovimentoPortiere, 'spinta'> {
  const { piano, istante: stacco, moto, corpo0, senzaBraccia } = d
  const { inizioRialzata } = moto
  const tocco = presa && sv.contatti.find(({ tipo, tempo }) => tipo === 'portiere' && tempo === presa.tempo)
  const pallone = tocco ? palloneTenuto(tocco.dopo.posizione, (t) => senzaBraccia(moto.corpo(t)), presa.raccoglie) : null
  const durataMani = presa?.raccoglie ? DISCESA_CHINATO : MANI_SUL_PALLONE

  const mostrato = (t: number): PortiereMostrato => {
    const corpo = moto.corpo(t)
    const base = senzaBraccia(corpo)
    if (pallone) {
      // Le mani partono da dov'erano al tocco: con la posa di allora
      const libere = maniLungoIlCorpo(senzaBraccia({ ...corpo, posa: corpo0.posa }))
      return { ...base, ...maniSulPallone(base, libere, pallone(t), liscia(t / durataMani)) }
    }
    if (inizioRialzata === null || t <= inizioRialzata) return { ...base, ...LUNGO_IL_CORPO }
    const u = Math.min(1, (t - inizioRialzata) / (moto.fine - inizioRialzata))
    return { ...base, ...maniInAppoggio(base, u, Math.sign(piano.inclinazione)) }
  }
  return {
    stacco,
    presa,
    aTerra: moto.aTerra === null ? null : stacco + moto.aTerra,
    inizioRialzata: inizioRialzata === null ? null : stacco + inizioRialzata,
    // Chi resta a terra può essere fermo prima di avere il pallone al petto
    fine: stacco + Math.max(moto.fine, pallone && !presa?.raccoglie ? RITARDO_PALLONE + PORTA_AL_PETTO : 0),
    esito,
    portiere: (t) => (t < stacco ? { ...portiereAl(piano, t), raccolta: 0, chinato: 0, ...LUNGO_IL_CORPO } : mostrato(t - stacco)),
    pallone: (t) => (pallone && t >= stacco ? pallone(t - stacco) : null),
  }
}

const LUNGO_IL_CORPO = { mani: null, gomiti: [0, 0], bracciaDavanti: false } as const

function corpoSimulato(piano: PianoPortiere, t: number): Corpo {
  const { centro: { x, y }, posa, preparazione } = portiereAl(piano, t)
  return { x, y, angolo: piano.inclinazione * posa, posa, preparazione, raccolta: 0, chinato: 0 }
}

/** Cambio al secondo tra due passi vicini. */
function velocita(prima: Corpo, dopo: Corpo): Corpo {
  const v = { ...dopo }
  for (const k of Object.keys(v) as (keyof Corpo)[]) v[k] = (dopo[k] - prima[k]) / DT
  return v
}

/** La capsula di `portiereAl` per la stessa postura; in più le gambe si raccolgono e chi è al centro si china. */
function daCorpo({ x, y, angolo, posa, preparazione: q, raccolta, chinato }: Corpo, alCentro: boolean): Portiere {
  const centro = { x, y, z: 0 }
  const abbassamento = ABBASSAMENTO * q
  if (alCentro) {
    const cima = mescola(ALTEZZA_CENTRO + CORPO_DAVANTI, CIMA_AL_CENTRO, posa) - 2 * abbassamento
    return {
      centro,
      capsula: {
        da: { x, y: mescola(ALTEZZA_CENTRO - CORPO_DIETRO, BASE_AL_CENTRO, posa), z: 0 },
        a: { x, y: mescola(cima, CIMA_CHINATO, chinato), z: 0 },
        raggio: mescola(RAGGIO_CORPO, RAGGIO_AL_CENTRO, posa),
      },
      posa,
      preparazione: q,
    }
  }
  const lungoIlCorpo = (d: number): Vec3 => ({
    x: x + d * Math.sin(angolo),
    y: Math.max(ALTEZZA_MINIMA_ESTREMI, y + d * Math.cos(angolo)),
    z: 0,
  })
  return {
    centro,
    capsula: {
      da: lungoIlCorpo(-(CORPO_DIETRO - abbassamento - GAMBE_RACCOLTE * raccolta)),
      a: lungoIlCorpo(davanti(posa) - abbassamento),
      raggio: RAGGIO_CORPO,
    },
    posa,
    preparazione: q,
  }
}

/** Dal centro del corpo all'estremo verso le mani. */
const davanti = (posa: number) => mescola(CORPO_DAVANTI, CORPO_DAVANTI_TESO, posa)

/** Chi è rimasto al centro, o non si era ancora tuffato, abbassa le braccia; se raccoglie da terra intanto si china. */
function restaInPiedi(s0: Corpo, v: Corpo, raccoglie: boolean): Moto {
  const durata = raccoglie ? DISCESA_CHINATO : IN_PIEDI
  const su = (t: number) => liscia((t - DISCESA_CHINATO - PAUSA_CHINATO) / (RISALITA_CHINATO - PAUSA_CHINATO))
  return {
    aTerra: null,
    inizioRialzata: null,
    fine: raccoglie ? DISCESA_CHINATO + RISALITA_CHINATO : IN_PIEDI,
    corpo: (t) => ({
      // Si ferma dov'è, smaltendo la velocità
      x: raggiungi(s0.x, v.x, s0.x, SMALTIMENTO, t),
      y: raggiungi(s0.y, v.y, ALTEZZA_CENTRO, durata, t),
      angolo: 0,
      posa: limita(raggiungi(s0.posa, v.posa, 0, durata, t), 0, 1),
      preparazione: limita(raggiungi(s0.preparazione, v.preparazione, 0, durata, t), 0, 1),
      raccolta: 0,
      chinato: raccoglie ? liscia(t / DISCESA_CHINATO) * (1 - su(t)) : 0,
    }),
  }
}

/** Chi è in volo prosegue, cade su un fianco, si ferma e si rialza. */
function caduta(s0: Corpo, v: Corpo, piano: PianoPortiere, { gravita, passo, presa, corsa, tese, ridotto, esito }: Scelte): Moto {
  const verso = Math.sign(piano.inclinazione)

  // In verticale: rallenta fino in cima, se saliva, poi cade
  const sale = Math.max(0, v.y)
  const scende = Math.max(0, -v.y)
  const volo = (g: number, salitaMassima: number) => {
    const salita = Math.min((sale * sale) / (2 * g), salitaMassima)
    const durataSalita = sale > 0 ? (2 * salita) / sale : 0
    const cima = s0.y + salita
    const durataDiscesa = (Math.sqrt(scende * scende + 2 * g * Math.max(0, cima - QUOTA_A_TERRA)) - scende) / g
    return { g, durataSalita, cima, durataDiscesa, aTerra: Math.max(CADUTA_MINIMA, durataSalita + durataDiscesa) }
  }
  const normale = volo(gravita, Math.max(SALITA_MINIMA, piano.a.y + SALITA_MASSIMA - s0.y))
  const inTempo = normale.aTerra - esito <= A_TERRA_ENTRO
  const { g, durataSalita, cima, durataDiscesa, aTerra } = inTempo ? normale : volo(GRAVITA_IN_RITARDO, SALITA_MINIMA)
  const impatto = scende + g * durataDiscesa
  const rimbalzo = ridotto ? 0 : Math.min(RIMBALZO.massimo, (RIMBALZO.velocita * impatto) ** 2 / (2 * g))
  const durataRimbalzo = 2 * Math.sqrt((2 * rimbalzo) / g)

  // Di lato rallenta e si ferma. Le mani non passano il palo più che allo stacco: se serve le braccia si accorciano
  const mani = Math.abs(s0.x + davanti(s0.posa) * Math.sin(s0.angolo)) + RAGGIO_CORPO
  const bordo = Math.max(PALO, mani) - RAGGIO_CORPO
  const teso = CORPO_DAVANTI_TESO - CORPO_DAVANTI
  // 4 cm bastano perché, anche con le braccia tese, si fermi senza uno strappo
  const posaATerra = presa || !tese ? 0 : limita((bordo - CORPO_DAVANTI - verso * s0.x - 0.04) / teso, 0, POSA_A_TERRA)
  const spazio = Math.max(0.02, bordo - davanti(posaATerra) - verso * s0.x)
  const vx = Math.max(0, verso * v.x)
  let strada = 0
  let frenata = DURATA_FRENATA
  if (vx > 0.01) {
    // La frenata più lunga in cui, da terra in poi, scivola al massimo di `SCIVOLATA`
    const k = SCIVOLATA / vx
    const massima = Math.min(DURATA_FRENATA, aTerra + k + Math.sqrt(k * k + 2 * aTerra * k))
    strada = Math.min((vx * massima) / 2, spazio) * corsa
    frenata = (2 * strada) / vx
  }
  const xAl = (t: number) => {
    const u = Math.min(ridotto ? Math.min(t, aTerra) : t, frenata)
    return s0.x + verso * strada * (u / frenata) * (2 - u / frenata)
  }

  const durataBraccia = tese ? aTerra : Math.max(aTerra, RACCOGLIE_LE_BRACCIA)
  const inPiediEntro = esito + IN_PIEDI_ENTRO
  let durata = RIALZATA
  let inizio = aTerra + durataRimbalzo + PAUSA
  if (inizio + durata > inPiediEntro) {
    // Prima si accorcia la pausa, poi la rialzata
    inizio = limita(inPiediEntro - durata, aTerra + durataRimbalzo, inizio)
    durata = limita(inPiediEntro - inizio, RIALZATA_MINIMA, durata)
  }

  const cadendo = (t: number): Corpo => {
    const u = t - durataSalita
    const inAria = u < 0 ? s0.y + sale * t * (1 - t / (2 * durataSalita)) : cima - scende * u - (g * u * u) / 2
    const b = t - aTerra
    const salto = b > 0 && b < durataRimbalzo ? (g * b * (durataRimbalzo - b)) / 2 : 0
    return {
      x: xAl(t),
      y: (t < aTerra ? Math.max(QUOTA_A_TERRA, inAria) : QUOTA_A_TERRA) + salto,
      angolo: raggiungi(s0.angolo, v.angolo, (verso * Math.PI) / 2, aTerra, t),
      posa: limita(raggiungi(s0.posa, v.posa, posaATerra, durataBraccia, t), 0, 1),
      preparazione: limita(raggiungi(s0.preparazione, v.preparazione, 0, SMALTIMENTO, t), 0, 1),
      raccolta: 0,
      chinato: 0,
    }
  }
  const disteso = cadendo(inizio)
  const rialzandosi = (t: number): Corpo => {
    const u = Math.min(1, (t - inizio) / durata)
    const raccolta = liscia(u / 0.45) * (1 - liscia((u - 0.5) / 0.5))
    const dritto = liscia(u / 0.8)
    const angolo = verso * (Math.PI / 2) * (1 - dritto)
    const c = Math.cos(angolo)
    // I piedi restano a terra
    const sopraIPiedi = ALTEZZA_MINIMA_ESTREMI + CORPO_DIETRO - GAMBE_RACCOLTE * raccolta
    return {
      x: xAl(Infinity) - verso * passo * dritto,
      y: mescola(QUOTA_A_TERRA, sopraIPiedi, c),
      angolo,
      posa: disteso.posa * (1 - liscia(u / 0.4)),
      preparazione: 0,
      raccolta,
      chinato: 0,
    }
  }
  const entroIlPalo = (c: Corpo): Corpo => {
    const lungo = (bordo - verso * c.x) / Math.max(0.2, verso * Math.sin(c.angolo))
    return { ...c, posa: Math.max(0, Math.min(c.posa, (lungo - CORPO_DAVANTI) / teso)) }
  }
  return {
    aTerra,
    inizioRialzata: ridotto ? null : inizio,
    fine: ridotto ? durataBraccia : inizio + durata,
    corpo: (t) => entroIlPalo(ridotto || t < inizio ? cadendo(t) : rialzandosi(t)),
  }
}

/**
 * Il pallone tenuto, nel sistema del corpo: da dov'è stato toccato va lungo l'asse fino al petto e gira attorno all'asse
 * fino a stargli davanti, sempre a contatto.
 */
function palloneTenuto(tocco: Vec3, portiere: (t: number) => Portiere, raccoglie: boolean): (t: number) => Vec3 {
  const p0 = portiere(0)
  const m0 = misuraFigura(p0)
  const [dx, dy] = [tocco.x - m0.base.x, tocco.y - m0.base.y]
  const lungo0 = dx * m0.asse.x + dy * m0.asse.y
  const lato0 = dx * m0.asse.y - dy * m0.asse.x
  const giro0 = Math.atan2(lato0, tocco.z)
  const distacco0 = Math.hypot(lato0, tocco.z) - p0.capsula.raggio
  /** Le mani possono averlo preso oltre la punta delle dita. */
  const oltre0 = Math.max(0, lungo0 - (m0.lunghezza - p0.capsula.raggio))

  return (t) => {
    const p = portiere(t)
    const { asse, base, lunghezza, altezza } = misuraFigura(p)
    const { raggio } = p.capsula
    const alPetto = liscia((t - RITARDO_PALLONE) / PORTA_AL_PETTO)
    const sale = raccoglie ? liscia((t - SOLLEVA.inizio) / SOLLEVA.durata) : alPetto
    // Se le braccia si accorciano resta a portata di mani
    const lungo = Math.min(mescola(lungo0, PETTO * altezza, sale), lunghezza - raggio + oltre0 * (1 - alPetto))
    const giro = giro0 * (1 - liscia(t / PORTA_AL_PETTO))
    const distanza = raggio + mescola(distacco0, RAGGIO_PALLONE - AFFONDA, liscia(t / ADERISCE))
    const lato = distanza * Math.sin(giro)
    const q = {
      x: base.x + lungo * asse.x + lato * asse.y,
      y: Math.max(RAGGIO_PALLONE, base.y + lungo * asse.y - lato * asse.x),
      z: distanza * Math.cos(giro),
    }
    // Mai dentro il corpo, nemmeno mentre le braccia si accorciano: esce verso chi guarda
    const { x, y } = dallAsse(p, q)
    const fuori = Math.sqrt(Math.max(0, (raggio + RAGGIO_PALLONE - AFFONDA) ** 2 - x * x - y * y))
    return { ...q, z: Math.max(q.z, fuori) }
  }
}

type Braccia = Pick<PortiereMostrato, 'mani' | 'gomiti' | 'bracciaDavanti'>
type SenzaBraccia = Omit<PortiereMostrato, keyof Braccia>

const mescolaPunti = (a: PuntoFigura, b: PuntoFigura, w: number): PuntoFigura => ({ x: mescola(a.x, b.x, w), y: mescola(a.y, b.y, w) })

/** Le mani vanno da `libere` ai due lati del pallone, mentre `w` va da 0 a 1. */
function maniSulPallone(p: SenzaBraccia, libere: readonly [PuntoFigura, PuntoFigura], pallone: Vec3, w: number): Braccia {
  const { asse } = misuraFigura(p)
  const accanto = (lato: number): PuntoFigura => ({
    x: pallone.x + lato * DISTANZA_MANI * asse.y,
    y: Math.max(APPOGGIO.quota, pallone.y - lato * DISTANZA_MANI * asse.x),
  })
  const gomito = GOMITI_CON_IL_PALLONE * w
  return {
    mani: [mescolaPunti(libere[0], accanto(-1), w), mescolaPunti(libere[1], accanto(1), w)],
    gomiti: [gomito, gomito],
    // A metà del movimento, dove il cambio non si nota
    bracciaDavanti: w >= 0.5,
  }
}

/** Chi si rialza senza pallone appoggia a terra la mano dal lato in cui è caduto; `u` è la quota di rialzata, da 0 a 1. */
function maniInAppoggio(p: SenzaBraccia, u: number, verso: number): Braccia {
  const w = liscia(u / 0.25) * (1 - liscia((u - 0.5) / 0.35))
  const { asse, base, altezza } = misuraFigura(p)
  const [sinistra, destra] = maniLungoIlCorpo(p)
  const spalla = base.x + 0.8 * altezza * asse.x
  const appoggio = { x: spalla + verso * APPOGGIO.distanza, y: APPOGGIO.quota }
  const gomito = APPOGGIO.gomito * w
  return verso > 0
    ? { mani: [sinistra, mescolaPunti(destra, appoggio, w)], gomiti: [0, gomito], bracciaDavanti: false }
    : { mani: [mescolaPunti(sinistra, appoggio, w), destra], gomiti: [gomito, 0], bracciaDavanti: false }
}

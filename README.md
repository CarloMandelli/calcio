# Minigioco punizioni e rigori

Un gioco di calcio per il browser del telefono: cinque tiri a serie, rigori contro il portiere oppure punizioni con barriera e portiere.

**Si gioca qui: https://carlomandelli.github.io/calcio/**

Funziona solo su smartphone, in verticale. Su computer e tablet mostra l'invito ad aprirlo dal telefono.

**Come si gioca.** Tocca il pallone nel punto in cui vuoi colpirlo: da lì dipendono direzione, altezza ed effetto.
Poi tieni premuto "Tira" per caricare la potenza e rilascia per calciare; per annullare, rilascia fuori dal pulsante.

## Comandi
Serve Node 24. La prima volta: `npm ci` e, per i test nel browser, `npx playwright install chromium webkit`.

| Comando | Che cosa fa |
|---|---|
| `npm run dev` | Avvia il gioco in locale per lo sviluppo |
| `npm test` | Controllo dei tipi e unit test |
| `npm run test:e2e` | Prova il gioco in Chromium e WebKit, su una build fatta al momento |
| `npm run build` | Crea la versione da pubblicare in `dist/` |
| `npm run test:difficolta` | Misura a parte la difficoltà delle punizioni; serve solo se cambiano tiro, barriera o portiere |
| `npm run test:prese` | Misura a parte quante parate sono prese e i limiti del movimento del portiere su tutta la griglia dei tiri; serve se cambiano le regole della presa, il movimento o il tiro. Circa un quarto d'ora |
| `npm run test:tocco` | Misura a parte quante volte un pallone che passa accanto si sovrappone al disegno di portiere e barriera, su 40.000 tiri per modalità; serve se cambiano le figure, i loro movimenti o il tiro. Circa un minuto |
| `npm run test:fluidita` | Misura a parte la fluidità della scena, a confronto con la 1.0.1, e quanto lavora il processore mentre si mira; serve se cambia il disegno. Solo in locale, senza altri programmi al lavoro |

Per provare il sito pubblicato, con `main` in locale allo stesso commit pubblicato:

```
E2E_BASE_URL=https://carlomandelli.github.io/calcio/ npm run test:e2e
```

La barra finale dell'indirizzo è obbligatoria.

## Numero di versione
La schermata iniziale mostra la versione, nella forma maggiore.minore.patch: serve a controllare quale è stata pubblicata. Il numero sta solo in `src/comune/versione.ts`.

- `npm ci` o `npm install` attiva l'hook di git che aumenta la versione. Prima non è attivo, e nulla lo segnala.
- A ogni commit la patch aumenta da sola di 1, tranne nei commit di soli documenti (`docs/**`, `**/*.md`, `.claude/**`).
- Maggiore e minore si cambiano a mano in `src/comune/versione.ts`. Anche quel commit aumenta la patch: scrivendo `1.1.0` si ottiene `1.1.1`.
- `git commit <file>` con file di codice viene fermato: si usa `git add` e poi `git commit`.

## Preparazione (una volta)
1. Installa Claude Code, Node 24 e GitHub CLI.
2. Copia tutti i file (anche le cartelle nascoste `.claude` e `.github`) nel repository clonato, poi commit e push su `main`.
3. Autenticazione GitHub: si usa quella già presente sul computer, la stessa del progetto Torretta (account `CarloMandelli`). Non serve un nuovo login; per verificarla: `gh auth status`.
4. GitHub: Settings → Pages → Source: **GitHub Actions**.
5. Collega il Project al repository, con colonne Todo, In progress, Done.

## Avvio
Nella cartella del repository esegui `claude`, accetta la fiducia nella cartella e scrivi `/crea-gioco`.
Se si interrompe, rilancia lo stesso comando: riparte da `docs/state.md`.

## Quando ti chiama
Approvazione della specifica, prova del prototipo, cambi importanti, bug non risolto dopo 3 tentativi, permessi non previsti.

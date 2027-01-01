# Architettura, §9, contratto npm e versione

## 9. Contratto npm e pubblicazione

| Comando | Contenuto |
|---|---|
| `npm run dev` | `vite` |
| `npm test` | `tsc --noEmit && vitest run` |
| `npm run test:e2e` | `playwright test` |
| `npm run build` | `tsc --noEmit && vite build`, output in `dist/` |
| `npm run test:difficolta` | `vitest run --mode difficolta --reporter=verbose`, solo S8.5, a richiesta |
| `npm run test:prese` (#66) | `vitest run --mode prese --reporter=verbose`, S16.9 e S16.13 sulla griglia e S16.9 su 400.000 tiri per modalità; circa un quarto d'ora, a richiesta |
| `npm run test:tocco` (#59) | `vitest run --mode tocco --reporter=verbose`, S17.7 su 40.000 tiri per modalità, a richiesta |
| `npm run test:fluidita` (#60) | `playwright test --config playwright.fluidita.config.ts`: S12.7 con gol, presa, respinta e barriera, S15.19, a richiesta |
| `prepare` (S11) | attiva l'hook della versione; lo esegue npm da solo con `npm ci` e `npm install` |

- `base: '/calcio/'` in `vite.config.ts`, minuscolo come il repository. Le risorse si importano dal codice o usano `import.meta.env.BASE_URL`, mai percorsi che iniziano con `/`.
- Con `npm test` Vitest include solo `tests/unit/**/*.test.ts`, Playwright solo `tests/e2e`.

### Numero di versione (S11)
Prove del 2026-12-30 su macOS, git 2.54 e npm 11.21, in repository usa e getta: **[V]** in questa sezione si riferisce a quelle.

**Dove sta.** Solo in `src/comune/versione.ts`, un file di una riga: `export const VERSIONE = '1.0.0'`. `rendering/interfaccia.ts` lo importa e lo scrive in `#versione`, dentro `#scelta`: fuori dalla scelta è quindi già nascosto. L'aspetto è nel design. Il file contiene solo quella riga, così è raro avervi modifiche in sospeso.
- Il campo `version` si toglie da `package.json` e, **a mano**, dai due punti in testa a `package-lock.json` (radice e `packages[""]`): sarebbe un secondo numero, mai aggiornato. **[V]** `npm install` da solo ne lascia uno; tolti entrambi, `npm ci` funziona e `npm install` non li rimette. Un pacchetto `private` non ne ha bisogno.
- Scartati: `package.json`, perché a ogni commit andrebbe riscritto anche il lock e servirebbe passare il valore da Vite; `index.html`, perché il numero sarebbe fuori dai moduli e i test non potrebbero importarlo.

**Hook.** `.githooks/pre-commit`, eseguibile (modo `100755` in git), `sh` e strumenti di base:
```sh
#!/bin/sh
# Aumenta di 1 la patch (x.y.Z) a ogni commit, tranne quelli di soli documenti.
# I percorsi esclusi sono gli stessi di paths-ignore in .github/workflows/deploy.yml.
f=src/comune/versione.ts
git diff --cached --quiet -- . ':(exclude,glob)docs/**' ':(exclude,glob)**/*.md' ':(exclude,glob).claude/**' && exit 0

ferma() { echo "Commit fermato: $1" >&2; exit 1; }
case "$GIT_INDEX_FILE" in
  *next-index-*) ferma "con file di codice usa 'git add' e poi 'git commit', senza elencare i file." ;;
esac
git diff --quiet -- "$f" || ferma "$f ha modifiche non aggiunte: usa 'git add $f' oppure 'git restore $f'."
v=$(sed -n "s/^export const VERSIONE = '\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)'\$/\1/p" "$f")
[ -n "$v" ] || ferma "in $f manca la riga export const VERSIONE = 'x.y.z'."
n=$(echo "$v" | awk -F. '{print $1 "." $2 "." $3 + 1}')
sed -i.bak "s/^export const VERSIONE = '$v'/export const VERSIONE = '$n'/" "$f" && rm -f "$f.bak" && git add "$f" || exit 1
echo "Versione: $v -> $n"
```
A differenza dello script di partenza, se non può aumentare il numero ferma il commit invece di tacere. `sed -i.bak`, con il suffisso attaccato, vale per BSD e GNU: **[V]** su macOS; su Linux lo provano gli unit test in CI.

**Attivazione.** In `package.json`: `"prepare": "[ -e .git ] && git config core.hooksPath .githooks || true"`. npm lo esegue da solo con `npm ci` e `npm install`.
- **[V]** Dopo un clone, `npm ci` attiva l'hook. Fuori da un repository, in una cartella dentro un altro repository e senza `git` installato termina con 0 e non cambia nulla. `-e` e non `-d`, perché in un worktree `.git` è un file.
- Il percorso è relativo: ogni worktree usa il proprio `.githooks`, e su un ramo che non lo contiene l'hook non parte.
- Prima di `npm ci`, o con `--ignore-scripts`, l'hook non è attivo e nulla lo segnala. In CI l'attivazione è innocua: lì non si fanno commit.

**Comportamento [V].** Conta ciò che entra nel commit, confrontato con `HEAD`. I percorsi li valuta git, quindi nomi con spazi e file cancellati non richiedono codice.

| Caso | Effetto |
|---|---|
| Soli documenti, anche con codice modificato ma non aggiunto | invariata |
| File di codice aggiunto, modificato, cancellato o con permessi cambiati | +1 |
| File spostato tra codice e documenti, in entrambi i versi | +1 |
| Commit vuoto; `--amend` del solo messaggio | invariata |
| `--amend` con altro codice | +1 di nuovo: rispetto al commit precedente il salto è 2 |
| `git commit -a`, da una sottocartella, in un worktree | +1 |
| `git commit <file>` con soli documenti | invariata |
| `git commit <file>` con codice | fermato: git usa un indice provvisorio e quello vero resterebbe con il numero vecchio |
| `versione.ts` con modifiche non aggiunte, in un commit di codice | fermato, niente entra di nascosto |
| Commit annullato dopo l'hook (messaggio vuoto) | il numero resta aumentato nei file e il tentativo dopo ne salta uno; con `-a` bisogna ripetere `-a` o aggiungere `versione.ts` |

**Cambio a mano.** Si scrive il numero in `versione.ts` e si fa il commit: l'hook aumenta anche quello, da `1.1.0` scritto si ottiene `1.1.1`. Per avere esattamente `1.1.0` si usa `git commit --no-verify`, che salta l'hook.

**Rami paralleli.** L'hook non parte nei merge su GitHub, nei merge senza conflitti, nei rebase senza conflitti: il numero è quello che arriva dal ramo.
- Due rami che aumentano da soli danno un conflitto su una riga o, se sono arrivati allo **stesso** numero, nessun conflitto e due pubblicazioni con lo stesso numero. Con una card alla volta non succede.
- Regola: se `main` ha ricevuto codice dopo la nascita del ramo, prima di unire la PR si esegue nel ramo `git merge --no-commit main`, poi `git commit`. **[V]** Così l'hook parte e il numero supera quello di `main`. In caso di conflitto si tiene il numero più alto e si fa il commit. Niente rebase, che può lasciare numeri uguali.

**Partenza da 1.0.0 (S11.7).** Nel ramo della card si scrive `1.0.0`, si esegue `npm install`, che attiva l'hook, e solo dopo si fa il primo commit di codice, che contiene già `1.0.1`. **[V]** L'hook funziona anche nel commit che lo introduce. I commit successivi del ramo proseguono da lì, quindi il primo numero pubblicato può essere più alto (D36). Controllo: `git log -p --reverse -- src/comune/versione.ts` mostra `1.0.1` nel primo commit.

**Test.**
- S11.1 (E): `#versione` si controlla in `controllaScelta` di `s1-scelta.spec.ts`, che gira già all'avvio e dopo "Cambia modalità": testo `Versione ` più il numero nel codice, in forma `x.y.z`. A 360 × 640 e 390 × 844: tutto nello schermo, senza scorrimento e senza sovrapporsi a titolo e pulsanti (`boundingBox`).
- S11.2 (E): non visibile durante il tiro e a fine serie, con controlli in test esistenti ma **non** nella serie di rigori a 390 × 844 (vedi "E2E di serie intere"); `#versione` assente nell'invito, in `verificaInvito` di `s9-dispositivo.spec.ts`.
- S11.3 (E): il numero atteso è `VERSIONE`, importata da `src/`, mai un numero scritto nel test. Gli E2E usano la build e valgono anche sul sito pubblicato con `E2E_BASE_URL`. Dopo un rilascio il telefono può mostrare per circa 10 minuti la pagina in cache **[S]**: ricaricare prima di concludere che la versione è sbagliata.
- S11.4-S11.6 (U): `tests/unit/s11-versione.test.ts`, con i casi della tabella, il passaggio 1.0.9 → 1.0.10 e il cambio a mano. Ogni test crea un repository in `mkdtemp` sotto `os.tmpdir()`, lo cancella alla fine e vi imposta `core.hooksPath` al percorso **assoluto** di `.githooks` del progetto: prova l'hook vero, permesso di esecuzione compreso. Il file di prova parte dal vero `versione.ts` con il numero sostituito, così un cambio di formato fa fallire il test.
- Ambiente dei test: si tolgono **tutte** le variabili `GIT_*` ereditate e si impostano `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_EDITOR=true` e autore e committente finti. **[V]** Con `GIT_DIR` ereditata, `git init` nella cartella temporanea agisce sull'altro repository; tolta, no. Un solo aiuto lancia git, sempre con `cwd` nella cartella temporanea e questo ambiente.
- Altri due unit test: ogni percorso di `paths-ignore` in `deploy.yml`, in entrambi gli elenchi, compare nell'hook e viceversa; lo script `prepare`, letto da `package.json` ed eseguito in cartelle temporanee, attiva l'hook in un repository e termina con 0 senza effetti fuori e in una cartella dentro un altro repository.
- S11.7 e la seconda parte di S11.3 sono manuali.

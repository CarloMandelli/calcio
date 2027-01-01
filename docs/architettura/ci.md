# Architettura, §9, CI

### CI
Il workflow è `.github/workflows/deploy.yml`: undici job di prova in parallelo, `unit` e dieci E2E, poi `deploy`. Prima della #33 un job unico durava circa 13 minuti.

1. Job `unit`: `npm ci`, `npm test`, `npm run build` e, su `main`, caricamento di `dist` per Pages.
2. Dieci job `e2e`: Chromium in 2 parti, WebKit in 8. WebKit su Linux disegna senza scheda grafica ed è più lento. Ognuno gira nell'immagine ufficiale di Playwright, che contiene già i browser, ed esegue `npm run test:e2e -- --project=<browser> --shard=<parte>/<parti>`. Nella matrice devono esserci tutte le parti di ogni browser, altrimenti dei test non girano. `fail-fast: false`, così un errore non nasconde gli altri.
3. `timeout-minutes: 8` su tutti i job (#47): il doppio della durata normale del più lento. Prima dell'immagine di Playwright un'installazione lenta lo superava: vedi "Browser già pronti".
4. `deploy` richiede `unit` ed `e2e` insieme: nulla si pubblica se manca un pezzo.
5. `paths-ignore` su `push` e `pull_request` per `docs/**`, `**/*.md` e `.claude/**`: nessun test legge quei file. Se l'elenco cambia, cambia anche in `.githooks/pre-commit`.
6. `concurrency` per ramo, con `cancel-in-progress` solo sulle PR.

**Divisione di WebKit.** Obiettivo: nessun job oltre 5 minuti; il limite accettato è 6.

Playwright divide per **numero** di test, non per durata, e quelli lunghi sono vicini (`s3-tiro-limiti`, `s7-*`): parti uguali durerebbero tempi molto diversi. Prima della #37, con 3 parti uguali, il job più lento era arrivato a 376 s. I pesi stanno in un solo punto, nel passo che lancia i test:
```yaml
env:
  PWTEST_SHARD_WEIGHTS: ${{ matrix.browser == 'webkit' && '85:39:50:54:61:29:42:65' || '1:1' }}
```
Otto parti WebKit, in secondi, avvio del contenitore compreso **[CI35]**:

| Corsa, PR #71 | unit | Chromium 1/2 | 2/2 | WebKit 1/8 | 2/8 | 3/8 | 4/8 | 5/8 | 6/8 | 7/8 | 8/8 | Più lento, E2E |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1.0.19 | 309, un test oltre i 30 s | 166 | 229 | 181 | 258 | 187 | 227 | 217 | 183 | 226 | 214 | 258 |
| 1.0.20 | 255 | 192 | 188 | 227 | 215 | 168 | 183 | 220 | 214 | 187 | 205 | 227 |

Con sette parti il più lento era arrivato a 304 s e, ricalcolati i pesi, a 293 **[CI34]**: la somma delle durate era uguale nelle due corse, quindi altri pesi non bastavano e si è aggiunta l'ottava. Nella 1.0.20 sono stati alleggeriti gli unit test più lenti di figure e caduta.

- I pesi si sono ricalcolati nella #60, dove i test dell'erba avevano portato un job a 313 s, nella #62, nella #58, con la sesta parte (262 s la più lenta), nella #66, con la settima, e nella #59, con l'ottava.
- La stessa parte varia fino a 68 s tra due corse dello stesso commit (103 s nella #37): la macchina pesa più della divisione, quindi i pesi non si ritoccano per una corsa sola.
- **[V]** Con Playwright 1.66.1 le otto parti contengono tutti i test, 425 per motore dalla #59, senza doppioni. I pesi spostano solo i confini: pesi superati rendono la divisione meno equa ma non fanno saltare test. Se il loro numero non è quello delle parti, Playwright si ferma con un errore.
- `PWTEST_SHARD_WEIGHTS` non è documentata: va ricontrollata quando si aggiorna Playwright. Se sparisse, si torna a parti uguali. Scartato l'elenco dei file per job: un file nuovo dimenticato non girerebbe.
- **Quando ricalcolare i pesi:** se un job supera 4 min 30 s con un avvio normale, circa 30 s. Si prendono dai log le durate dei test nell'ordine dell'elenco (`--list`) e si scelgono i confini che danno somme simili; ogni peso è il numero di test della parte. Se nemmeno così si resta sotto 5 minuti, si aggiunge una parte. I pochi test delle rifiniture e della #17 non lo richiedono da soli.
- I job in più non costano: il repository è pubblico. Restano validi `npm test` e `npm run test:e2e` completi in locale.

**Browser già pronti (dalla #58).** Prima ogni job eseguiva `npx playwright install --with-deps webkit`: di solito 20-40 s, ma spesso si bloccava. Il 2026-12-30 tre job hanno superato gli 8 minuti: uno nella PR #65 (run 52818309597), due su `main` (run 52820929420), dove hanno annullato la pubblicazione della 1.0.7.

Era lento solo lo scaricamento dei pacchetti di sistema, 140 MB, non i browser.

**Rimedio: l'immagine ufficiale di Playwright**, che contiene browser e pacchetti di sistema e non usa quel server. È il modo descritto nella documentazione della 1.66 ("Via Containers"). Nel job `e2e`:
```yaml
container:
  image: mcr.microsoft.com/playwright:v1.66.1-resolute
  options: --user 1001 --ipc=host
```
e non c'è il passo `playwright install`. `unit` e `deploy` non cambiano.
- `resolute` è Ubuntu 26.04, lo stesso sistema delle macchine precedenti: i browser sono gli stessi. **[V]** L'immagine esiste ed è di 1,08 GB compressi, uguale per i due motori.
- `--user 1001` è l'utente dei job, come nella documentazione; `--ipc=host` serve a Chromium per non esaurire la memoria.
- La versione dell'immagine dev'essere quella di `@playwright/test`, altrimenti i browser non si trovano. Aggiornando Playwright si cambiano insieme: un commento nel workflow lo ricorda. Se si dimentica, i test falliscono subito, non passano per sbaglio.
- **[CI32]** Provato: avvio del contenitore in 20-33 s, tutti i test verdi con i caratteri dell'immagine. Il limite di 8 minuti resta.

Scartati: conservare in cache il browser, perché è la parte che dura 2 s e la documentazione lo sconsiglia: i pacchetti di sistema non si possono conservare così; un limite sul passo con nuovo tentativo, perché il server resta lento per molti minuti e il secondo tentativo userebbe lo stesso. Se l'immagine desse problemi, il ripiego è il limite di 3 minuti sul passo con un nuovo tentativo.

### Durata degli E2E lunghi
**[V]** Misure in CI su WebKit, 2026-12-29:
- **Worker.** Playwright ne usa due per job. La durata di un singolo test quasi raddoppia rispetto a un worker solo: 24 tiri a 60 fotogrammi al secondo passano da 49 a 90 s.
- **Macchina assegnata.** Lo stesso test, non modificato, è durato da 41,6 a 72 s; un altro da 14,2 a 30,4 s.
- **Effetto.** I 24 tiri in un test solo hanno superato tre volte il limite di 120 s. Divisi in quattro test da sei durano 16-32 s ciascuno.

Regola per le prossime card:
1. Una serie di tiri si divide in test indipendenti, al massimo sei tiri ciascuno, con seed e comandi propri. I controlli sull'insieme, come "almeno tre esiti diversi", devono valere in ogni gruppo.
2. In CI un test non supera un terzo del proprio limite di tempo. La durata si legge nel log, dove il reporter `list` la mostra per ogni test: quella in locale non basta.
3. Se la serie non si può dividere, perché ogni tiro parte da ciò che lascia il precedente, il limite è circa il doppio, o più, della durata peggiore vista in CI e un commento spiega il motivo.
4. Se un test supera il limite, prima si divide; alzare il limite è l'ultima scelta. Seed, comandi e tolleranze non si riducono per farlo passare.

**Esempio, "tre tiri di seguito" di `s7-esito` (#47).** Un test da sei tiri arrivava a 36,9 s, oltre un terzo del suo limite di 90. Ora sono quattro test da tre tiri, limite 60 s, al massimo 17,6 s in CI su WebKit. Il conteggio di ascoltatori ed elementi dopo "Rigioca" è in `s7-serie`.

### E2E di serie intere
Una serie sono cinque tiri che non si possono dividere (regola 3). A 60 fotogrammi al secondo su WebKit ha superato i 30 s in CI. Regole:
1. Un fotogramma ogni 50 ms, con `fotogrammiRadi` di `tests/supporto/serie.ts`, e `test.setTimeout(60_000)`. L'esito non cambia (S4.8). `finoAllUltimoEsito` e `finoAllaFine` fanno già entrambe le cose.
2. Una serie intera per test. In CI non deve superare 30 s, metà del limite; oltre, si tolgono controlli dal test, non si alza il limite. Dalla #17 la più lenta su WebKit è quella di **rigori a 390 × 844**: 26,9-30,5 s in tre corse, contro i 24,0-25,7 di quella di punizioni. Non c'è più margine: i 30,5 s si accettano perché il test si ferma solo a 60, ma a questa serie non si aggiungono altri controlli, e se torna sopra i 30 s se ne tolgono.
3. Si gioca una serie intera solo se serve la fine, il punteggio finale o il passaggio a un'altra serie. Per il resto bastano uno o due tiri.
4. Una serie intera non si ripete per ogni formato e ogni modalità: per le punizioni ne basta una completa, a 360 × 640. Le altre combinazioni si coprono con la scelta e un tiro.
5. I tempi a 60 fotogrammi al secondo (attesa di 2 s, movimento finale) si provano su un tiro solo, in `s7-esito` e `s7-fine-tiro`, senza `fotogrammiRadi`.

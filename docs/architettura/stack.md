# Architettura, §1, stack

## 1. Stack

Sito statico in TypeScript: DOM/CSS per i comandi, Canvas 2D per la scena, nessuna libreria nel gioco pubblicato.

| Pacchetto (tutti `devDependencies`) | Versione esatta | Perché |
|---|---|---|
| `typescript` | 7.1.2 | Tipi sulle interfacce tra moduli; si usa solo `tsc --noEmit` |
| `vite` | 8.4.6 | Server locale e build statica con percorso base |
| `vitest` | 5.1.2 | Unit test in Node, un worker per file, stessa configurazione di Vite |
| `@playwright/test` | 1.66.1 | Chromium e WebKit con tocco e orologio controllabile |
| `@types/node` | 24.19.5 | Tipi per configurazioni e test, allineati alla CI |

- `dependencies` resta vuoto. Versioni senza `^` o `~`, `save-exact=true` in `.npmrc`, `package-lock.json` nel repository, `"engines": { "node": ">=24" }`.
- **[V]** `npm ci`, `tsc`, Vitest e build funzionano con Node 26.15.0. `tsc`, Vitest e build funzionano anche con Node 24.24.0. `npm audit`: 0 vulnerabilità.
- Scartati: Three.js e Phaser (peso e funzioni superflue per una scena con un pallone e pochi personaggi), motori fisici (servono controllo fine e riproducibilità), framework UI (poche schermate).
- Obiettivo di peso: JavaScript entro 50 kB gzip. **[V]** Con la #47 sono 15,6 kB, più 2,7 kB di CSS.

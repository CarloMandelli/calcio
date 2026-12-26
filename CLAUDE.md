# Minigioco punizioni e rigori: regole comuni

Il brief è in `docs/brief.md`. Lingua di documenti, card e commenti: italiano.

## Fonti di verità
| File | Chi lo scrive |
|---|---|
| docs/spec.md (requisiti e criteri di accettazione) | product-owner |
| docs/decisioni.md (una riga per decisione: data, domanda, scelta, motivo) | product-owner |
| docs/architettura.md | architetto |
| docs/design.md | designer |
| docs/state.md (fase, card corrente, tentativi, blocchi) | orchestratore |
| Kanban GitHub (Issue + Project) | pianificatore; l'orchestratore sposta le card |

## Regole
- Ogni agente fa solo il proprio ruolo e scrive solo i propri file.
- Un agente non parla con l'utente: chiude la risposta con `ESITO: OK`, `ESITO: DOMANDA_PO <domanda>` o `ESITO: BUG <numero issue>`.
- Ogni card ha criteri di accettazione verificabili.
- Contratto npm: `npm test` (unit), `npm run test:e2e` (Playwright, viewport smartphone), `npm run build` (output in `dist/`).
- La simulazione fisica non dipende dal disegno ed è testabile da sola; la casualità ha un seed impostabile.
- Il gioco è solo per smartphone: su desktop mostra un invito ad aprirlo dal telefono.

# Minigioco punizioni e rigori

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

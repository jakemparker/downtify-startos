# Agent notes for downtify-startos

This repo is a StartOS 0.4.x package that wraps the upstream Downtify image
(`ghcr.io/henriquesebastiao/downtify`) without changes. Follow Start9's packaging guide,
https://docs.start9.com/packaging/, for structure and conventions.

## Layout

- `startos/manifest/` — package id, image tag, volumes (`main`, `music`, `startos`), descriptions.
- `startos/main.ts` — the Downtify daemon, its environment and the `/api/health` check.
- `startos/actions/` — **Set Admin Password** and **Music Folder**.
- `startos/init/` — seeds the store and creates the first-run tasks.
- `startos/fileModels/store.json.ts` — the package's own settings, on the `startos` volume, which no
  subcontainer mounts.
- `startos/versions/` — ExVer version (`<upstream>:<revision>`), release notes and migrations.
- `startos/backups.ts` — backs up `main` (minus caches), `music` and `startos`.

## Rules

- Never commit to `main`; work on a branch and open a PR.
- Every user-facing string goes through `i18n()`.
- Use `z.looseObject` with `.catch()` on every key in file models; prefer `merge()` over `write()`.
- Updating Downtify: see [UPDATING.md](UPDATING.md).
- Before a PR: `npm run check` and `make` must pass.

# Downtify for StartOS

A [StartOS](https://start9.com) package for [Downtify](https://github.com/henriquesebastiao/downtify), a self-hosted music downloader and player. It wraps the official `ghcr.io/henriquesebastiao/downtify` image without changes.

User-facing instructions are in [instructions.md](instructions.md).

## How the package works

| | |
|---|---|
| Image | `ghcr.io/henriquesebastiao/downtify:<version>`, x86_64 and aarch64 |
| Volumes | `main` → `/data` (database, settings, caches, `startos-store.json`); `music` → `/downloads` (built-in music folder) |
| Shared volumes | `sharedVolumes: true`. The volume chosen in **Music Folder** is mounted read/write at `/mnt/volumes/<name>` and `DOWNLOAD_DIR` is set to a folder inside it. |
| Interface | `ui`, HTTP on 8000 |
| Health | `GET /api/health` |
| Actions | **Set Admin Password** (stopped only; runs Downtify's own account code), **Music Folder** |
| Tasks | Set Admin Password (critical, until done); Music Folder (important, on install) |
| Backups | `music` and `main`, excluding `stream_cache`, `transcode_cache`, `ytdlp/in-progress`, `logs` |

Environment set by the package: `DOWNLOAD_DIR`, `DATABASE_DIR=/data`, `DOWNTIFY_PORT=8000` (locks the port), `DOWNTIFY_HEALTHCHECK=0`, `DOWNTIFY_DISCOVERY=false`, `DOWNTIFY_TRUSTED_PROXIES` (private ranges; the container is reachable only through the StartOS proxy). Processes run with `umask 0000` so Nextcloud (`www-data`) and Jellyfin can use the files Downtify writes to a shared volume.

## Building

Pushes and pull requests build both architectures in GitHub Actions with Start9's shared workflow; download the `.s9pk` from the run's artifacts. Locally, with Docker, Node 22, squashfs and `start-cli` installed:

```bash
npm ci
make            # downtify_x86_64.s9pk and downtify_aarch64.s9pk
make install    # build for and install on the server in START_HOSTNAME
```

## Updating Downtify

1. Change the image tag in `startos/manifest/index.ts`.
2. Change `version` and `releaseNotes` in `startos/versions/current.ts` (keep the previous `VersionInfo` in `other` if it needs a migration).
3. Rebuild and sideload.

## Install

StartOS → **Sideload** → upload the `.s9pk` that matches your server (`aarch64` for ARM, `x86_64` for Intel/AMD).

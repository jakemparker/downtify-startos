<p align="center"><img src="icon.svg" alt="Downtify Logo" width="21%" /></p>

# Downtify on StartOS

> Everything not listed in this document should behave the same as upstream Downtify. If a feature, setting or
> behavior is not mentioned here, the upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[Downtify](https://github.com/henriquesebastiao/downtify) is a self-hosted music downloader with a full player
built in. It reads what a Spotify, YouTube Music, Deezer or SoundCloud link points to, gets the audio from
YouTube Music (never from Spotify), with other sources as a fallback or opt-in, and saves tagged files to a
library. The web player has synced lyrics, playlists and podcasts, and mobile and Subsonic apps can connect to
it. This package runs the upstream image without modification and adds a generated admin password and a choice
of where music is stored: a volume of its own, or a StartOS shared volume that other services can use too.

- **Upstream repo:** <https://github.com/henriquesebastiao/downtify>
- **Wrapper repo:** <https://github.com/jakemparker/downtify-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

## Image and Container Runtime

The package uses the upstream multi-architecture image, pinned by digest, with no custom build.

| | |
|---|---|
| Image | `ghcr.io/henriquesebastiao/downtify` (upstream, unmodified) |
| Architectures | x86_64, aarch64 |
| Entrypoint | Upstream's `./entrypoint.sh`, run from `/downtify` under `sh -c` with `umask 0000`. Upstream's `tini` is not used; StartOS supervises the process. |
| Subcontainers | `downtify-sub` (the service, and the `music-folder` oneshot that creates the download folder before start); `set-admin-password` (temporary, only while that action runs) |

## Volume and Data Layout

Downtify's data and the built-in music folder are separate volumes; the package's own state sits on a third
volume that Downtify never sees.

| Volume | Mount point | Contents |
|---|---|---|
| `main` | `/data` | Downtify's SQLite database, settings, caches and logs |
| `music` | `/downloads` | Built-in music folder, used until a shared volume is chosen |
| `startos` | not mounted | `store.json`: chosen music location and whether the admin password has been set |

With a shared volume chosen, it is mounted read/write at `/mnt/volumes/<volume name>` and downloads go to a
folder inside it. Other shared volumes granted to Downtify are not mounted. The database is SQLite; upstream's optional PostgreSQL is not used.

## File Models

The package writes one file of its own and none of Downtify's config files.

- `store.json` on the `startos` volume. Seeded with defaults on every init without overwriting saved values.
  Rewritten by the **Music Folder** and **Set Admin Password** actions. Hand edits survive, and invalid values
  fall back to defaults.

## Dependencies

Downtify needs no other StartOS service.

None.

## Network Access and Interfaces

Downtify serves one web interface, which phone and Subsonic apps also use.

| Interface id | Type | Port | Protocol | Purpose |
|---|---|---|---|---|
| `ui` | ui | 8000 | HTTP | Web app, the API the Downtify phone apps use, and the Subsonic API |

The port is fixed (`DOWNTIFY_PORT=8000`), so the port field in Downtify's Settings has no effect. Outbound
requests (Spotify metadata, YouTube Music, Deezer, SoundCloud) go out over the server's normal connection,
not Tor.

## Installation and First-Run Flow

Setup differs from upstream in one way: the default `admin` / `downtify` login is never live.

1. On install, StartOS raises the critical **Set Admin Password** task. Downtify cannot start until it is done.
2. StartOS also suggests **Music Folder**. Skipping it keeps music in built-in storage.
3. Start Downtify and sign in with the generated password.

## Actions

Two actions are user-facing; there are no hidden actions.

- **Set Admin Password** — run on first install, or when locked out. Runs in any state, including while
  StartOS shows Task Required. Sets a random 22-character password on the account named `admin`, recreating
  it as an admin if it was renamed or deleted, and signs it out of every browser; paired apps stay
  paired. Safe to repeat. Shows the username and password once.
- **Music Folder** — choose built-in storage or a granted shared volume, and a folder inside it. Runs in any
  state; Downtify restarts if running. Music already downloaded is not moved. Safe to repeat. For a
  shared volume, shows the full path music is saved to, for services that ask for one.

## Tasks

The package raises two tasks.

| Task | Severity | Raised when | Cleared by |
|---|---|---|---|
| Set Admin Password | critical | Any init while the store says no password has been set | Running the action |
| Music Folder | important | Install | Running the action |

## Health Checks

StartOS checks one thing: the web interface.

- **Web Interface** — HTTP `GET http://localhost:8000/api/health`. Failing means Downtify is still starting or
  has crashed; the service log shows which. Upstream's Docker health check is turned off
  (`DOWNTIFY_HEALTHCHECK=0`).

## Backups and Restore

Backups use `ofVolumes` for `music` and `startos`, and a sync of `main` with exclusions.

- `main` excludes `stream_cache`, `transcode_cache`, `ytdlp/in-progress` and `logs`, which are rebuilt or
  restarted on demand.
- A chosen shared volume is not part of Downtify's backup; StartOS backs shared volumes up separately.
- The admin password and music location come back with the store, so a restored instance needs nothing extra
  while the chosen shared volume is still there and granted. A shared volume that was itself restored is a new
  volume with a new id and no grants: grant it and choose it again with **Music Folder**.

## Limitations and Differences

1. Local-network discovery (mDNS) is off (`DOWNTIFY_DISCOVERY=false`); it can't leave the StartOS container
   network. Phone apps connect with the address StartOS shows.
2. Files are written with `umask 0000` so that services running as a different user can read, move and delete
   music on a shared volume. Any service granted the volume read/write can change those files.
3. The listening port cannot be changed.
4. Starting fails with a clear message if the chosen shared volume is no longer granted, is read-only, or is
   unavailable.
5. Features upstream turns on only through environment variables are not available: OpenID Connect sign-in,
   PostgreSQL, the music trash and turning accounts off.

---

## Quick Reference for AI Consumers

```yaml
package_id: downtify
image: ghcr.io/henriquesebastiao/downtify # pinned by digest, never a bare tag
architectures: [x86_64, aarch64]
subcontainers: [downtify-sub, set-admin-password]
volumes:
  main: /data
  music: /downloads
  startos: not mounted (store.json)
  shared: /mnt/volumes/<volume name> (optional, the chosen one, read/write)
file_models:
  - startos/store.json
startos_managed_env_vars:
  - DOWNLOAD_DIR
  - DATABASE_DIR
  - DOWNTIFY_PORT
  - DOWNTIFY_HEALTHCHECK
  - DOWNTIFY_DISCOVERY
dependencies: none
interfaces:
  - id: ui
    type: ui
    port: 8000
    protocol: http
actions: [set-admin-password, music-folder]
tasks:
  - set-admin-password: critical
  - music-folder: important (install only)
health_checks:
  - web-interface: GET /api/health
```

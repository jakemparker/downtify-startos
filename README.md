<p align="center"><img src="icon.svg" alt="Downtify Logo" width="21%" /></p>

# Downtify on StartOS

> Everything not listed in this document should behave the same as upstream Downtify. If a feature, setting, or
> behavior is not mentioned here, the upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[Downtify](https://github.com/henriquesebastiao/downtify) is a self-hosted music downloader and player. This
package runs the official upstream image without modification and adds StartOS storage, a generated admin
password and optional shared-volume music storage.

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
| Subcontainers | `downtify-sub` (the service, and the `music-folder` oneshot that creates the download folder before start); `set-admin-password` (temporary, only while that action runs); `admin-password-state` (temporary, reads `downtify_auth.db` when init decides the password task and when the action decides its warning) |

## Volume and Data Layout

Downtify's data and the built-in music folder are separate volumes; the package's own state sits on a third
volume that Downtify never sees.

| Volume | Mount point | Contents |
|---|---|---|
| `main` | `/data` | Downtify's SQLite database, settings, caches and logs |
| `music` | `/downloads` | Built-in music folder, used until a shared volume is chosen |
| `startos` | not mounted | `store.json`: the saved music location. Downtify never sees this file. |

A shared volume is mounted read/write at `/mnt/volumes/<volume name>` on the subcontainer's own filesystem,
not on a package volume, and downloads go to a folder inside it. The mount path follows the volume name
because that path is recreated on every start and it is the path Jellyfin and Nextcloud already use
(`/mnt/volumes/Media` for a volume named Media). The stable id is what `store.json` keeps. Until Music
Folder has been saved, a read/write grant named `Media` is the download location and the folder is `Music`.
The database is SQLite; upstream's optional PostgreSQL is not used.

## File Models

The package writes one file of its own and none of Downtify's config files.

- `store.json` on the `startos` volume. Seeded with defaults on every init without overwriting saved values.
  Rewritten by the **Music Folder** action (`volumeId`, `subfolder`, and `chosen`). Hand edits survive, and
  invalid values fall back to defaults. It does not record the admin password: Downtify stores that as
  `users.default_password` in `downtify_auth.db` on the `main` volume, and that column is what the password
  task reads. `DOWNLOAD_DIR` and `DATABASE_DIR` are passed as environment variables on every launch, because
  that is how this image chooses its folders.

## Dependencies

Downtify needs no other StartOS service.

None.

## Network Access and Interfaces

Downtify serves one web interface, which also serves the phone apps.

| Interface id | Type | Port | Protocol | Purpose |
|---|---|---|---|---|
| `ui` | ui | 8000 | HTTP | Web app and the API the Downtify phone apps use |

The port is fixed (`DOWNTIFY_PORT=8000`), so the port field in Downtify's Settings has no effect. Outbound
downloads (Spotify metadata, YouTube Music, Deezer, SoundCloud) go out over the server's normal connection,
not Tor.

## Installation and First-Run Flow

The server must be StartOS 0.4.3 or newer. Shared volumes, which this package opts into, are rejected by
older releases. Packing the `.s9pk` requires start-cli 3.0.0 or newer; the build checks that and drops a
pack whose archive lost the opt-in.

Setup differs from upstream in one way: the published `admin` / `downtify` login is never left live.

1. On install, init reads `downtify_auth.db`. With no accounts yet, StartOS raises the critical **Set Admin
   Password** task. Downtify cannot start until it is done. A later init clears that task when every account
   has `default_password` of 0, including after a restore whose database already has a real password.
2. StartOS also suggests **Music Folder**. Until that action is saved, a read/write shared volume named
   `Media` receives downloads in its `Music` folder. With no such grant, music stays in built-in storage.
3. Start Downtify and sign in with the generated password.

## Actions

Two actions are user-facing; there are no hidden actions.

- **Set Admin Password** — run on first install, or when locked out. Works while Downtify is running or
  stopped; it does not restart the service. Sets a random 22-character password on the account named
  `admin`, recreating it as an admin if it was renamed or deleted, and deletes that account's browser
  sessions in `downtify_auth.db` (a running server drops them on its next check, within about 30 seconds).
  Paired phone apps stay paired. The confirmation warning appears only once that admin account already has
  a password Downtify does not flag as the published default. Safe to repeat. Shows the username and
  password once.
- **Music Folder** — choose built-in storage or a granted shared volume, and a folder inside it. The form
  opens on `Media` / `Music` when that volume is granted read/write and nothing has been saved yet. Runs in
  any state; Downtify restarts if running. Music already downloaded is not moved. Safe to repeat. Shows the
  path to use in Jellyfin.

## Tasks

The package raises two tasks.

| Task | Severity | Raised when | Cleared by |
|---|---|---|---|
| Set Admin Password | critical | Any init while `downtify_auth.db` is missing, has no users, or any user still has `default_password` set. Cleared on init when every user has `default_password` of 0, so a restore is not held on a password that is already set. | Running the action, or the database check above |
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
- A restored instance needs nothing extra: the admin password and music location come back with the store.

## Limitations and Differences

1. Local-network discovery (mDNS) is off (`DOWNTIFY_DISCOVERY=false`); it can't leave the StartOS container
   network. Phone apps connect with the address StartOS shows.
2. Files are created with `umask 0000` (mode 0666 for files, 0777 for directories) so Nextcloud
   (`www-data`) and Jellyfin can read, move and delete music on a shared volume. Those services run as
   different users, and a shared volume does not put them in one group, so a group-writable mask would not
   let them manage the files. A sticky bit on the directory would stop Nextcloud deleting them. Any service
   granted the volume can change those files. A CIFS grant already presents this mode and ignores chmod.
3. The listening port cannot be changed.
4. Starting fails with a clear message if the chosen shared volume is no longer granted, is read-only, or is
   unavailable.

---

## Quick Reference for AI Consumers

```yaml
package_id: downtify
image: ghcr.io/henriquesebastiao/downtify # pinned by digest, never a bare tag
architectures: [x86_64, aarch64]
subcontainers: [downtify-sub, set-admin-password, admin-password-state]
volumes:
  main: /data
  music: /downloads
  startos: not mounted (store.json)
  shared: /mnt/volumes/<volume name> (optional, read/write; default name Media, folder Music)
file_models:
  - startos/store.json
startos_managed_env_vars:
  - DOWNLOAD_DIR
  - DATABASE_DIR
  - DOWNTIFY_PORT
  - DOWNTIFY_HEALTHCHECK
  - DOWNTIFY_DISCOVERY
  - UMASK
dependencies: none
interfaces:
  ui: { type: ui, port: 8000 }
actions:
  - set-admin-password
  - music-folder
tasks:
  - { action: set-admin-password, severity: critical }
  - { action: music-folder, severity: important }
health_checks:
  - web-interface: GET /api/health
```

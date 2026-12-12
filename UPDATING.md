# Updating this package

## A new Downtify release

1. Read the upstream release notes at https://github.com/henriquesebastiao/downtify/releases for
   changes to environment variables, ports, folders or the health endpoint.
2. Change the image in `startos/manifest/index.ts` to
   `ghcr.io/henriquesebastiao/downtify:<version>@sha256:<digest>`. Get the digest of the multi-arch
   index (not a single-arch manifest) with
   `docker buildx imagetools inspect ghcr.io/henriquesebastiao/downtify:<version>` (the top `Digest:`
   line). Pinning the digest means a re-pushed tag can't change what the package installs.
3. In `startos/versions/current.ts`, set `version` to `'<upstream>:0'` and write `releaseNotes` that
   link to the upstream notes.
   - If the outgoing version has a migration, first copy it to `startos/versions/v<version>.ts`, rename
     its export (for example `v_3_15_0_1`) and add it to `other` in `startos/versions/index.ts`.
4. `npm ci && npm run check && make`.
5. Sideload the new `.s9pk` and check: the service starts, the health check goes green, sign-in works,
   a download lands in the music folder.
6. Tag the release `v<upstream>_<revision>`, for example `v3.15.1_0`.

## A package-only change

Keep the upstream version and bump the revision after the colon (`3.15.0:1` → `3.15.0:2`), following
the same migration rule as above.

## Keeping the SDK current

Compare `npm view @start9labs/start-sdk version` with `package.json` and read the SDK's `CHANGELOG.md`
before bumping.

## Building and sideloading

Every pull request and push to `main` builds both architectures in GitHub Actions; download the `.s9pk`
files from the run's artifacts. To build locally you need Docker, Node 22 and `start-cli`:
`npm ci && make` produces `downtify_x86_64.s9pk` and `downtify_aarch64.s9pk`.

Install with StartOS → **Sideload**, using the file for your server (`aarch64` for ARM, `x86_64` for
Intel/AMD), or `make install` to build and install over the LAN.

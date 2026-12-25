# Updating this package

## A new Downtify release

The **Upstream Check** workflow looks for a new Downtify release every day. When it finds one, it
pushes a branch `upstream-<version>` that does steps 2 and 3 below (with the same placeholder
release notes in every language), resolves the GHCR multi-arch index digest, runs `npm run check`,
starts Build on that branch and opens a pull request. If Actions may not open pull requests in this
repository, it opens an issue with a link to open it instead. Pick up from that pull request: the
rest of the steps are still yours. Run it by hand from the Actions tab (**Run workflow**). Nothing
merges or releases by itself.

A branch pushed with `GITHUB_TOKEN` does not start other workflows, so a pull request opened by
Upstream Check does not trigger Build's `pull_request` run. The workflow starts Build with
`workflow_dispatch` instead. Pushing a commit to the branch starts the usual pull-request build.

1. Read the upstream release notes at https://github.com/henriquesebastiao/downtify/releases for
   changes to environment variables, ports, folders or the health endpoint.
2. Change the image in `startos/manifest/index.ts` to
   `ghcr.io/henriquesebastiao/downtify:<version>@sha256:<digest>`. Get the digest of the multi-arch
   index (not a single-arch manifest) with
   `docker buildx imagetools inspect ghcr.io/henriquesebastiao/downtify:<version>` (the top `Digest:`
   line). Pinning the digest means a re-pushed tag can't change what the package installs.
3. In `startos/versions/current.ts`, set `version` to `'<upstream>:0'` and write `releaseNotes`, in every
   language, that link to the upstream notes.
   - If the outgoing version has a migration, first spin it off to
     `startos/versions/v<upstream>_<revision>.ts` (for example `v3.15.0_1.ts`), rename its export
     (for example `v_3_15_0_1`) and add it to `other` in `startos/versions/index.ts`. Then write a
     fresh `current.ts`.
4. `npm ci && npm run check && make`.
5. Sideload the new `.s9pk` and check: the service starts, the health check goes green, sign-in works,
   a download lands in the music folder.
6. Merge to `main`. **Tag and Release** publishes the new version to the registry in the
   `RELEASE_REGISTRY` repository variable. The git tag is `v<upstream>_<revision>`, for example
   `v3.16.1_0`.

## A package-only change

Keep the upstream version and bump the revision after the colon (`3.15.0:1` → `3.15.0:2`), following
the same migration rule as above.

## Keeping the SDK current

Compare `npm view @start9labs/start-sdk version` with `package.json` and read the SDK's `CHANGELOG.md`
before bumping.

## Building and sideloading

On a pull request, **Build** checks and bundles the code but does not make `.s9pk` files. To build both
architectures from a branch, run **Build** by hand from the Actions tab (**Run workflow**) and download
the `.s9pk` files from the run's artifacts. A push to `main` builds them too. To build locally you need
Docker, Node 22 and `start-cli`: `npm ci && make` produces `downtify_x86_64.s9pk` and
`downtify_aarch64.s9pk`.

Install with StartOS → **Sideload**, using the file for your server (`aarch64` for ARM, `x86_64` for
Intel/AMD), or `make install` to build and install over the LAN.

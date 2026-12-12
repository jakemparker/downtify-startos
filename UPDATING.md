# Updating this package

## Determining the upstream version

Downtify publishes releases at https://github.com/henriquesebastiao/downtify/releases. The image tag is the
release name without a leading `v` (`3.15.0`, not `v3.15.0`). The pin is `images.downtify.source.dockerTag`
in `startos/manifest/index.ts`.

## Applying the bump

1. Read the upstream release notes for changes to environment variables, ports, folders, the health
   endpoint, or the account database (`downtify_auth.db`, table `users`, column `default_password`).
2. Resolve the multi-arch **index** digest for the new tag. A single-architecture manifest digest does not
   select the other architecture. Either of these prints the index digest:

   ```bash
   docker buildx imagetools inspect ghcr.io/henriquesebastiao/downtify:<version>
   ```

   The top `Digest:` line is the index. The platform list under it must include `linux/amd64` and
   `linux/arm64`. Do not copy a digest from one of those platform rows.

   ```bash
   TOKEN=$(curl -fsS "https://ghcr.io/token?service=ghcr.io&scope=repository:henriquesebastiao/downtify:pull" | jq -r .token)
   curl -fsSI \
     -H "Authorization: Bearer $TOKEN" \
     -H "Accept: application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json" \
     "https://ghcr.io/v2/henriquesebastiao/downtify/manifests/<version>" \
     | awk 'BEGIN{IGNORECASE=1} /^docker-content-digest:/ {print $2}'
   ```

   `Docker-Content-Digest` on that response is the same index digest. Fetch the body and confirm the
   manifest list contains `amd64` and `arm64`.
3. Set `dockerTag` to `ghcr.io/henriquesebastiao/downtify:<version>@sha256:<index-digest>`. Move the tag
   and the digest together. A re-published tag cannot change what the package installs while the digest
   stays pinned.

The package version in `startos/versions/` is a separate edit. That recipe is the Versions page of the
packaging guide, not this file.

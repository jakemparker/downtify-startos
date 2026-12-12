# downtify-startos

StartOS package for the upstream Downtify image. Packaging rules live in the StartOS packaging guide.
This file is only the changes that look like mistakes and are not.

- Pin `images.downtify.source.dockerTag` to the multi-arch index digest, tag and digest together. The steps are in [UPDATING.md](UPDATING.md). Do not copy Downtify's source into this repo.
- Do not store whether the admin password is set. The critical task reads `users.default_password` in `downtify_auth.db`. A flag in `store.json` stays set across a restore that brings the published default password back.
- Do not tighten the daemon `umask`. `0000` is what lets Nextcloud and Jellyfin, running as other users, manage files on a shared volume. There is no shared group that would make `0002` work, and a sticky bit would stop Nextcloud deleting those files.
- Before a PR: `npm run check` and `make`. Packing needs start-cli 3.0.0 or newer, because the shared-volume opt-in fails that check on an older CLI.

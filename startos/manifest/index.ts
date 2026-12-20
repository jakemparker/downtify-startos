import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'downtify',
  title: 'Downtify',
  license: 'AGPL-3.0',
  packageRepo: 'https://github.com/jakemparker/downtify-startos',
  upstreamRepo: 'https://github.com/henriquesebastiao/downtify',
  marketingUrl: 'https://downtify.henriquesebastiao.com/',
  donationUrl: null,
  description: { short, long },
  // main: database, settings and caches (/data).
  // music: built-in music folder (/downloads), used until a shared volume is chosen.
  // startos: the package's own store.json; never mounted into Downtify.
  volumes: ['main', 'music', 'startos'],
  sharedVolumes: true,
  images: {
    downtify: {
      // Upstream's multi-arch image, pinned to the exact build by digest.
      // Bump tag and digest together with versions/current.ts (see UPDATING.md).
      source: {
        dockerTag:
          'ghcr.io/henriquesebastiao/downtify:3.16.1@sha256:f8a066b392bae83aaca2e5e99e28657a905ce8f1f3c1706df0a30173cdb10d66',
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
})

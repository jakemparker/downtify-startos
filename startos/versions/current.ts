import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.15.0:0',
  releaseNotes: {
    en_US:
      'First StartOS package of Downtify 3.15.0, with shared-volume music storage and a generated admin password.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})

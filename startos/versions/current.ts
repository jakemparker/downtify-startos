import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.16.1:1',
  releaseNotes: {
    en_US:
      'Set Admin Password can run while StartOS shows Task Required, including after an update that left the service desired running. Downtify itself is unchanged (3.16.1).',
  },
  migrations: {},
})

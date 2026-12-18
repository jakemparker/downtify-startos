import { VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '3.15.0:2',
  releaseNotes: {
    en_US:
      "The admin-password prompt now follows Downtify's own account database, so a restore is not held on that step when a password is already set, and is asked again when the published default password is still in effect. Granting a shared volume named Media (read/write) sends new downloads to its Music folder until you choose another location.",
  },
  migrations: {
    up: async () => {},
    // No data conversion in this revision, so a downgrade leaves the store as it is.
    down: async () => {},
  },
})

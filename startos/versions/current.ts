import { VersionInfo } from '@start9labs/start-sdk'
import * as fs from 'node:fs/promises'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

// Where 3.15.0:0 kept the package's store, inside Downtify's own data folder.
const legacyStorePath = () => sdk.volumes.main.subpath('/startos-store.json')

export const current = VersionInfo.of({
  version: '3.15.0:1',
  releaseNotes: {
    en_US:
      "Package housekeeping: the package's own settings move out of Downtify's data folder into separate storage. Your music folder choice and admin password are kept. Downtify itself is unchanged (3.15.0).",
  },
  migrations: {
    // Moves the store from the main volume to the startos volume.
    up: async ({ effects }) => {
      let saved: unknown
      try {
        saved = JSON.parse(await fs.readFile(legacyStorePath(), 'utf8'))
      } catch {
        return // nothing to move, or unreadable: init seeds defaults
      }
      // The file model's schema fills in or repairs any bad values.
      await storeJson.merge(
        effects,
        saved as Parameters<typeof storeJson.merge>[1],
      )
      await fs.rm(legacyStorePath(), { force: true })
    },
    // Puts it back where 3.15.0:0 reads it.
    down: async () => {
      const saved = await storeJson.read().once()
      if (saved) {
        await fs.writeFile(legacyStorePath(), JSON.stringify(saved))
      }
    },
  },
})

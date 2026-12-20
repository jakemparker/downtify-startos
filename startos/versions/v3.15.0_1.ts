import { VersionInfo } from '@start9labs/start-sdk'
import * as fs from 'node:fs/promises'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

// Where 3.15.0:0 kept the package's store, inside Downtify's own data folder.
const legacyStorePath = () => sdk.volumes.main.subpath('/startos-store.json')

export const v_3_15_0_1 = VersionInfo.of({
  version: '3.15.0:1',
  releaseNotes: {
    en_US:
      "Package housekeeping: the package's own settings move out of Downtify's data folder into separate storage. Your music folder choice and admin password are kept. Downtify itself is unchanged (3.15.0).",
  },
  migrations: {
    // Moves the store from the main volume to the startos volume.
    up: async ({ effects }) => {
      let raw: string
      try {
        raw = await fs.readFile(legacyStorePath(), 'utf8')
      } catch {
        return // nothing to move: init seeds defaults
      }
      let saved: unknown = null
      try {
        saved = JSON.parse(raw)
      } catch {
        console.warn('Legacy startos-store.json is unreadable; using defaults')
      }
      // Only a JSON object can be merged; the file model's schema repairs
      // any bad values inside it.
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        await storeJson.merge(
          effects,
          saved as Parameters<typeof storeJson.merge>[1],
        )
      } else if (saved !== null) {
        console.warn(
          'Legacy startos-store.json is not an object; using defaults',
        )
      }
      await fs.rm(legacyStorePath(), { force: true })
    },
    // Puts it back where 3.15.0:0 reads it.
    down: async () => {
      // With no store, write nothing: 3.15.0:0 then asks for the admin
      // password again, which is safer than assuming it was set.
      const saved = await storeJson.read().once()
      if (saved) {
        await fs.writeFile(legacyStorePath(), JSON.stringify(saved))
      }
    },
  },
})

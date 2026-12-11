import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { defaultSubfolder } from '../utils'

const music = z
  .looseObject({
    // Shared volume id, or null for the built-in music volume.
    volumeId: z.string().min(1).nullable().catch(null),
    // Folder inside the shared volume that Downtify downloads into.
    subfolder: z.string().min(1).catch(defaultSubfolder),
  })
  // merge mutates what it parses, so the fallback must be a fresh object
  .catch(() => ({ volumeId: null, subfolder: defaultSubfolder }))

const shape = z.looseObject({
  music,
  adminPasswordSet: z.boolean().catch(false),
})

export const storeJson = FileHelper.json(
  {
    base: sdk.volumes.main,
    subpath: '/startos-store.json',
  },
  shape,
)

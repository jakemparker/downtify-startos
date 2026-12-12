import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { defaultSubfolder } from '../utils'

const music = z
  .looseObject({
    // Shared volume id, or null for the built-in music volume.
    volumeId: z.string().min(1).nullable().catch(null),
    // Folder inside the shared volume that Downtify downloads into.
    subfolder: z.string().min(1).catch(defaultSubfolder),
    // True once Music Folder has been saved. Until then a read/write grant
    // named Media is the download location. A saved volume id still counts
    // when this key is missing, so an older store keeps that choice.
    chosen: z.boolean().catch(false),
  })
  // merge mutates what it parses, so the fallback must be a fresh object
  .catch(() => ({
    volumeId: null,
    subfolder: defaultSubfolder,
    chosen: false,
  }))

// Whether the admin password is set is not stored here. Downtify records
// that on `users.default_password` in downtify_auth.db, which is what the
// app itself reads. A flag in this file survives a restore that brings the
// default password back.
const shape = z.looseObject({
  music,
})

export const storeJson = FileHelper.json(
  {
    base: sdk.volumes.startos,
    subpath: '/store.json',
  },
  shape,
)

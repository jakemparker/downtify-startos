import { sdk } from './sdk'

// Caches are rebuilt on demand, and in-progress downloads restart, so leave
// them out. A shared volume is not part of this backup: StartOS backs shared
// volumes up on their own.
const dataExclude = [
  '/stream_cache',
  '/transcode_cache',
  '/ytdlp/in-progress',
  '/logs',
]

export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('music', 'startos').addVolume('main', {
    backupOptions: { delete: true, exclude: dataExclude },
  }),
)

import { posix } from 'path'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  builtinMusicPath,
  dataPath,
  preferredVolumeName,
  resolveMusicTarget,
  sharedVolumePath,
  uiPort,
} from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Downtify'))

  const music = await storeJson.read((s) => s.music).const(effects)
  const granted = await sdk.getSharedVolumes(effects).const()
  const target = resolveMusicTarget(music, granted)

  const subcontainer = sdk.SubContainer.of(
    effects,
    { imageId: 'downtify' },
    sdk.Mounts.of()
      .mountVolume({
        volume: sdk.volumes.main,
        subpath: null,
        mountpoint: dataPath,
        readonly: false,
      })
      .mountVolume({
        volume: sdk.volumes.music,
        subpath: null,
        mountpoint: builtinMusicPath,
        readonly: false,
      }),
    'downtify-sub',
  )

  // Where downloads go: the built-in music volume, or a folder inside the
  // chosen shared volume. A chosen volume that can't be mounted stops the
  // start rather than letting downloads land somewhere nobody else can see.
  let downloadDir = builtinMusicPath
  if (target.volumeId) {
    const volume = granted.find((v) => v.id === target.volumeId)
    if (!volume) {
      throw new Error(
        i18n(
          'The shared volume chosen for music is no longer granted to Downtify. Grant it again in System > Shared Volumes, or pick another location with the Music Folder action.',
        ),
      )
    }
    if (volume.readonly) {
      throw new Error(
        i18n(
          'The shared volume "${name}" is granted to Downtify read-only. Downtify needs read/write access to save music. Change the grant in System > Shared Volumes.',
          { name: volume.name },
        ),
      )
    }
    if (target.automaticMedia) {
      console.info(
        i18n(
          'Saving music to the shared volume "${name}" because it is granted read/write and Music Folder has not been saved yet.',
          { name: preferredVolumeName },
        ),
      )
    }
    // Name, not id: see sharedVolumePath. Jellyfin mounts Media at
    // /mnt/volumes/Media, and this directory is not on a package volume.
    const mountpoint = sharedVolumePath(volume.name)
    const result = await subcontainer.tryMountSharedVolume({
      id: volume.id,
      mountpoint,
      subpath: null,
      readonly: false,
    })
    if (result.kind !== 'mounted') {
      throw new Error(
        i18n(
          'The shared volume "${name}" is unavailable (${reason}). Check that its drive or network share is connected, then start Downtify again.',
          { name: volume.name, reason: result.reason },
        ),
      )
    }
    downloadDir = posix.join(mountpoint, target.subfolder)
  }

  return sdk.Daemons.of(effects)
    .addOneshot('music-folder', {
      subcontainer,
      exec: {
        // Creates the download folder with the same umask as the daemon
        // (see the primary daemon below).
        command: ['sh', '-c', 'umask 0000 && mkdir -p "$1"', 'sh', downloadDir],
      },
      requires: [],
    })
    .addDaemon('primary', {
      subcontainer,
      exec: {
        // Upstream's entrypoint, minus tini (StartOS supervises the process).
        // umask 0000 is deliberate. Shared-volume files keep the uid of the
        // service that wrote them, and StartOS does not put Downtify,
        // Nextcloud (www-data) and Jellyfin in one group, so a group umask
        // (0002) still leaves those files unreadable or undeletable by the
        // other two. Deleting or moving a file needs write permission on
        // the directory, so the directory must be world-writable; a sticky
        // bit would stop Nextcloud from deleting what Downtify wrote.
        // 0000 yields mode 0666 files and 0777 directories, which is also
        // what a CIFS shared volume already presents (and CIFS ignores
        // mode changes). The image's default UMASK is 022; entrypoint.sh
        // does not apply it, and we set the variable too so a later
        // entrypoint that starts honoring it does not tighten the mask.
        command: [
          'sh',
          '-c',
          'umask 0000 && cd /downtify && exec ./entrypoint.sh',
        ],
        env: {
          DOWNLOAD_DIR: downloadDir,
          DATABASE_DIR: dataPath,
          UMASK: '000',
          // Locks the port: changing it in Downtify's Settings would break
          // the StartOS interface.
          DOWNTIFY_PORT: String(uiPort),
          // StartOS checks health itself.
          DOWNTIFY_HEALTHCHECK: '0',
          // mDNS can't leave the StartOS container network.
          DOWNTIFY_DISCOVERY: 'false',
        },
      },
      ready: {
        display: i18n('Web Interface'),
        fn: () =>
          sdk.healthCheck.checkWebUrl(
            effects,
            `http://localhost:${uiPort}/api/health`,
            {
              successMessage: i18n('The web interface is ready'),
              errorMessage: i18n('The web interface is not ready'),
            },
          ),
      },
      requires: ['music-folder'],
    })
})

import { posix } from 'path'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { builtinMusicPath, dataPath, sharedVolumePath, uiPort } from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Downtify'))

  const music = await storeJson.read((s) => s.music).const(effects)
  const granted = await sdk.getSharedVolumes(effects).const()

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
  if (music?.volumeId) {
    const volume = granted.find((v) => v.id === music.volumeId)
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
    downloadDir = posix.join(mountpoint, music.subfolder)
  }

  return sdk.Daemons.of(effects)
    .addOneshot('music-folder', {
      subcontainer,
      exec: {
        // Creates the download folder, open to the other services the volume
        // is shared with (Nextcloud runs as www-data, not Downtify's user).
        command: ['sh', '-c', 'umask 0000 && mkdir -p "$1"', 'sh', downloadDir],
      },
      requires: [],
    })
    .addDaemon('primary', {
      subcontainer,
      exec: {
        // Upstream's entrypoint, minus tini (StartOS supervises the process),
        // with a umask that lets Nextcloud and Jellyfin read, and Nextcloud
        // move or delete, what Downtify downloads.
        command: [
          'sh',
          '-c',
          'umask 0000 && cd /downtify && exec ./entrypoint.sh',
        ],
        env: {
          DOWNLOAD_DIR: downloadDir,
          DATABASE_DIR: dataPath,
          // Locks the port: changing it in Downtify's Settings would break
          // the StartOS interface.
          DOWNTIFY_PORT: String(uiPort),
          // StartOS checks health itself.
          DOWNTIFY_HEALTHCHECK: '0',
          // mDNS can't leave the StartOS container network.
          DOWNTIFY_DISCOVERY: 'false',
          // Requests arrive through the StartOS proxy on a private address;
          // the container is not reachable any other way.
          DOWNTIFY_TRUSTED_PROXIES: '10.0.0.0/8,172.16.0.0/12,192.168.0.0/16',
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

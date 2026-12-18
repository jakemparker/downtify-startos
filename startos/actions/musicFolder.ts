import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  defaultSubfolder,
  isRelativePath,
  preferredVolumeName,
  relativePathRegex,
  resolveMusicTarget,
  sharedVolumePath,
} from '../utils'

const { InputSpec, Value } = sdk

const BUILTIN = 'builtin'

export const inputSpec = InputSpec.of({
  location: Value.dynamicSelect(async ({ effects }) => {
    const granted = await sdk.getSharedVolumes(effects).const()
    const values: Record<string, string> = {
      [BUILTIN]: i18n('Built-in storage (only Downtify can see it)'),
    }
    for (const v of granted) {
      values[v.id] = v.readonly
        ? i18n('Shared volume "${name}" (read-only: grant read/write first)', {
            name: v.name,
          })
        : i18n('Shared volume "${name}"', { name: v.name })
    }
    return {
      name: i18n('Music Location'),
      description: i18n(
        'Where Downtify saves music. A shared volume named ${media}, granted read/write, is used automatically and downloads go in its Music folder (${path}). Every service sees a shared volume at /mnt/volumes/<volume name>.',
        {
          media: preferredVolumeName,
          path: `${sharedVolumePath(preferredVolumeName)}/${defaultSubfolder}`,
        },
      ),
      default: BUILTIN,
      values,
      disabled: granted.filter((v) => v.readonly).map((v) => v.id),
    }
  }),
  subfolder: Value.text({
    name: i18n('Folder Inside the Shared Volume'),
    description: i18n(
      'Downtify downloads into this folder of the shared volume, creating it if needed. Ignored for built-in storage.',
    ),
    required: true,
    default: defaultSubfolder,
    placeholder: defaultSubfolder,
    patterns: [
      {
        regex: relativePathRegex,
        description: i18n(
          'Must be a relative path, such as Music, with no leading / and no .. segments',
        ),
      },
    ],
  }),
})

export const musicFolder = sdk.Action.withInput(
  // id
  'music-folder',

  // metadata
  async ({ effects }) => ({
    name: i18n('Music Folder'),
    description: i18n(
      'Choose whether music is saved in Downtify’s built-in storage or in a StartOS shared volume that other services can read.',
    ),
    warning: i18n(
      'Music already downloaded is not moved. Downtify restarts and lists only what is in the new location.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  // form input specification
  inputSpec,

  // pre-fill the form
  async ({ effects }) => {
    const music = await storeJson.read((s) => s.music).once()
    const granted = await sdk.getSharedVolumes(effects).once()
    const target = resolveMusicTarget(music, granted)
    return {
      location: target.volumeId ?? BUILTIN,
      subfolder: target.subfolder,
    }
  },

  // the execution function
  async ({ effects, input }) => {
    const subfolder = input.subfolder.trim().replace(/\/+$/, '')
    if (!isRelativePath(subfolder)) {
      throw new Error(
        i18n(
          'Must be a relative path, such as Music, with no leading / and no .. segments',
        ),
      )
    }

    if (input.location === BUILTIN) {
      await storeJson.merge(effects, {
        music: { volumeId: null, subfolder, chosen: true },
      })
      return null
    }

    const granted = await sdk.getSharedVolumes(effects).once()
    const volume = granted.find((v) => v.id === input.location)
    if (!volume) {
      throw new Error(
        i18n('That shared volume is no longer granted to Downtify.'),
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

    await storeJson.merge(effects, {
      music: { volumeId: volume.id, subfolder, chosen: true },
    })

    return {
      version: '1',
      title: i18n('Music Folder Saved'),
      message: i18n(
        'Downtify now saves music to ${path}. In Jellyfin, add that same path as a music library. In Nextcloud, grant the shared volume to Nextcloud and it appears in Files as an external storage folder.',
        { path: `${sharedVolumePath(volume.name)}/${subfolder}` },
      ),
      result: null,
    }
  },
)

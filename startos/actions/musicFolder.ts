import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  defaultSubfolder,
  isRelativePath,
  relativePathRegex,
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
        ? i18n(
            'Shared volume "${name}" (read-only: give Read/write access first)',
            { name: v.name },
          )
        : i18n('Shared volume "${name}"', { name: v.name })
    }
    return {
      name: i18n('Music Location'),
      description: i18n(
        'Where Downtify saves music. To use the music in other services too, create a shared volume in System > Shared Volumes, give Downtify Read/write access to it, then choose it here. Downtify sees it at /mnt/volumes/<volume name>.',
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
      'Choose whether music is saved in Downtify’s built-in storage or in a StartOS shared volume that other services can use too.',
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
    return {
      location: music?.volumeId ?? BUILTIN,
      subfolder: music?.subfolder ?? defaultSubfolder,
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
      await storeJson.merge(effects, { music: { volumeId: null, subfolder } })
      return null
    }

    const granted = await sdk.getSharedVolumes(effects).once()
    const volume = granted.find((v) => v.id === input.location)
    if (!volume) {
      throw new Error(
        i18n('Downtify no longer has access to that shared volume.'),
      )
    }
    if (volume.readonly) {
      throw new Error(
        i18n(
          'Downtify has only Read access to the shared volume "${name}" and needs Read/write access to save music. Change its access in System > Shared Volumes.',
          { name: volume.name },
        ),
      )
    }

    await storeJson.merge(effects, {
      music: { volumeId: volume.id, subfolder },
    })

    return {
      version: '1',
      title: i18n('Music Folder Saved'),
      message: i18n(
        'Downtify now saves music to ${path}. To use it in another service, such as a media server or file manager, give that service access to the same shared volume in System > Shared Volumes. A service that asks for the full path, such as Jellyfin, uses this same one.',
        { path: `${sharedVolumePath(volume.name)}/${subfolder}` },
      ),
      result: null,
    }
  },
)

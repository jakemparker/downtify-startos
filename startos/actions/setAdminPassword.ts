import { utils } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { dataPath, passwordOpts, setPasswordScript } from '../utils'

export const setAdminPassword = sdk.Action.withoutInput(
  // id
  'set-admin-password',

  // metadata
  async ({ effects }) => {
    // No warning on first setup: there is no password yet to replace.
    const passwordSet = await storeJson
      .read((s) => s.adminPasswordSet)
      .const(effects)
    return {
      name: i18n('Set Admin Password'),
      description: i18n(
        'Give the Downtify account named admin a new random password and show it, creating that account if it was renamed or deleted. Use this on first install, and any time you are locked out.',
      ),
      warning: passwordSet
        ? i18n(
            'This replaces the admin password and signs the admin out of every browser. Paired phone apps stay paired.',
          )
        : null,
      allowedStatuses: 'only-stopped',
      group: null,
      visibility: 'enabled',
    }
  },

  // the execution function
  async ({ effects }) => {
    const password = utils.getDefaultString(passwordOpts)
    let username = 'admin'

    await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'downtify' },
      sdk.Mounts.of().mountVolume({
        volume: sdk.volumes.main,
        subpath: null,
        mountpoint: dataPath,
        readonly: false,
      }),
      'set-admin-password',
      async (sub) => {
        const res = await sub.execFail(['python', '-c', setPasswordScript], {
          cwd: '/downtify',
          env: { DATABASE_DIR: dataPath, DOWNTIFY_NEW_PASSWORD: password },
        })
        const out = String(res.stdout).trim().split('\n').pop()
        if (out) username = out
      },
    )

    await storeJson.merge(effects, { adminPasswordSet: true })

    return {
      version: '1',
      title: i18n('Admin Password Set'),
      message: i18n(
        'Sign in to Downtify with these credentials and save them in a password manager. You can change the password later in Settings > General.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: username,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: password,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)

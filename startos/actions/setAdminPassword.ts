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
        'Give the Downtify account named admin a new random password and show it once, creating that account if it was renamed or deleted. Use this on first install, and any time you are locked out.',
      ),
      warning: passwordSet
        ? i18n(
            'This replaces the admin password and signs the admin out of every browser. Paired apps stay paired.',
          )
        : null,
      // 'any': a critical task can leave desired=running with started=null.
      // StartOS then shows Task Required (no Stop) and treats the service as
      // starting, so only-stopped cannot be run. The auth DB is WAL, and
      // upstream auth-reset is meant to run while the server is up.
      allowedStatuses: 'any',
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
        'Use these credentials to sign in to Downtify. Save the password now: it is not shown again. You can change it later in Downtify under Settings > General.',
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

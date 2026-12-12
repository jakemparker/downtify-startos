import { T, utils } from '@start9labs/start-sdk'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  AdminPasswordState,
  dataPath,
  parsePasswordState,
  passwordOpts,
  passwordStateScript,
  setPasswordScript,
} from '../utils'

// Default replay id is `<package id>:<action id>`.
export const setAdminPasswordTaskId = 'downtify:set-admin-password'

const unreadState = (): AdminPasswordState => ({
  needsTask: true,
  replacesCustomPassword: false,
})

// What Downtify's users table says, not a flag this package keeps.
// Mounted read/write so SQLite can open a WAL database (a read-only mount
// cannot create the -shm file). The script sets query_only and never writes.
export const readAdminPasswordState = async (
  effects: T.Effects,
): Promise<AdminPasswordState> => {
  try {
    let stdout = ''
    await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'downtify' },
      sdk.Mounts.of().mountVolume({
        volume: sdk.volumes.main,
        subpath: null,
        mountpoint: dataPath,
        readonly: false,
      }),
      'admin-password-state',
      async (sub) => {
        const res = await sub.execFail(['python', '-c', passwordStateScript], {
          env: { DATABASE_DIR: dataPath },
        })
        stdout = String(res.stdout)
      },
    )
    return parsePasswordState(stdout)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    console.warn(
      i18n(
        "Could not read Downtify's account database (${detail}). Set Admin Password stays required until that database can be read.",
        { detail },
      ),
    )
    return unreadState()
  }
}

export const setAdminPassword = sdk.Action.withoutInput(
  // id
  'set-admin-password',

  // metadata
  async ({ effects }) => {
    // No warning on first setup: there is no chosen password yet to replace.
    // The published default (admin/downtify) does not count.
    const state = await readAdminPasswordState(effects)
    return {
      name: i18n('Set Admin Password'),
      description: i18n(
        'Give the Downtify account named admin a new random password and show it, creating that account if it was renamed or deleted. Use this on first install, and any time you are locked out.',
      ),
      warning: state.replacesCustomPassword
        ? i18n(
            'This replaces the admin password and signs the admin out of every browser. Paired phone apps stay paired.',
          )
        : null,
      // Runs while Downtify is stopped (the first-run task) or running
      // (locked out). Session rows live in the account database, so a
      // running server drops them the next time it checks.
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

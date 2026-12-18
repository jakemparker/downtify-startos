import { musicFolder } from '../actions/musicFolder'
import {
  readAdminPasswordState,
  setAdminPassword,
  setAdminPasswordTaskId,
} from '../actions/setAdminPassword'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

export const tasks = sdk.setupOnInit(async (effects, kind) => {
  // Never leave Downtify's published admin/downtify login live. The signal
  // is users.default_password in downtify_auth.db — what Downtify reads —
  // not a flag in store.json, which a restore can leave disagreeing with
  // the database. Clearing when a real password is already there lets a
  // migrated or restored install start; raising when it is not keeps the
  // default account closed.
  const password = await readAdminPasswordState(effects)
  if (password.needsTask) {
    await sdk.action.createOwnTask(effects, setAdminPassword, 'critical', {
      reason: i18n('Set a password for the Downtify admin account'),
    })
  } else {
    await sdk.action.clearTask(effects, setAdminPasswordTaskId)
  }

  if (kind === 'install') {
    await sdk.action.createOwnTask(effects, musicFolder, 'important', {
      reason: i18n(
        'A shared volume named Media, granted read/write, receives new music in its Music folder. Run this to confirm that, or to choose another location.',
      ),
    })
  }
})

import { musicFolder } from '../actions/musicFolder'
import { setAdminPassword } from '../actions/setAdminPassword'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

export const tasks = sdk.setupOnInit(async (effects, kind) => {
  // Never leave Downtify's default admin/downtify login live: the service
  // can't start until a random password has been set.
  const passwordSet = await storeJson.read((s) => s.adminPasswordSet).once()
  if (!passwordSet) {
    await sdk.action.createOwnTask(effects, setAdminPassword, 'critical', {
      reason: i18n('Set a password for the Downtify admin account'),
    })
  }

  if (kind === 'install') {
    await sdk.action.createOwnTask(effects, musicFolder, 'important', {
      reason: i18n(
        'Choose where Downtify saves music: its built-in storage, or a shared volume that other services can use too',
      ),
    })
  }
})

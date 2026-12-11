import { sdk } from '../sdk'
import { musicFolder } from './musicFolder'
import { setAdminPassword } from './setAdminPassword'

export const actions = sdk.Actions.of()
  .addAction(setAdminPassword)
  .addAction(musicFolder)

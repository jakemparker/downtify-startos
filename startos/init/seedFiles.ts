import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

export const seedFiles = sdk.setupOnInit(async (effects) => {
  // Fills in defaults without overwriting saved choices.
  await storeJson.merge(effects, {})
})

import { posix } from 'path'

export const uiPort = 8000
export const dataPath = '/data'
export const builtinMusicPath = '/downloads'
export const defaultSubfolder = 'Music'
export const adminUsername = 'admin'

// The usual place for a shared volume in a StartOS package, so a folder has the
// same path here as in the other services that follow the convention.
export const sharedVolumePath = (name: string) =>
  posix.join('/mnt/volumes', name)

export const passwordOpts = {
  charset: 'a-z,A-Z,0-9',
  len: 22,
} as const

// A relative path with no leading slash and no `..` segments.
export const relativePathRegex = '^(?!/)(?!(.*/)?\\.\\.(/|$)).+$'

export const isRelativePath = (p: string) =>
  new RegExp(relativePathRegex).test(p)

// Sets the `admin` account's password with Downtify's own account code.
// `reset` (what `python main.py auth-reset` runs) also recreates `admin` as an
// admin if it was renamed or deleted and signs it out of every browser.
export const setPasswordScript = `
import os
from downtify.web.app import open_auth_store
store = open_auth_store()
admin = store.reset()
store.users.set_password(int(admin['id']), os.environ['DOWNTIFY_NEW_PASSWORD'])
print(admin['username'])
`

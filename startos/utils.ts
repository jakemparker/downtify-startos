import { posix } from 'path'

export const uiPort = 8000
export const dataPath = '/data'
export const builtinMusicPath = '/downloads'
export const defaultSubfolder = 'Music'
export const adminUsername = 'admin'
// Jake's shared library: a volume with this name, folder Music inside it.
// Jellyfin mounts that volume at /mnt/volumes/Media.
export const preferredVolumeName = 'Media'
export const authDbFile = 'downtify_auth.db'

// Same path every StartOS package uses for a shared volume, so a folder is
// /mnt/volumes/<name>/... in Downtify, Nextcloud and Jellyfin alike.
// The packaging guide says to derive a mount path from the stable volume id
// only when the path has to live on a persistent package volume: a rename
// would otherwise leave a directory that later writes fall into. This path
// is on the subcontainer's own filesystem and is created again each start,
// so the name is the right mountpoint — it is the path the other services
// already use. store.json keeps the id.
export const sharedVolumePath = (name: string) =>
  posix.join('/mnt/volumes', name)

export type MusicChoice = {
  volumeId: string | null
  subfolder: string
  chosen: boolean
}

export type SharedGrant = {
  id: string
  name: string
  readonly: boolean
}

// A saved Music Folder choice wins. Otherwise a read/write volume named
// Media is the download location, folder Music. Built-in storage is the
// fallback when that grant is absent.
export const resolveMusicTarget = (
  music: MusicChoice | null | undefined,
  granted: readonly SharedGrant[],
): { volumeId: string | null; subfolder: string; automaticMedia: boolean } => {
  if (music?.chosen || music?.volumeId) {
    return {
      volumeId: music.volumeId,
      subfolder: music.subfolder || defaultSubfolder,
      automaticMedia: false,
    }
  }
  const media = granted.find(
    (volume) => volume.name === preferredVolumeName && !volume.readonly,
  )
  if (media) {
    return {
      volumeId: media.id,
      subfolder: defaultSubfolder,
      automaticMedia: true,
    }
  }
  return {
    volumeId: null,
    subfolder: music?.subfolder || defaultSubfolder,
    automaticMedia: false,
  }
}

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

// Read-only probe of the account database Downtify itself reads.
// Prints "<needs-task> <replaces-custom>" as 0/1. needs-task is 1 when the
// published default password is still live, or when there is no account yet
// (the first start would create admin/downtify). replaces-custom is 1 when
// the admin account already has a password Downtify does not flag as the
// default, which is when Set Admin Password must ask for confirmation.
// Does not import Downtify: open_auth_store() would create that default account.
export const passwordStateScript = `
import os, sqlite3
path = os.path.join(os.environ.get('DATABASE_DIR') or '/data', 'downtify_auth.db')

def report(needs, warn):
    print(f'{needs} {warn}')

if not os.path.isfile(path):
    report(1, 0)
    raise SystemExit(0)
try:
    conn = sqlite3.connect(path, timeout=10)
except sqlite3.Error:
    report(1, 0)
    raise SystemExit(0)
try:
    conn.execute('PRAGMA query_only = ON')
    if not conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'").fetchone():
        report(1, 0)
        raise SystemExit(0)
    cols = {row[1] for row in conn.execute('PRAGMA table_info(users)')}
    if 'default_password' not in cols or 'username' not in cols:
        report(1, 0)
        raise SystemExit(0)
    n, defaults, admin_custom = conn.execute(
        "SELECT "
        "(SELECT COUNT(*) FROM users), "
        "(SELECT COUNT(*) FROM users WHERE default_password != 0), "
        "(SELECT COUNT(*) FROM users WHERE lower(username) = lower('admin') AND default_password = 0)"
    ).fetchone()
    report(1 if (not n or defaults) else 0, 1 if admin_custom else 0)
except sqlite3.Error:
    report(1, 0)
finally:
    conn.close()
`

export type AdminPasswordState = {
  // Critical task: the published default would still sign in, or no account exists yet.
  needsTask: boolean
  // The action would replace a password Downtify no longer flags as the default.
  replacesCustomPassword: boolean
}

// Fail closed: an unreadable probe keeps the default account from going live.
export const parsePasswordState = (stdout: string): AdminPasswordState => {
  const line = stdout.trim().split('\n').pop() ?? ''
  const [needs, warn] = line.split(/\s+/)
  if (needs !== '0' && needs !== '1') {
    return { needsTask: true, replacesCustomPassword: false }
  }
  return {
    needsTask: needs === '1',
    replacesCustomPassword: warn === '1',
  }
}

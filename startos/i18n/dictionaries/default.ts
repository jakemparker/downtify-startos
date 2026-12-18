export const DEFAULT_LANG = 'en_US'

const dict = {
  'Built-in storage (only Downtify can see it)': 0,
  'Shared volume "${name}" (read-only: grant read/write first)': 1,
  'Shared volume "${name}"': 2,
  'Music Location': 3,
  'Where Downtify saves music. A shared volume named ${media}, granted read/write, is used automatically and downloads go in its Music folder (${path}). Every service sees a shared volume at /mnt/volumes/<volume name>.': 4,
  'Folder Inside the Shared Volume': 5,
  'Downtify downloads into this folder of the shared volume, creating it if needed. Ignored for built-in storage.': 6,
  'Must be a relative path, such as Music, with no leading / and no .. segments': 7,
  'Music Folder': 8,
  'Choose whether music is saved in Downtify’s built-in storage or in a StartOS shared volume that other services can read.': 9,
  'Music already downloaded is not moved. Downtify restarts and lists only what is in the new location.': 10,
  'That shared volume is no longer granted to Downtify.': 11,
  'The shared volume "${name}" is granted to Downtify read-only. Downtify needs read/write access to save music. Change the grant in System > Shared Volumes.': 12,
  'Music Folder Saved': 13,
  'Downtify now saves music to ${path}. In Jellyfin, add that same path as a music library. In Nextcloud, grant the shared volume to Nextcloud and it appears in Files as an external storage folder.': 14,
  'Set Admin Password': 15,
  'Give the Downtify account named admin a new random password and show it, creating that account if it was renamed or deleted. Use this on first install, and any time you are locked out.': 16,
  'This replaces the admin password and signs the admin out of every browser. Paired phone apps stay paired.': 17,
  'Admin Password Set': 18,
  'Sign in to Downtify with these credentials and save them in a password manager. You can change the password later in Settings > General.': 19,
  Username: 20,
  Password: 21,
  'Set a password for the Downtify admin account': 22,
  'A shared volume named Media, granted read/write, receives new music in its Music folder. Run this to confirm that, or to choose another location.': 23,
  'Web UI': 24,
  'The Downtify web app: download, browse and play music': 25,
  'Starting Downtify': 26,
  'The shared volume chosen for music is no longer granted to Downtify. Grant it again in System > Shared Volumes, or pick another location with the Music Folder action.': 27,
  'The shared volume "${name}" is unavailable (${reason}). Check that its drive or network share is connected, then start Downtify again.': 28,
  'Web Interface': 29,
  'The web interface is ready': 30,
  'The web interface is not ready': 31,
  'Saving music to the shared volume "${name}" because it is granted read/write and Music Folder has not been saved yet.': 32,
  "Could not read Downtify's account database (${detail}). Set Admin Password stays required until that database can be read.": 33,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict

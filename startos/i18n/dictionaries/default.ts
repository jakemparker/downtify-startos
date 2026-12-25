export const DEFAULT_LANG = 'en_US'

const dict = {
  'Built-in storage (only Downtify can see it)': 0,
  'Shared volume "${name}" (read-only: give Read/write access first)': 1,
  'Shared volume "${name}"': 2,
  'Music Location': 3,
  'Where Downtify saves music. To use the music in other services too, create a shared volume in System > Shared Volumes, give Downtify Read/write access to it, then choose it here. Downtify sees it at /mnt/volumes/<volume name>.': 4,
  'Folder Inside the Shared Volume': 5,
  'Downtify downloads into this folder of the shared volume, creating it if needed. Ignored for built-in storage.': 6,
  'Must be a relative path, such as Music, with no leading / and no .. segments': 7,
  'Music Folder': 8,
  'Choose whether music is saved in Downtify’s built-in storage or in a StartOS shared volume that other services can use too.': 9,
  'Music already downloaded is not moved. Downtify restarts and lists only what is in the new location.': 10,
  'Downtify no longer has access to that shared volume.': 11,
  'Downtify has only Read access to the shared volume "${name}" and needs Read/write access to save music. Change its access in System > Shared Volumes.': 12,
  'Music Folder Saved': 13,
  'Downtify now saves music to ${path}. To use it in another service, such as a media server or file manager, give that service access to the same shared volume in System > Shared Volumes. A service that asks for the full path, such as Jellyfin, uses this same one.': 14,
  'Set Admin Password': 15,
  'Give the Downtify account named admin a new random password and show it once, creating that account if it was renamed or deleted. Use this on first install, and any time you are locked out.': 16,
  'This replaces the admin password and signs the admin out of every browser. Paired apps stay paired.': 17,
  'Admin Password Set': 18,
  'Use these credentials to sign in to Downtify. Save the password now: it is not shown again. You can change it later in Downtify under Settings > General.': 19,
  Username: 20,
  Password: 21,
  'Set a password for the Downtify admin account': 22,
  'Choose where Downtify saves music: its built-in storage, or a shared volume that other services can use too': 23,
  'Web UI': 24,
  'The Downtify web interface: download, organize and play music and podcasts. Phone and Subsonic apps connect here too.': 25,
  'Starting Downtify': 26,
  'Downtify no longer has access to the shared volume chosen for music. Give it Read/write access in System > Shared Volumes, or choose another location with the Music Folder action.': 27,
  'The shared volume "${name}" is unavailable (${reason}). Check that its drive or network share is connected, then start Downtify again.': 28,
  'Web Interface': 29,
  'The web interface is ready': 30,
  'The web interface is not ready': 31,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict

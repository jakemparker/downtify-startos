# Downtify

## Documentation

- [Downtify documentation](https://downtify.henriquesebastiao.com/) — downloading, the player, playlist monitoring, users, YouTube cookies, and the mobile apps.

## What you get on StartOS

One web interface to download and play music. Paste a Spotify, YouTube Music, Deezer, or SoundCloud link and Downtify saves tagged audio, with cover art and lyrics, into your music folder. The same interface serves the Downtify phone apps.

## Getting set up

1. Run **Set Admin Password**. StartOS asks for this before Downtify can start, and the button does not ask you to confirm replacing a password you have not set yet. It shows the username (`admin`) and a random password once. Save them in a password manager.
2. In **System > Shared Volumes**, create a volume named **Media** (that capitalization) on the server's disk, an external drive, or a network share. Grant it to Downtify with **read/write** access. New downloads then go to that volume's **Music** folder. You do not have to run **Music Folder** first for this name: it is the default until you save a different choice.
3. Grant **Media** to Nextcloud with read/write if you want the files in Nextcloud. They show up as external storage. Nextcloud's **External Storage** action chooses which Nextcloud users see the folder.
4. Grant **Media** to Jellyfin. Read-only is enough. Jellyfin mounts the volume at `/mnt/volumes/Media`. Add a Music library at `/mnt/volumes/Media/Music`.
5. Start Downtify, open **Web UI**, and sign in.

If you never grant a volume named Media, music stays in Downtify's own storage, which other services cannot see. Run **Music Folder** to pick a different shared volume, a different folder inside it, or that built-in storage. Music already downloaded is not moved.

## Music you already have

A folder inside Nextcloud's own storage is not part of a shared volume. To bring an existing collection along, move it in Nextcloud Files into the shared volume's Music folder, then point Jellyfin's library at `/mnt/volumes/Media/Music`.

Downtify creates files that Nextcloud and Jellyfin can read, and that Nextcloud can move or delete. If music you add through Nextcloud does not show in Downtify, run a library rescan in Downtify.

## Good to know

- **YouTube blocks.** If downloads start failing with sign-in or bot errors, upload a `cookies.txt` in Downtify's **Settings > Server**. See YouTube Cookies in the documentation.
- **Outbound downloads.** Downtify itself fetches audio and artwork from Spotify, YouTube Music, Deezer, and SoundCloud. If you publish Downtify through a tunnel so those sites do not learn your home address, send Downtify's outbound traffic through that same tunnel. Using a tunnel only because a port cannot be forwarded does not require that change.
- **Port.** The port is fixed at 8000 inside StartOS. The port field in Downtify's Settings does not change it.
- **Phone apps.** Use the Web UI address StartOS shows. For the `.local` address, the phone must trust your server's root certificate.
- **Another folder.** **Music Folder** saves the choice and restarts Downtify if it is running. It shows the path to add in Jellyfin. Every service sees the volume at `/mnt/volumes/<volume name>`.
- **Locked out?** Run **Set Admin Password** again. It replaces the admin password and shows the new one. Paired phone apps stay paired.
- **Backups.** A backup of Downtify includes its database, settings, and built-in music, but not its caches. Music on a shared volume is backed up with that volume.

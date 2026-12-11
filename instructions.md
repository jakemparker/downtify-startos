# Downtify

## Documentation

- [Downtify documentation](https://downtify.henriquesebastiao.com/): downloading, the player, playlist monitoring, users, YouTube cookies and the mobile apps.

## What you get on StartOS

A self-hosted music downloader and player with one web interface. Paste a Spotify, YouTube Music, Deezer or SoundCloud link and Downtify saves tagged audio files, with cover art and lyrics, into your music folder. The same interface serves the Downtify phone apps.

## Getting set up

1. **Set the admin password.** StartOS asks you to run **Set Admin Password** before the first start. It shows the username (`admin`) and a random password once. Save them in a password manager.
2. **Choose the music folder.** Run **Music Folder** (see below). If you skip it, music goes to Downtify's built-in storage, which no other service can see.
3. Start Downtify, open the **Web UI**, sign in, and paste a link.

## Sharing music with Nextcloud and Jellyfin

Shared volumes need StartOS 0.4.3 or later.

1. In **System > Shared Volumes**, create a volume, for example `Media`, on the server's disk, an external drive or a network share.
2. Grant it to **Downtify** with **read/write** access.
3. Grant it to **Nextcloud** (read/write). It appears in Nextcloud Files as an external storage folder (see Nextcloud's **External Storage** action to choose which Nextcloud users see it).
4. Grant it to **Jellyfin** (read-only is enough).
5. In Downtify, run **Music Folder**, choose the `Media` volume and a folder inside it, such as `Music`. Downtify restarts and saves new music to `/mnt/volumes/Media/Music`.
6. In Jellyfin, add a **Music** library pointing at `/mnt/volumes/Media/Music`. Every service sees the volume at the same `/mnt/volumes/<volume name>` path.

Downtify creates files that Nextcloud and Jellyfin can read, and that Nextcloud can move or delete. If music you add through Nextcloud doesn't show in Downtify, run a library rescan in Downtify.

**Moving existing music.** A folder inside Nextcloud's own storage is not part of a shared volume. To bring an existing collection along, open Nextcloud Files and move it from your current folder into the shared volume's folder, then point Jellyfin's library at the new path.

## Good to know

- **YouTube blocks.** If downloads start failing with sign-in or bot errors, upload a `cookies.txt` in Downtify's **Settings > Server**. See *YouTube Cookies* in the documentation.
- **Port.** The port is fixed at 8000 inside StartOS. The port field in Downtify's Settings is locked.
- **Phone apps.** Use the Web UI address StartOS shows. For the `.local` address, the phone must trust your server's root certificate.
- **Backups.** A StartOS backup of Downtify includes its database, settings and built-in music storage, but not caches. Shared volumes are backed up separately by StartOS.
- **Locked out?** Stop Downtify and run **Set Admin Password** again.

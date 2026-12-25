# Downtify

## Documentation

- [Downtify features](https://downtify.henriquesebastiao.com/features/) ([source](https://github.com/henriquesebastiao/downtify/tree/main/docs/features)) — one page per feature, with every setting explained
- [How Downtify works](https://downtify.henriquesebastiao.com/how-it-works/) ([source](https://github.com/henriquesebastiao/downtify/blob/main/docs/how-it-works.md)) — how a link becomes a tagged audio file
- [Troubleshooting](https://downtify.henriquesebastiao.com/troubleshooting/) ([source](https://github.com/henriquesebastiao/downtify/blob/main/docs/troubleshooting.md)) — common download problems and their fixes

## What you get on StartOS

- The Downtify web interface, where you download, organize and play music and podcasts. Phone apps and Subsonic apps connect to the same address.
- A random admin password in place of Downtify's default one.
- A choice of where music is saved: Downtify's built-in storage, or a folder on a StartOS shared volume that other services can use too.
- Downtify's accounts, settings, playlists and built-in music storage in StartOS backups.

## Getting set up

1. Run **Set Admin Password** and save the username and password it shows. **The password is shown only once.**
2. Decide where music is saved **before** you download anything, because music is not moved if you change this later:
   - To let other services use your music, follow [Sharing music with other services](#sharing-music-with-other-services).
   - To keep it in Downtify, run **Music Folder** and choose **Built-in storage**. No other service can see music kept there.
3. Start Downtify, open the **Web UI** and sign in.
4. Paste a link into the search bar, or type a song, album or artist, and choose what to download. **Queue** shows the progress.
5. To give other people their own sign-in, open **Settings → Users** in Downtify and add an account for each of them.

## Sharing music with other services

This is optional. A shared volume is storage that several StartOS services can use at once.

1. In StartOS, open **System → Shared Volumes** and add a volume, or pick one you already have. These steps use one named `Media`.
2. Give Downtify **Read/write** access to it, there or on Downtify's **Shared Volumes** tab.
3. Run **Music Folder** in Downtify. Under **Music Location** choose the volume, and under **Folder Inside the Shared Volume** enter a folder such as `Music`. Downtify restarts and saves new music to `/mnt/volumes/Media/Music`.
4. Give each service that should use the music access to the same volume. **Read** is enough to play it. **Read/write** also lets the service change, move and delete it.

A service that asks for a full path usually finds the volume at `/mnt/volumes/<volume name>`, as Downtify does. Some examples, all optional:

- **Jellyfin** (media server): give it **Read** access, then add a music library that points at `/mnt/volumes/Media/Music`.
- **Navidrome** (music server): give it **Read** access, then choose the volume and the `Music` folder in its **Select Music Sources** action.
- **Nextcloud** (files): give it **Read/write** access. The volume appears as a folder in Nextcloud Files. Nextcloud's **External Storage** action sets which Nextcloud users see it.

**Everyone shares the same files.** Any service with **Read/write** access can change or delete the music, and a song you delete in Downtify is gone for every service.

### Using music you already have

- **On the same shared volume:** move it into the music folder. If it doesn't appear in Downtify's **Library**, open **Settings → Library → Fix library paths** in Downtify and select **Fix paths**.
- **In another folder of that volume:** add the folder, such as `/mnt/volumes/Media/Old Music`, under **Settings → Library → Existing music folders** and select **Sync folders**. The songs stay where they are, but Downtify can change them: it adds missing lyrics, covers and genres, and can move `.lrc` lyric files.
- **In a service's own storage**, such as a personal folder in Nextcloud: it is not on the shared volume, so Downtify can't see it. Use that service to move it to the shared volume first.

## Using Downtify

### Where the music comes from

**Downtify never downloads from Spotify, and needs no Spotify account.** It reads the song, album or playlist details a link points to, then finds the matching audio on YouTube Music, or on YouTube when nothing there fits.

Under **Settings → Audio sources** you can also turn on SoundCloud, Soulseek and Deemix. Soulseek needs an slskd server of your own, and Deemix needs a Deemix server and a Deezer account.

The file format, bitrate and folder layout are under **Settings → Downloads & files**. YouTube's audio is compressed, so choosing FLAC or a higher bitrate makes files larger, not better.

### Following playlists and artists

Open **Monitor** and paste a playlist or artist link. Downtify downloads what is there now, then checks on the schedule you choose and downloads whatever is added. For an artist, that starts with their whole discography. Turn on **New releases only** to skip what is already out.

### Podcasts

Open **Podcasts** and paste an RSS feed or a Spotify show link, or search by name. Choose how many episodes to keep and how often to check for new ones. A show that exists only on Spotify can't be downloaded.

### Phone apps

There is an [Android app](https://github.com/henriquesebastiao/downtify-android) from Downtify's author and an [iPhone and iPad app](https://github.com/michaelmoskie/Downtify-IOS-Client) from a community member. Both are still in testing.

Enter the Web UI address StartOS shows, because the apps can't find Downtify by themselves on StartOS. Then sign in, or open **Settings → Apps** in Downtify and select **Pair a phone**. For the `.local` address, the phone must trust your server's root certificate.

### Subsonic apps

Apps made for Subsonic servers, such as Symfonium or Feishin, can play your library too. Open **Settings → Apps → Subsonic apps** and select **Make an app password**. In the app, add a Subsonic server with the Web UI address, your Downtify username and that app password. Your normal Downtify password doesn't work there.

### Accounts

Each account has its own likes, playlists, podcasts and followed artists. Songs are shared between accounts unless an admin turns on **Settings → Library → Each user has their own library**.

### Actions

- **Set Admin Password** replaces the password of the `admin` account and signs it out of every browser. Paired apps stay paired. If the account was renamed or deleted, it is created again.
- **Music Folder** changes where music is saved. Downtify restarts and lists only what is in the new location. **Music you already downloaded is not moved.**

## Good to know

- **Shared volumes are backed up separately.** A backup of Downtify leaves out music on a shared volume, so select the volume as well when you create a backup. A volume restored from a backup is a new volume: give Downtify access to it and choose it again in **Music Folder**.
- **Downtify won't start without its shared volume.** If the volume is offline, or Downtify no longer has **Read/write** access to it, fix that or choose another location in **Music Folder**.
- **The port can't be changed.** The port field in Downtify's settings is locked, because StartOS manages it.
- **Some features aren't available on StartOS:** single sign-on, PostgreSQL, the music trash, and turning accounts off. Without the trash, deleting a song deletes its file at once.
- **Publishing Downtify through a tunnel?** Downtify contacts YouTube and its other sources itself. To keep your home IP address private from them, send its outbound traffic through that tunnel too.

## Troubleshooting

- **Downloads fail with "Sign in to confirm you're not a bot", or explicit songs fail.** Upload a `cookies.txt` from a browser signed in to YouTube under **Settings → Audio sources → YouTube cookies**. The [YouTube cookies](https://downtify.henriquesebastiao.com/features/youtube-cookies/) page explains how to make one. Treat that file like a password.
- **Many downloads fail at once.** YouTube may be limiting you. Under **Settings → Downloads & files**, raise **Pause between downloads** and lower **Parallel downloads**.
- **"Could not find a YouTube match".** The song may not be on YouTube under that name. If you find the right video yourself, paste its YouTube link instead.
- **A Spotify mix brings in the wrong songs.** Spotify builds mixes such as Discover Weekly for one signed-in listener, and Downtify sees the signed-out version. Copy the songs to a playlist of your own and use that link.
- **You are locked out.** Run **Set Admin Password** again.

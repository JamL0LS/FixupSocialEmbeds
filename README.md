# FixupSocialEmbeds for Equicord-2

Automatically rewrite supported links just before sending or editing a Discord message. The plugin runs locally. No server bot is required.

## Install

1. Use an [Equicord-2](https://github.com/Equicord/Equicord-2) build with the `dev` feature. Standard release builds ignore external plugins. Tested on Windows with Discord Phoenix and Equicord-2 revision 49b9d616.
2. Review [fixupSocialEmbeds.js](fixupSocialEmbeds.js) and save the raw JavaScript file in the plugins folder under your Equicord home. On Windows use `%LOCALAPPDATA%\Equicord\plugins\`. Create the folder if needed. If EQUICORD_HOME is set, use its plugins folder instead.
3. Open Equicord Settings → Plugins and check that FixupSocialEmbeds is enabled. Restart Discord if it does not appear. Keep just one copy installed.

The plugin stays separate from loader updates while you use a compatible dev build. Download a new JS file to update the plugin itself. Disable it in Settings or remove the file to uninstall.

## Coverage

| Links | Primary | Backup |
| --- | --- | --- |
| X and Twitter | fixupx.com or fxtwitter.com | The other domain, same operator |
| Instagram | hhinstagram.com | eeinstagram.com |
| Reddit | vxreddit.com | old.reddit.com |
| Bluesky | fxbsky.app | bskye.app |
| Pixiv artworks | www.phixiv.net | www.ppxiv.net |
| mastodon.social public post URLs | fxmas.to | Original URL |
| TikTok videos and vm/vt links | tnktok.com | kktiktok.com |
| Facebook Reels | facebed.com | www.facebed.com, same service |
| Threads posts | fixthreads.seria.moe | fzthreads.com |
| Twitch clips | fxtwitch.seria.moe | clips.twitch.tv |
| Bilibili BV videos | fxbilibili.seria.moe | vxbilibili.com |
| YouTube Shorts | Standard YouTube watch link | Native |
| Regional Pinterest pin links | www.pinterest.com | Native |

The Hosts setting edits the original five hostname rules. Additional formats are handled in code. Unsupported paths on the original five hosts can also be rewritten. Previews depend on public access, provider availability and Discord settings.

## Privacy and limitations

On startup and every 30 minutes the plugin checks fixed public examples, contacting third-party providers from your device. It checks backups when a primary fails. Checks use a Discord preview user agent and never submit your drafts. A failed check can leave a link unchanged until the next check. A successful check cannot guarantee playback for every post.

Rewritten links are visible to recipients. Preview services can receive the path and query parameters when links are fetched. Avoid sharing private or signed URLs. Only install scripts you trust because dev builds execute JavaScript from the plugins directory.

## Attribution and license

Adapted from [FixupSocialEmbeds by patchstep](https://github.com/mia-cx/equicord-plugins/blob/2c491eb12a2001aee7b06e6519ebf569d4a29560/fixupSocialEmbeds/index.tsx). Copyright (c) 2026 Vendicated and contributors.

Modified 2026-12-29 for the native Equicord-2 loader with additional URL formats, periodic provider checks and automatic fallback routing. The JavaScript file is the editable source. Distributed under [GPL-3.0-or-later](LICENSE), without warranty. This is an independent adaptation.

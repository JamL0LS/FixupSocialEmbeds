# FixupSocialEmbeds

Rewrite social links before sending or editing Discord messages. One shared engine handles 36 site switches, tracking cleanup, public provider checks and automatic backups for supported formats. No server bot is required.

## Choose your installation

Use one version per Discord session. Disable any other link rewriter that handles the same sites. Review the code before installing. The [source ZIP](https://github.com/JamL0LS/FixupSocialEmbeds/archive/refs/heads/main.zip) contains every client version.

| Desktop client | What to install |
| --- | --- |
| [Sunbird](#sunbird) | [Sunbird JavaScript file](clients/sunbird/FixupSocialEmbeds.js) |
| [Vencord](#vencord) | [Source plugin folder](fixupSocialEmbeds) |
| [Vesktop](#vesktop) | A custom Vencord build containing the same folder |
| [Classic Equicord](#classic-equicord) | [Source plugin folder](fixupSocialEmbeds) |
| [BetterDiscord](#betterdiscord) | [BetterDiscord plugin file](clients/betterdiscord/FixupSocialEmbeds.plugin.js) |
| [Equicord-2](#equicord-2) | [Native JavaScript file](fixupSocialEmbeds.js) |

### Automatic updates for standalone desktop installs

**One-time setup.** Install your client version below first. Download the [repository ZIP](https://github.com/JamL0LS/FixupSocialEmbeds/archive/refs/heads/main.zip), extract it and open a terminal in the directory containing [updater.cjs](updater.cjs). Use Node.js 22 or newer under your normal desktop account. No npm packages are needed for the updater. You can also [download only the updater](https://raw.githubusercontent.com/JamL0LS/FixupSocialEmbeds/main/updater.cjs) if you already use the multi-client version.

Run one command for your installation. Replace quoted examples with your own paths. Use the path to the installed file for the first three clients and the root of the working source checkout for the others.

| Client | One-time command |
| --- | --- |
| Equicord-2 | <code>node updater.cjs enable equicord-2 "path/to/plugins/fixupSocialEmbeds.js"</code> |
| Sunbird | <code>node updater.cjs enable sunbird "path/to/sunbird/plugins/FixupSocialEmbeds.js"</code> |
| BetterDiscord | <code>node updater.cjs enable betterdiscord "path/to/plugins/FixupSocialEmbeds.plugin.js"</code> |
| Vencord | <code>node updater.cjs enable vencord "path/to/Vencord"</code> |
| Vesktop | <code>node updater.cjs enable vesktop "path/to/Vencord"</code> |
| Classic Equicord | <code>node updater.cjs enable equicord "path/to/Equicord"</code> |

On Windows, omit the path for the standard Equicord-2 or BetterDiscord installation. For Sunbird, use a local file installation and point to the actual installed JavaScript file, which may have a different name. Register a shared Vencord and Vesktop checkout only once. Keep Node, Git and your source checkout's build dependencies available. No injection or dependency installation runs on a timer.

**What you authorize.** Enabling updates trusts executable plugin changes published to the main branch of JamL0LS/FixupSocialEmbeds. The updater checks the public GitHub tree every six hours while you are signed in. It verifies downloaded bytes against GitHub's blob IDs. That detects mismatched downloads but does not authenticate authors or protect against a compromised repository. The updater itself stays at the version you reviewed. It runs separately from Discord and never needs a GitHub token or Discord credentials. Do not register a client-managed catalog installation or enable two updaters for the same file.

Only changed plugin files are installed. Source builds automatically run the local client build script and check the resulting desktop bundles. The updater backs up replaced files and restores them on a detected build failure. It leaves local modifications alone. A removed plugin stays removed. If a client does not hot-reload a change, it takes effect at the next normal restart. No forced restarts. Changes to client dependencies, installation locations or supported file formats can require new setup.

Use **node updater.cjs status** for the last check and storage directory, **node updater.cjs check** to check now, or **node updater.cjs disable sunbird** to unregister one client. Substitute another client ID as needed. **node updater.cjs disable all** removes the schedule and leaves plugins, backups and settings in place. Disable updates before rolling back. To restore a backup, close Discord and copy the backed-up files back to their matching locations.

The helper copies itself to the per-user FixupSocialEmbeds data directory. Windows uses Task Scheduler and LocalAppData, macOS uses a LaunchAgent and Application Support, and Linux uses a systemd user timer and XDG state storage. Windows scheduling was tested. The macOS and Linux scheduler integrations have not been run on those systems. This setup does not cover phones or browser extensions.


### Sunbird

1. Start Discord through [Sunbird](https://github.com/sunbird-tools/sunbird). Open **Settings → Sunbird → Plugins**.
2. Use **+ File** with [FixupSocialEmbeds.js](clients/sunbird/FixupSocialEmbeds.js) from the Sunbird directory, or **+ URL** with the [raw Sunbird file](https://raw.githubusercontent.com/JamL0LS/FixupSocialEmbeds/main/clients/sunbird/FixupSocialEmbeds.js).
3. Review the permissions and enable the plugin. The messages permission allows pre-send rewriting. The http permission allows public preview checks. Sunbird requires discord-write for the edit hook. This powerful permission can change requests as you. This plugin registers a PATCH filter for existing channel messages, changes only the content field and issues no Discord API requests itself.
4. Without automatic updates, use the plugin manager or replace the existing entry with the new file. Disable or remove the entry to uninstall.

Targeted at desktop Phoenix. QuickJS uses a conservative HTTP URL parser that skips explicit ports and unusual hosts. Sunbird does not expose the final media redirect headers needed for the last-resort kktiktok.com check, so this port skips it. Mobile support is unverified.

### Vencord

1. Follow [Vencord’s source setup](https://docs.vencord.dev/installing/custom-plugins/). Use a desktop source checkout with its supported Node.js and pnpm versions.
2. Extract this repository and copy its entire **fixupSocialEmbeds** folder to **src/userplugins/fixupSocialEmbeds** in the Vencord checkout. Create userplugins if necessary. Confirm that index.tsx, engine.js and native.ts are directly inside the copied folder.
3. In the Vencord checkout run **pnpm install --frozen-lockfile** and **pnpm build**. If connecting a source build to desktop Discord for the first time, follow the client installer instructions for **pnpm inject**. Skip injection for Vesktop.
4. Fully quit and reopen Discord. Enable **FixupSocialEmbeds** under **Settings → Vencord → Plugins**.

### Vesktop

1. Complete the Vencord copy and build steps above. Keep the resulting Vencord checkout and its **dist** directory in place. No Discord injection is needed.
2. In [Vesktop](https://github.com/Vencord/Vesktop), open **Vesktop Settings → Developer Options → Open Developer Settings → Vencord Location → Change**. Select the Vencord **dist** directory containing vencordDesktopMain.js, vencordDesktopPreload.js, vencordDesktopRenderer.js and vencordDesktopRenderer.css.
3. Restart Vesktop and enable **FixupSocialEmbeds** in Vencord’s plugin list. To restore stock Vencord use **Reset** in the same location picker and restart.

### Classic Equicord

1. Use the [classic Equicord source setup](https://docs.equicord.org/installing/custom-plugin/). Copy the entire **fixupSocialEmbeds** folder into the classic checkout at **src/userplugins/fixupSocialEmbeds**. If upgrading from the older five-host plugin, back up and replace that folder. Its custom host pairs are imported once on startup.
2. In the Equicord checkout run **pnpm install --frozen-lockfile** followed by **pnpm build**. For a first-time source installation, use the project’s **pnpm inject** instructions. Use only one desktop injector for a given Discord installation.
3. Quit Discord completely, reopen it and enable **FixupSocialEmbeds** under **Settings → Equicord → Plugins**.

**Manual source updates** — Keep the plugin folder in src/userplugins. Replace it when updating this plugin and rebuild after updating either project. Restart the client. Both the desktop renderer and native helper must come from the same build. Browser-only builds lack the native helper. To uninstall, disable the plugin, remove only its folder and rebuild.

### BetterDiscord

1. Save the [raw FixupSocialEmbeds.plugin.js](https://raw.githubusercontent.com/JamL0LS/FixupSocialEmbeds/main/clients/betterdiscord/FixupSocialEmbeds.plugin.js) file or extract it from **clients/betterdiscord** in the ZIP. Keep the full .plugin.js extension.
2. Open **Settings → BetterDiscord → Plugins → Open Plugins Folder**. Copy the file there and enable it. Open the plugin settings to customize sites.
3. Without automatic updates, replace the file to update. Disable and remove it to uninstall. This version uses BetterDiscord’s built-in networking, settings and patch APIs. Discord updates can rename the sendMessage and editMessage modules.

### Equicord-2

1. Use an [Equicord-2](https://github.com/Equicord/Equicord-2) build with the `dev` feature. Standard release builds ignore external plugins. Tested on Windows with Discord Phoenix and Equicord-2 revision 49b9d616.
2. Review [fixupSocialEmbeds.js](fixupSocialEmbeds.js) and save the raw JavaScript file in the plugins folder under your Equicord home. On Windows use `%LOCALAPPDATA%\Equicord\plugins\`. Create the folder if needed. If EQUICORD_HOME is set, use its plugins folder instead.
3. Open Equicord Settings → Plugins and check that FixupSocialEmbeds is enabled. Restart Discord if it does not appear. Keep just one copy installed.

The plugin stays separate from loader updates while you use a compatible dev build. Enable automatic updates above or download a new JS file to update the plugin itself. Disable it in Settings or remove the file to uninstall.

## Controls

Each of 36 site switches controls processing for that site, including tracking removal. Wrap a link in angle brackets to skip it, for example <code>&lt;https://x.com/example/status/123&gt;</code>. Inline and fenced code are skipped too.

Tracking cleanup is on by default. It removes common campaign tags such as utm_source and fbclid, plus selected site-specific share identifiers. Timestamps, clip IDs and ordinary query parameters stay intact. Known signed and tokenized links are skipped. Turn cleanup off to preserve tracking tags.

## Coverage

| Links | Primary | Backup |
| --- | --- | --- |
| X and Twitter | fixupx.com or fxtwitter.com | mbedfx.app for status links, then the other domain |
| Instagram posts and reels | hhinstagram.com | mbedfx.app, then eeinstagram.com for posts or oginstagram.com and fix.vg for Reels |
| Reddit posts and app /s/ shares | vxreddit.com | mbedfx.app, then old.reddit.com for posts or fix.vg for /s/ shares |
| redd.it post codes | embeds.now | mbedfx.app |
| Bluesky posts | embeds.now | fxbsky.app, then mbedfx.app and bskye.app |
| Pixiv artworks | www.phixiv.net | www.ppxiv.net |
| mastodon.social public post URLs | embeds.now | fxmas.to, then mbedfx.app |
| TikTok direct video links | embeds.now | mbedfx.app, tnktok.com, then kktiktok.com |
| TikTok direct photos | embeds.now | mbedfx.app, then tnktok.com |
| TikTok vm/vt short links | embeds.now | tnktok.com, then original link |
| Facebook Reels and Watch | facebed.com | mbedfx.app, then www.facebed.com |
| Facebook /share/v/ | embeds.now | mbedfx.app, then facebed.com |
| Threads.com posts | embeds.now | fixthreads.seria.moe, mbedfx.app, then fzthreads.com |
| Threads.com /share/ | embeds.now | mbedfx.app, then standard Threads route |
| Threads /t/ codes | mbedfx.app | Original URL |
| Threads.net posts | fixthreads.seria.moe | mbedfx.app, then fzthreads.com |
| Twitch clips | fxtwitch.seria.moe | mbedfx.app, then clips.twitch.tv |
| Bilibili BV videos | fxbilibili.seria.moe | vxbilibili.com |
| YouTube channel handles | embeds.now | Native |
| Plain YouTube Shorts | mbedfx.app | Standard watch link |
| Plain YouTube watch links and youtu.be (opt-in) | mbedfx.app | Native |
| YouTube Live and Shorts with playback options | Standard watch link | Native |
| Pinterest pins, including regional domains | mbedfx.app | EmbedEZ, then www.pinterest.com |
| pin.it shares (opt-in) | mbedfx.app | EmbedEZ, then original URL |
| Snapchat Spotlight | snapchatez.com | Original URL if manually bypassed |
| Imgur galleries | mbedfx.app for recognized IDs | Original link |
| Tumblr posts | tpmblr.com | txtumblr.com |
| DeviantArt artwork | fixdeviantart.com | EmbedEZ |
| Newgrounds art and portal views | newgroundsez.com | No game playback guarantee |
| SoundCloud | Native preview | Tracking cleanup only |
| Spotify tracks | fxspotify.com | open.fixspotify.com |
| Spotify albums and playlists | embeds.now | open.fixspotify.com |
| spotify.link share codes | embeds.now | fixspotify.link |
| RedNote short links (xhslink.com/o/) | fxrednote.seria.moe | EmbedEZ |
| Weibo account/post and m.weibo.cn/status links | fix.vg | weiboez.com |
| LinkedIn lnkd.in/p/ links | embeds.now | Original URL |
| LinkedIn posts and feed updates | embeds.now | fix.vg for /feed/update/urn:li:ugcPost: only |
| HoYoLAB articles | hoyo.studiobutter.io.vn | Original URL |
| MakerWorld models | embeds.now | Original URL |
| GoComics dated comic pages | fxgocomics.com | Original URL |
| PTT public board articles | fxptt.seria.moe | Original URL |
| Lemmy posts on lemmy.world | mbedfx.app | Original URL |
| Misskey notes on misskey.io | mbedfx.app | EmbedEZ |
| PeerTube watch links on framatube.org | mbedfx.app | Original URL |
| Streamable public video codes | mbedfx.app | Original URL |
| iFunny picture pages | ifunnyez.co | Manual bypass |
| Dailymotion videos and dai.ly codes (opt-in) | mbedfx.app | Original URL |
| AliExpress item pages (opt-in) | www.alimbedxpress.com | Original URL |
| Bandcamp | Native preview | Tracking cleanup only |

### How the extra previews work

The optional embeds.now routes use separate public samples for each format. They switch on as their checks pass over roughly the first two to three minutes after startup. In the meantime standard providers or the original links are used. A failed check immediately restores that format’s standard route until the next successful check. The plugin never resolves the destination of your short link while you type.

In public sample tests, embeds.now added Bluesky gallery items, Spotify track lists, engagement counts on Threads and Mastodon, and external channel buttons on YouTube. Facebook video shares, LinkedIn post shares, Spotify app links, redd.it links and Threads shares returned post-specific cards. Previews depend on the provider, the particular post and the Discord client. See the [provider format guide](https://embeds.now/).

Reddit /r/.../s/ shares use vxreddit first. Two mbedfx tests resolved to the matching posts. Short codes can hide comment targets, so use angle brackets to preserve exact destinations. Instagram /share/ links stay native because the samples returned unavailable pages. fb.watch stays native. Custom Bluesky host overrides take precedence over the enhanced route.

### mbedfx comparison

Public samples for Reddit app shares and Instagram Reels are checked separately on the new fallback services when the primary is unavailable. The fix.vg Reddit response contained the expected post ID and Discord component. Both oginstagram.com and fix.vg served MP4 bytes for a public NASA Reel. These checks cannot confirm rendering in Discord or detect a failure limited to one user post. No draft link is sent to these checks.

[mbedfx](https://github.com/shamu4life/mbedfx) returned playable MP4 responses for a YouTube Short, a Pinterest video and an Imgur gallery where imgurez returned 404. Imgurez returned 404 for both galleries in the latest check. FxImgur redirected to the homepage. Neither is used as a backup. A cold Shorts request initially returned a YouTube player instead of direct media. The Shorts check requires a media URL. Plain watch and youtu.be links already have native previews, so direct playback through mbedfx is opt-in. Links with timestamps or playlist options stay on YouTube. One pin.it video worked, but two other short links failed. Leave that option off for native handling.

Direct TikTok photos produced a multi-image gallery and a direct video returned MP4. A short video resolved, but the short photo link gave an ambiguous result even with the TikTok prefix. Neither vm nor vt uses mbedfx. Existing richer embeds.now previews remain preferred.

Backup checks run only when the corresponding provider check fails. The plugin uses public samples, not per-message lookups. A failure on an individual link does not trigger a retry. After changing an optional setting, allow the next check cycle or restart the plugin.

### Independent backup checks

- [EmbedEZ](https://embedez.com/) handles clean DeviantArt, Misskey, RedNote and Pinterest links if their usual service fails. The rewritten URL contains the encoded public post address and can open a download page. The plugin skips this fallback if a query or fragment remains after tracking cleanup. One pin.it video worked. A public board link failed on both mirrors, and short codes do not reveal the destination type. Leave pin.it disabled for boards. A second RedNote sample failed on multiple services. Individual posts can still be unavailable.
- [FixSpotify](https://github.com/evastarlight/fixspotify) resolved a spotify.link share to the matching playlist and cover image. The check validates the destination host, playlist ID and card. This sample does not establish coverage for every track or album share.
- [fix.vg](https://fix.vg/) returned a playable LinkedIn ugcPost feed video. Direct post slugs and lnkd.in shares failed, so they retain their current route. Weibo desktop and mobile links have independent image and video checks. A desktop gallery returned nine items. Until both checks for a format pass, links of that format use weiboez.com, which can open a download page.
- No independent alternative passed for every remaining site. For example, TubeFix returned an empty PeerTube video field, FixNewgrounds returned HTTP 530, and the tested Dailymotion and dai.ly alternatives failed. Existing routes remain in place.

### Additional providers

- [mbedfx](https://github.com/shamu4life/mbedfx) handles the listed public instances only. Lemmy, Misskey and Streamable use alternate attachment metadata. Some previews include translated text. PeerTube supports /w/ links on framatube.org. Other independent servers, private pages and unrecognized URL formats are left alone.
- [FxGoComics](https://github.com/shayypy/fxgocomics) supports dated comic pages. [fxptt](https://github.com/seriaati/fxptt) builds article galleries from public images. Some source images can expire independently of the post.
- Dailymotion and [AliExpress](https://github.com/Alfredooe/fixaliexpress) are off by default. Turn them on individually in plugin settings to try them. A public Dailymotion sample returned playable video, but another active one failed. Two product cards included the correct title and image, while another showed a generic placeholder. Enabling these options shares rewritten links with the selected preview provider when fetched.
- The routes from GoComics through AliExpress with background checks fall back to the original destination if no provider passes. Checks use fixed public URLs. The iFunny picture route uses a manually tested EmbedEZ redirect. It can open a download page.

### Additional formats and limitations

- MakerWorld supports public model paths such as /models/1745397 and /en/models/3534783-affordable-ram. The card can include a gallery, author, print statistics and a link back to MakerWorld. Profile fragments are preserved. Other pages stay on MakerWorld. The original link is used until the gallery check passes.

- YouTube Clips keep their clip ID on www.youtube.com. Live URLs become watch links. Single Imgur images stay native.
- TikTok photo posts stay galleries and videos stay videos. Direct photo and video links have separate checks. Each short-link prefix (vm and vt) requires both a multi-image gallery and video metadata from the same provider. Short codes do not reveal post type, so only explicit /video/ URLs can use the final kktiktok.com fallback. If no compatible service passes, the original destination is preserved. Image count and playback depend on Discord and the provider.
- Instagram Stories stay native by default. Enable the experimental Story option for public username and numeric story ID links via oginstagram.com. The plugin cannot detect private posts or recover expired content. Actual Story playback was not verified.
- Snapchat, Newgrounds and iFunny use EmbedEZ redirects. These routes were checked manually and have no background failover. The provider may open a download page when clicked. Disable individual sites to avoid those redirects.
- Some services share infrastructure. Facebook Watch and the fallback for Spotify playlists share checks with other formats. A healthy example cannot guarantee every format.

The Hosts setting edits the original five hostname rules. Additional formats are handled in code. Unsupported paths on the original five hosts can also be rewritten. Previews depend on public access, provider availability and Discord settings.

## Privacy and limitations

On startup and every 30 minutes the plugin checks up to 51 primary routes (55 requests including both Weibo media types and both media types for each TikTok short-link prefix) in small batches using fixed public examples, contacting third-party providers from your device. The plugin also monitors standard providers for fallback. Checks use a Discord preview user agent and never submit your drafts. A failed check can leave a link unchanged until the next check. A successful check cannot guarantee playback for every post.

Rewritten links are visible to recipients. Preview services can receive the path and query parameters when links are fetched. Avoid sharing private or signed URLs. Only install scripts you trust because dev builds execute JavaScript from the plugins directory.

## Testing and provider choices

Run **node test.cjs** for the offline send/edit and settings checks. No Discord account or network is needed. Live checks inspect preview data and do not post messages. Providers were evaluated on 2026-12-29 using public examples. This is not a guarantee of Discord playback.

Native metadata was sufficient for SoundCloud and Bandcamp. A separate server would add reliability and privacy costs without a clear benefit. A custom slideshow renderer could add video playback, but would require hosting, conversion capacity, abuse controls and permission to process the media. No conversion service is bundled. Public Story links are short-lived, so maintaining a dedicated proxy is unlikely to pay off.

Provider references include [FixTweetBot's directory](https://github.com/Kyrela/FixTweetBot/blob/cb43460/FIXERS.md), [Embed Fixer](https://github.com/seriaati/embed-fixer), [FxTikTok](https://github.com/okdargy/fxTikTok) and [OGInstagram](https://github.com/seirenkr/OGInstagram).

## Checking your installation

In a private test channel you control, send **https://x.com/jack/status/20** and check the sent URL. With default settings and a healthy provider it should use fixupx.com. Edit the same message to contain the original link again. Confirm that the edited URL is rewritten too. Wrap the link in angle brackets to bypass conversion. Full provider checks take a few minutes. If a URL stays unchanged, check the site toggle and whether another rewriter is enabled.

## Building and testing the ports

The root **fixupSocialEmbeds.js** is both the Equicord-2 plugin and the shared engine. Edit that file and the templates in **adapters**, then run **node build.cjs** from the repository root. The generator makes the standalone Sunbird and BetterDiscord plugins, the Vencord-compatible folder and a list of exact public health-check URLs for the native helper. It does not contact providers. Commit the regenerated files with the source.

Run **node test-updater.cjs** for offline update, file integrity, local edit and rollback tests. Maintainers should run **node build.cjs** and commit all generated client files in the same change before publishing to main. Users with automatic updates enabled do not need to run these build commands.

Run **node test.cjs** to exercise the shared engine. For the adapter tests, install the test dependencies locally with **npm install --no-save --ignore-scripts typescript@5.9.3 quickjs-emscripten@0.31.0** and run **node test-clients.cjs**. Set the optional CLIENT_SOURCES environment variable to the parent of Git checkouts named Vencord, Vesktop, Equicord and BetterDiscord, with Vencord already built, to use the clients’ own message event code, Vesktop directory validator and BetterDiscord patcher in the tests.

| Client | Validation performed |
| --- | --- |
| Sunbird | QuickJS with simulated Phoenix APIs based on c0b1d4a34 and 6daecf5. Send, edit path filtering, metadata preservation, toggles and unload. |
| Vencord 39263b0 and classic Equicord 3da8577 | Desktop builds, TypeScript checks, message listeners and native URL allowlist. |
| Vesktop 1fa1437 | Vencord desktop output passed the install-directory validator. Send and edit tests used the Vencord message API. |
| BetterDiscord 9f00f99 | Loader-compatible module with the project’s patcher and simulated Discord actions. Settings, send, both edit argument formats and unpatching. |

These five ports were tested in isolated environments without signing into Discord or posting live messages. Actual preview rendering, live Discord module discovery and client UI integration remain unverified. Equicord-2 was separately loaded on Windows.


## Attribution and license

Adapted from [FixupSocialEmbeds by patchstep](https://github.com/mia-cx/equicord-plugins/blob/2c491eb12a2001aee7b06e6519ebf569d4a29560/fixupSocialEmbeds/index.tsx). Copyright (c) 2026 Vendicated and contributors.

Modified 2026-12-29 for the native Equicord-2 loader with additional URL formats, periodic provider checks and automatic fallback routing. The multi-client ports and build scripts share the same license. Distributed under [GPL-3.0-or-later](LICENSE), without warranty. This is an independent adaptation.


# FixupSocialEmbeds for Equicord-2

Automatically rewrite supported links just before sending or editing a Discord message. The plugin runs locally. No server bot is required.

## Install

1. Use an [Equicord-2](https://github.com/Equicord/Equicord-2) build with the `dev` feature. Standard release builds ignore external plugins. Tested on Windows with Discord Phoenix and Equicord-2 revision 49b9d616.
2. Review [fixupSocialEmbeds.js](fixupSocialEmbeds.js) and save the raw JavaScript file in the plugins folder under your Equicord home. On Windows use `%LOCALAPPDATA%\Equicord\plugins\`. Create the folder if needed. If EQUICORD_HOME is set, use its plugins folder instead.
3. Open Equicord Settings → Plugins and check that FixupSocialEmbeds is enabled. Restart Discord if it does not appear. Keep just one copy installed.

The plugin stays separate from loader updates while you use a compatible dev build. Download a new JS file to update the plugin itself. Disable it in Settings or remove the file to uninstall.

## Controls

Each of 36 site switches controls processing for that site, including tracking removal. Wrap a link in angle brackets to skip it, for example <code>&lt;https://x.com/example/status/123&gt;</code>. Inline and fenced code are skipped too.

Tracking cleanup is on by default. It removes common campaign tags such as utm_source and fbclid, plus selected site-specific share identifiers. Timestamps, clip IDs and ordinary query parameters stay intact. Known signed and tokenized links are skipped. Turn cleanup off to preserve tracking tags.

## Coverage

| Links | Primary | Backup |
| --- | --- | --- |
| X and Twitter | fixupx.com or fxtwitter.com | mbedfx.app for status links, then the other domain |
| Instagram posts and reels | hhinstagram.com | mbedfx.app for /p/ and /reel/, then eeinstagram.com |
| Reddit posts and app /s/ shares | vxreddit.com | mbedfx.app for subreddit posts and /s/ shares, then old.reddit.com |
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
| Imgur galleries | mbedfx.app for recognized IDs | imgurez.com |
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

[mbedfx](https://github.com/shamu4life/mbedfx) returned playable MP4 responses for a YouTube Short, a Pinterest video and an Imgur gallery where imgurez returned 404. Another Imgur gallery worked with both providers. A cold Shorts request initially returned a YouTube player instead of direct media. The Shorts check requires a media URL. Plain watch and youtu.be links already have native previews, so direct playback through mbedfx is opt-in. Links with timestamps or playlist options stay on YouTube. One pin.it video worked, but two other short links failed. Leave that option off for native handling.

Direct TikTok photos produced a multi-image gallery and a direct video returned MP4. A short video resolved, but the short photo link gave an ambiguous result even with the TikTok prefix. Neither vm nor vt uses mbedfx. Existing richer embeds.now previews remain preferred.

Backup checks run only when the corresponding provider check fails. The plugin uses public samples, not per-message lookups. A failure on an individual link does not trigger a retry. After changing an optional setting, allow the next check cycle or restart the plugin.

### Independent backup checks

- [EmbedEZ](https://embedez.com/) handles clean DeviantArt, Misskey, RedNote and Pinterest links if their usual service fails. The rewritten URL contains the encoded public post address and can open a download page. The plugin skips this fallback if a query or fragment remains after tracking cleanup. One pin.it video worked and two shares failed. A second RedNote sample failed on multiple services. Individual posts can still be unavailable.
- [FixSpotify](https://github.com/evastarlight/fixspotify) resolved a spotify.link share to the matching playlist and cover image. The check validates the destination host, playlist ID and card. This sample does not establish coverage for every track or album share.
- [fix.vg](https://fix.vg/) returned a playable LinkedIn ugcPost feed video. Direct post slugs and lnkd.in shares failed, so they retain their current route. Weibo desktop and mobile links have independent image and video checks. A desktop gallery returned nine items. Until both checks for a format pass, links of that format use weiboez.com, which can open a download page.
- No independent alternative passed for every remaining site. For example, TubeFix returned an empty PeerTube video field, FixNewgrounds returned HTTP 530, and the tested Dailymotion and dai.ly alternatives failed. Existing routes remain in place.

### Additional providers

- [mbedfx](https://github.com/shamu4life/mbedfx) handles the listed public instances only. Lemmy, Misskey and Streamable use alternate attachment metadata. Some previews include translated text. PeerTube supports /w/ links on framatube.org. Other independent servers, private pages and unrecognized URL formats are left alone.
- [FxGoComics](https://github.com/shayypy/fxgocomics) supports dated comic pages. [fxptt](https://github.com/seriaati/fxptt) builds article galleries from public images. Some source images can expire independently of the post.
- Dailymotion and [AliExpress](https://github.com/Alfredooe/fixaliexpress) are off by default. Turn them on individually in plugin settings to try them. A public Dailymotion sample returned playable video, but another active one failed. Two product cards included the correct title and image, while another showed a generic placeholder. Enabling these options shares rewritten links with the selected preview provider when fetched.
- The routes from GoComics through AliExpress with background checks fall back to the original destination if no provider passes. Checks use fixed public URLs. The iFunny picture route uses the same manually tested EmbedEZ redirect approach as Imgur. It can open a download page.

### Additional formats and limitations

- MakerWorld supports public model paths such as /models/1745397 and /en/models/3534783-affordable-ram. The card can include a gallery, author, print statistics and a link back to MakerWorld. Profile fragments are preserved. Other pages stay on MakerWorld. The original link is used until the gallery check passes.

- YouTube Clips keep their clip ID on www.youtube.com. Live URLs become watch links. Single Imgur images stay native.
- TikTok photo posts stay galleries and videos stay videos. Direct photo and video links have separate checks. Each short-link prefix (vm and vt) requires both a multi-image gallery and video metadata from the same provider. Short codes do not reveal post type, so only explicit /video/ URLs can use the final kktiktok.com fallback. If no compatible service passes, the original destination is preserved. Image count and playback depend on Discord and the provider.
- Instagram Stories stay native by default. Enable the experimental Story option for public username and numeric story ID links via oginstagram.com. The plugin cannot detect private posts or recover expired content. Actual Story playback was not verified.
- Snapchat, Newgrounds, iFunny and the Imgur fallback use EmbedEZ redirects. These routes were checked manually and have no background failover. The provider may open a download page when clicked. Disable individual sites to avoid those redirects.
- Some services share infrastructure. Facebook Watch and the fallback for Spotify playlists share checks with other formats. A healthy example cannot guarantee every format.

The Hosts setting edits the original five hostname rules. Additional formats are handled in code. Unsupported paths on the original five hosts can also be rewritten. Previews depend on public access, provider availability and Discord settings.

## Privacy and limitations

On startup and every 30 minutes the plugin checks up to 51 primary routes (55 requests including both Weibo media types and both media types for each TikTok short-link prefix) in small batches using fixed public examples, contacting third-party providers from your device. The plugin also monitors standard providers for fallback. Checks use a Discord preview user agent and never submit your drafts. A failed check can leave a link unchanged until the next check. A successful check cannot guarantee playback for every post.

Rewritten links are visible to recipients. Preview services can receive the path and query parameters when links are fetched. Avoid sharing private or signed URLs. Only install scripts you trust because dev builds execute JavaScript from the plugins directory.

## Testing and provider choices

Run **node test.cjs** for the offline send/edit and settings checks. No Discord account or network is needed. Live checks inspect preview data and do not post messages. Providers were evaluated on 2026-12-29 using public examples. This is not a guarantee of Discord playback.

Native metadata was sufficient for SoundCloud and Bandcamp. A separate server would add reliability and privacy costs without a clear benefit. A custom slideshow renderer could add video playback, but would require hosting, conversion capacity, abuse controls and permission to process the media. No conversion service is bundled. Public Story links are short-lived, so maintaining a dedicated proxy is unlikely to pay off.

Provider references include [FixTweetBot's directory](https://github.com/Kyrela/FixTweetBot/blob/cb43460/FIXERS.md), [Embed Fixer](https://github.com/seriaati/embed-fixer), [FxTikTok](https://github.com/okdargy/fxTikTok) and [OGInstagram](https://github.com/seirenkr/OGInstagram).

## Attribution and license

Adapted from [FixupSocialEmbeds by patchstep](https://github.com/mia-cx/equicord-plugins/blob/2c491eb12a2001aee7b06e6519ebf569d4a29560/fixupSocialEmbeds/index.tsx). Copyright (c) 2026 Vendicated and contributors.

Modified 2026-12-29 for the native Equicord-2 loader with additional URL formats, periodic provider checks and automatic fallback routing. The JavaScript file is the editable source. Distributed under [GPL-3.0-or-later](LICENSE), without warranty. This is an independent adaptation.


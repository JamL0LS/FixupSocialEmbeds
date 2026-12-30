// SPDX-License-Identifier: GPL-3.0-or-later
import type { IpcMainInvokeEvent } from "electron";

// Generated from public health checks. Never expose arbitrary network access via IPC.
const probes = new Set<string>([
    "https://bskye.app/profile/pfrazee.com/post/3lech75aa7k2f",
    "https://clips.twitch.tv/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
    "https://eeinstagram.com/p/BsOGulcndj-/",
    "https://embedez.com/download?q=https%3A%2F%2Fmisskey.io%2Fnotes%2Fap7sliijot1f03nr",
    "https://embedez.com/download?q=https%3A%2F%2Fpin.it%2FWD7abRnqf",
    "https://embedez.com/download?q=https%3A%2F%2Fwww.deviantart.com%2Feneakelo%2Fart%2FMinimalist-Mountain-Landscape-1178589527",
    "https://embedez.com/download?q=https%3A%2F%2Fwww.pinterest.com%2Fpin%2F1060738518503398158%2F",
    "https://embedez.com/download?q=https%3A%2F%2Fxhslink.com%2Fo%2FUYLfsAOonh",
    "https://embeds.now/bsky.app/profile/pfrazee.com/post/3lech75aa7k2f",
    "https://embeds.now/facebook.com/share/v/1GdMNgXLSG/",
    "https://embeds.now/linkedin.com/feed/update/urn:li:ugcPost:7523059704806273027/",
    "https://embeds.now/lnkd.in/p/eXW-3-RF",
    "https://embeds.now/makerworld.com/en/models/3534783-affordable-ram",
    "https://embeds.now/mastodon.social/@wonderofscience/110723800573904226",
    "https://embeds.now/open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
    "https://embeds.now/open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
    "https://embeds.now/redd.it/92dd8",
    "https://embeds.now/spotify.link/zu1pVRAg6Db",
    "https://embeds.now/threads.com/@zuck/post/DTa3-B1EbTp",
    "https://embeds.now/threads.com/share/EMVx6cDLh",
    "https://embeds.now/tiktok.com/@pointedblind0/photo/7660087732982517006",
    "https://embeds.now/tiktok.com/@to3a6hn/video/7691524601595088136",
    "https://embeds.now/youtube.com/@NASA",
    "https://facebed.com/reel/578721235067082",
    "https://fix.vg/instagram.com/reel/DggJ6HXJodo/",
    "https://fix.vg/linkedin.com/feed/update/urn:li:ugcPost:7523059704806273027/",
    "https://fix.vg/m.weibo.cn/status/PuFIHwypn",
    "https://fix.vg/m.weibo.cn/status/PuuM33YS9",
    "https://fix.vg/reddit.com/r/comics/s/TjDGhcl22d",
    "https://fix.vg/weibo.com/7405254778/PuFIHwypn",
    "https://fix.vg/weibo.com/7405254778/PuuM33YS9",
    "https://fixdeviantart.com/eneakelo/art/Minimalist-Mountain-Landscape-1178589527",
    "https://fixspotify.link/zu1pVRAg6Db",
    "https://fixthreads.seria.moe/@zuck/post/DTa3-B1EbTp",
    "https://fixupx.com/jack/status/20",
    "https://fxbilibili.seria.moe/video/BV1SMaJ6nETt",
    "https://fxbsky.app/profile/pfrazee.com/post/3lech75aa7k2f",
    "https://fxgocomics.com/garfield/2024/01/01",
    "https://fxmas.to/mastodon.social/@wonderofscience/110723800573904226",
    "https://fxptt.seria.moe/bbs/C_Chat/M.1745505996.A.757.html",
    "https://fxrednote.seria.moe/o/UYLfsAOonh",
    "https://fxspotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
    "https://fxtwitch.seria.moe/clip/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
    "https://fxtwitter.com/jack/status/20",
    "https://fzthreads.com/@zuck/post/DTa3-B1EbTp",
    "https://hhinstagram.com/p/BsOGulcndj-/",
    "https://hoyo.studiobutter.io.vn/article/47787792",
    "https://kktiktok.com/@willsmith/video/7032216839878905134",
    "https://mbedfx.app/@pointedblind0/photo/7660087732982517006",
    "https://mbedfx.app/@to3a6hn/video/7691524601595088136",
    "https://mbedfx.app/@zuck/post/DTa3-B1EbTp",
    "https://mbedfx.app/comments/92dd8",
    "https://mbedfx.app/dm/x8ocv9e",
    "https://mbedfx.app/framatube.org/w/s3zLHRFn76KcDmuTsoDUXB",
    "https://mbedfx.app/im/gallery/A61SaA1",
    "https://mbedfx.app/jNQXAC9IVRw",
    "https://mbedfx.app/jack/status/20",
    "https://mbedfx.app/lemmy.world/post/30994085",
    "https://mbedfx.app/mastodon.social/@wonderofscience/110723800573904226",
    "https://mbedfx.app/misskey.io/notes/ap7sliijot1f03nr",
    "https://mbedfx.app/p/BsOGulcndj-/",
    "https://mbedfx.app/pin.it/WD7abRnqf",
    "https://mbedfx.app/pin/1060738518503398158/",
    "https://mbedfx.app/profile/pfrazee.com/post/3lech75aa7k2f",
    "https://mbedfx.app/r/comics/s/TjDGhcl22d",
    "https://mbedfx.app/r/pics/comments/92dd8/test_post_please_ignore/",
    "https://mbedfx.app/reel/578721235067082",
    "https://mbedfx.app/reel/DggJ6HXJodo/",
    "https://mbedfx.app/share/v/1GdMNgXLSG/",
    "https://mbedfx.app/shorts/8OD-2bQVimk",
    "https://mbedfx.app/st/5awx0",
    "https://mbedfx.app/th/share/EMVx6cDLh",
    "https://mbedfx.app/th/t/DTa3-B1EbTp",
    "https://mbedfx.app/tw/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
    "https://mbedfx.app/watch?v=578721235067082",
    "https://mbedfx.app/watch?v=jNQXAC9IVRw",
    "https://oginstagram.com/reel/DggJ6HXJodo/",
    "https://old.reddit.com/r/pics/comments/92dd8/test_post_please_ignore/",
    "https://open.fixspotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
    "https://open.fixspotify.com/playlist/29X5jraZJzOuSNF45dhca5",
    "https://open.fixspotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
    "https://tnktok.com/@pointedblind0/photo/7660087732982517006",
    "https://tnktok.com/@to3a6hn/video/7691524601595088136",
    "https://tpmblr.com/mikf123/172687798174",
    "https://txtumblr.com/mikf123/172687798174",
    "https://vm.embeds.now/ZS4Pknr1x/",
    "https://vm.embeds.now/ZSbyuXQJu/",
    "https://vm.tnktok.com/ZS4Pknr1x/",
    "https://vm.tnktok.com/ZSbyuXQJu/",
    "https://vt.embeds.now/ZS4Pknr1x/",
    "https://vt.embeds.now/ZSbyuXQJu/",
    "https://vt.tnktok.com/ZS4Pknr1x/",
    "https://vt.tnktok.com/ZSbyuXQJu/",
    "https://vxbilibili.com/video/BV1SMaJ6nETt",
    "https://vxreddit.com/r/pics/comments/92dd8/test_post_please_ignore/",
    "https://www.alimbedxpress.com/item/1005007883702652.html",
    "https://www.facebed.com/reel/578721235067082",
    "https://www.phixiv.net/artworks/124748386",
    "https://www.ppxiv.net/artworks/124748386"
]);
export async function checkPreview(_: IpcMainInvokeEvent, url: string) {
    if (!probes.has(url)) return null;
    const headers: Record<string, string> = { "User-Agent": "Discordbot/2.0 (+https://discordapp.com)" };
    if (url.startsWith("https://kktiktok.com/")) headers.Range = "bytes=0-127";
    try {
        const response = await fetch(url, { headers, redirect: "manual", signal: AbortSignal.timeout(12000) });
        const mime = response.headers.get("content-type") || "";
        const location = response.headers.get("location");
        let body = "";
        if (response.ok && !mime.startsWith("video/") && response.body) {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let size = 0;
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.length;
                if (size > 2000000) { await reader.cancel(); return null; }
                body += decoder.decode(value, { stream: true });
            }
            body += decoder.decode();
        } else await response.body?.cancel();
        return { ok: response.ok, status: response.status, url, mime, location, body };
    } catch { return null; }
}

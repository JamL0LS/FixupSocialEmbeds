const assert = require("node:assert/strict");
let plugin,
  count = 0;
global.equicord = {
  OptionType: { STRING: "string", BOOLEAN: "boolean" },
  definePluginSettings: (defs) => ({
    store: Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, v.default])),
  }),
  definePlugin: (p) => (plugin = p),
};
require("./fixupSocialEmbeds.js");
const settings = plugin.settings.store;
const originalHosts = settings.hosts;
global.setTimeout = (resolve) => queueMicrotask(resolve); // Skip real pacing in offline tests.
function check(input, expected = input) {
  for (const run of [
    (m) => plugin.onBeforeMessageSend("", m),
    (m) => plugin.onBeforeMessageEdit("", "", m),
  ]) {
    const m = { content: input };
    run(m);
    assert.equal(m.content, expected);
    count++;
  }
}
const rows = [
  ["Snapchat", "www.snapchat.com/spotlight/W7_abcdefghijklmn", "snapchatez.com/spotlight/W7_abcdefghijklmn"],
  ["Imgur", "imgur.com/gallery/title-123", "imgur.com/gallery/title-123"],
  ["Tumblr", "abc.tumblr.com/post/123/test", "tpmblr.com/abc/123/test"],
  ["DeviantArt", "www.deviantart.com/artist/art/Title-123", "fixdeviantart.com/artist/art/Title-123"],
  ["Newgrounds", "www.newgrounds.com/portal/view/123", "newgroundsez.com/portal/view/123"],
  ["SoundCloud", "soundcloud.com/user/track", "soundcloud.com/user/track"],
  ["Spotify", "open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT", "fxspotify.com/track/4cOdK2wGLETKBW3PvgPWqT"],
  [
    "Spotify",
    "open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
    "open.fixspotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
  ],
  ["RedNote", "xhslink.com/o/UYLfsAOonh", "fxrednote.seria.moe/o/UYLfsAOonh"],
  ["Weibo", "weibo.com/123/abcd", "weiboez.com/123/abcd"],
  ["LinkedIn", "www.linkedin.com/posts/example", "embeds.now/linkedin.com/posts/example"],
  ["HoYoLAB", "www.hoyolab.com/article/123", "hoyo.studiobutter.io.vn/article/123"],
  ["Bandcamp", "artist.bandcamp.com/album/abc", "artist.bandcamp.com/album/abc"],
  ["Facebook", "facebook.com/watch/?v=123", "facebed.com/watch/?v=123"],
  ["TikTok", "www.tiktok.com/@test/photo/123", "embeds.now/tiktok.com/@test/photo/123"],
  ["YouTube", "m.youtube.com/clip/Ugkx123456789", "www.youtube.com/clip/Ugkx123456789"],
  ["YouTube", "youtube.com/live/abcdefghijk", "www.youtube.com/watch?v=abcdefghijk"],
  ["Instagram", "instagram.com/reel/id", "hhinstagram.com/reel/id"],
  ["X", "www.x.com/test/status/1", "fixupx.com/test/status/1"],
];
for (const [site, source, target] of rows) {
  const input = "https://" + source + (source.includes("?") ? "&" : "?") + "utm_source=share#ref";
  check(input, "https://" + target + "#ref");
  check("<" + input + ">");
  settings[site] = false;
  check(input);
  settings[site] = true;
}
check("https://instagram.com/stories/test/123");
settings.instagramStories = true;
check("https://instagram.com/stories/test/123", "https://oginstagram.com/stories/test/123");
check("https://instagram.com/stories/highlights/123");
check("https://x.com/a?sig=secret&utm_source=abc");
check("https://example.org/x?utm_medium=abc");
check("https://x.com/a?utm_campaign=x&lang=en#id", "https://fixupx.com/a?lang=en#id");
check("https://youtu.be/abcdefghijk?si=a&t=42", "https://youtu.be/abcdefghijk?t=42");
check("<https://x.com/a> https://x.com/b", "<https://x.com/a> https://fixupx.com/b");
check(String.fromCharCode(96) + "https://x.com/a" + String.fromCharCode(96));
settings.stripTracking = false;
check("https://x.com/a?utm_source=s", "https://fixupx.com/a?utm_source=s");
// Simulate provider responses without network access or sending a message.
async function failover() {
  let tick,
    mode = "primary";
  const log = console.log;
  global.setInterval = (fn) => {
    tick = fn;
    return 1;
  };
  global.fetch = async (url) => {
    const h = new URL(url).hostname;
    if (h === "kktiktok.com")
      return {
        url: "https://v16m.tiktokcdn-us.com/media",
        ok: true,
        status: 206,
        headers: {
          get: (k) => (k === "content-type" ? (mode === "audio" ? "audio/mpeg" : "video/mp4") : null),
        },
      };
    if (!/tnktok\.com$|embeds\.now$/.test(h) || url.includes("linkedin")) throw Error("offline");
    const primary = h.endsWith("embeds.now");
    const photo = url.includes("/photo/") || url.includes("ZS4Pknr1x");
    if (["last", "audio"].includes(mode) || (primary && mode === "backup")) throw Error("offline");
    let html = photo
      ? "7660087732982517006 " +
        (primary
          ? '<script id="discord:component-embed" type="application/json">{"component":{"components":[{"type":12,"items":[{},{}]}]}}</script>'
          : 'og:image" og:image"')
      : '7691524601595088136 og:video"';
    if (mode === "badGallery" && primary && photo) html = '7660087732982517006 og:image"';
    if (mode === "badVideo" && primary && !photo) html = "7691524601595088136";
    return { url, ok: true, text: () => html };
  };
  console.log = () => {};
  try {
    plugin.start();
    await new Promise((resolve) => setImmediate(resolve));
    for (const phase of ["primary", "badGallery", "badVideo", "backup", "last", "audio", "primary"]) {
      mode = phase;
      await tick();
      const down = mode === "last" || mode === "audio";
      for (const prefix of ["vm", "vt"]) {
        const input = "https://" + prefix + ".tiktok.com/Example/?a=1#tag";
        check(
          input,
          down ? input : input.replace("tiktok.com", mode === "primary" ? "embeds.now" : "tnktok.com"),
        );
      }
      for (const kind of ["video", "photo"]) {
        const input = "https://www.tiktok.com/@example/" + kind + "/123";
        const fail = mode === "backup" || mode === (kind === "video" ? "badVideo" : "badGallery");
        const dest = down
          ? mode === "last" && kind === "video"
            ? "kktiktok.com"
            : "www.tiktok.com"
          : fail
            ? "tnktok.com"
            : "embeds.now/tiktok.com";
        check(input, input.replace("www.tiktok.com", dest));
      }
    }
  } finally {
    console.log = log;
  }
}
async function extraRoutes() {
  const cases = [
    [
      "Bluesky",
      "bsky.app/profile/pfrazee.com/post/3lech75aa7k2f",
      "kit pics",
      "fxbsky.app/profile/pfrazee.com/post/3lech75aa7k2f",
    ],
    ["Reddit", "redd.it/92dd8", "test post please ignore upvotes"],
    [
      "Spotify",
      "open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
      "scorpion tracks",
      "open.fixspotify.com/album/1ATL5GLyefJaxhQzSPVrLX",
    ],
    [
      "Spotify",
      "open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
      "37i9dQZF1DXcBWIGoYBM5M tracks",
      "open.fixspotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
    ],
    ["Spotify", "spotify.link/zu1pVRAg6Db", "29X5jraZJzOuSNF45dhca5 tracks"],
    ["LinkedIn", "lnkd.in/p/eXW-3-RF", "alain terim og:image"],
    ["Threads", "threads.com/share/EMVx6cDLh", "raven.faerie", "fixthreads.seria.moe/share/EMVx6cDLh"],
    [
      "Threads",
      "threads.com/@zuck/post/DTa3-B1EbTp",
      "@zuck replies",
      "fixthreads.seria.moe/@zuck/post/DTa3-B1EbTp",
    ],
    [
      "Facebook",
      "facebook.com/share/v/1GdMNgXLSG/",
      "1GdMNgXLSG og:video",
      "facebed.com/share/v/1GdMNgXLSG/",
    ],
    [
      "Mastodon",
      "mastodon.social/@wonderofscience/110723800573904226",
      "wonder of science og:video",
      "fxmas.to/mastodon.social/@wonderofscience/110723800573904226",
    ],
    ["MakerWorld", "makerworld.com/en/models/3534783-affordable-ram", "affordable ram"],
    ["YouTube", "youtube.com/@NASA", "@nasa nasa.gov"],
  ];
  const saved = console.log;
  let tick,
    failed = false;
  global.setInterval = (f) => {
    tick = f;
    return 1;
  };
  global.fetch = async (url) => {
    const { hostname, pathname } = new URL(url);
    const sample = cases.find((row) => row[1] === pathname.slice(1));
    let html =
      "test post please ignore kit pics og: double og:video scorpion og:image @zuck wonder of science";
    if (hostname === "embeds.now" && sample) {
      html = failed
        ? "generic error page"
        : sample[2] +
          '<script id="discord:component-embed">{"component":{"components":[{"type":12,"items":[{},{}]}]}}</script>';
    }
    return { url, ok: true, text: () => html };
  };
  try {
    console.log = () => {};
    settings.stripTracking = true;
    plugin.start();
    await new Promise((resolve) => setImmediate(resolve));
    for (const state of [false, true, false]) {
      failed = state;
      await tick();
      for (const [site, path, , fallback = path] of cases) {
        const source = "https://" + path + "?utm_source=abc&lang=en#ref";
        check(source, "https://" + (failed ? fallback : "embeds.now/" + path) + "?lang=en#ref");
        check("<" + source + ">");
        settings[site] = false;
        check(source);
        settings[site] = true;
      }
    }
    check("https://instagram.com/share/reel/abc");
    check("https://lnkd.in/not-a-post");
    check("https://pin.it/7mbUz5Bqd");
    check("https://youtube.com/@NASA/videos");
    for (const path of [
      "/models/1745397",
      "/en/models/2099599",
      "/de/models/3534783-affordable-ram",
      "/zh-cn/models/123-name/",
    ]) {
      check(
        "https://www.makerworld.com" + path + "?utm_source=test#profileId-123",
        "https://embeds.now/makerworld.com" + path + "#profileId-123",
      );
    }
    for (const path of ["/models", "/models/abc", "/models/123/edit", "/en/@creator", "/en/collections/1"])
      check("https://makerworld.com" + path);
    check("https://notmakerworld.com/models/123");
    check("https://makerworld.com/models/123?token=private");
    check("https://reddit.com/r/test/s/test", "https://vxreddit.com/r/test/s/test");
    settings.hosts = "bsky.app=custom.example";
    check("https://" + cases[0][1], "https://custom.example/profile/pfrazee.com/post/3lech75aa7k2f");
  } finally {
    console.log = saved;
  }
}
async function moreSites() {
  const samples = [
    [
      "GoComics",
      "www.gocomics.com/garfield/2024/01/01",
      "fxgocomics.com/garfield/2024/01/01",
      "garfield featureassets.gocomics.com",
    ],
    [
      "PTT",
      "www.ptt.cc/bbs/C_Chat/M.1745505996.A.757.html",
      "fxptt.seria.moe/bbs/C_Chat/M.1745505996.A.757.html",
      'ns2 <script id="discord:component-embed">{"component":{"components":[{"type":12,"items":[{},{}]}]}}</script>',
    ],
    [
      "Lemmy",
      "lemmy.world/post/30994085",
      "mbedfx.app/lemmy.world/post/30994085",
      "helmcken falls application/activity+json",
    ],
    [
      "Misskey",
      "misskey.io/notes/ap7sliijot1f03nr",
      "mbedfx.app/misskey.io/notes/ap7sliijot1f03nr",
      "sumiyakimelon application/activity+json",
    ],
    [
      "PeerTube",
      "framatube.org/w/s3zLHRFn76KcDmuTsoDUXB",
      "mbedfx.app/framatube.org/w/s3zLHRFn76KcDmuTsoDUXB",
      "framasoft og:video",
    ],
    [
      "Streamable",
      "streamable.com/5awx0",
      "mbedfx.app/st/5awx0",
      "streamable video #5awx0 application/activity+json",
    ],
    ["Dailymotion", "www.dailymotion.com/video/x8ocv9e", "mbedfx.app/dm/x8ocv9e", "fortune og:video"],
    [
      "AliExpress",
      "www.aliexpress.com/item/1005007883702652.html",
      "www.alimbedxpress.com/item/1005007883702652.html",
      "filament og:image",
    ],
    ["iFunny", "ifunny.co/picture/test-123", "ifunnyez.co/picture/test-123", ""],
    ["Dailymotion", "dai.ly/x8ocv9e", "mbedfx.app/dm/x8ocv9e", "fortune og:video"],
  ];
  for (const [site, input] of samples)
    if (["Dailymotion", "AliExpress"].includes(site)) check("https://" + input);
  settings.Dailymotion = settings.AliExpress = true;
  let tick,
    down = false;
  global.setInterval = (fn) => {
    tick = fn;
    return 1;
  };
  global.fetch = async (url) => {
    const sample = samples.find((row) => "https://" + row[2] === url);
    if (!sample || down) throw Error("offline");
    return { url, ok: true, text: () => sample[3] };
  };
  const log = console.log;
  try {
    console.log = () => {};
    plugin.start();
    await new Promise((resolve) => setImmediate(resolve));
    for (const outage of [false, true, false]) {
      down = outage;
      await tick();
      for (const [site, input, output] of samples) {
        const url = "https://" + input + "?utm_campaign=abc&t=10#ref";
        check(url, "https://" + (down && site !== "iFunny" ? input : output) + "?t=10#ref");
        check("<" + url + ">");
        settings[site] = false;
        check(url);
        settings[site] = true;
      }
    }
    for (const path of [
      "lemmy.world/u/abc",
      "misskey.io/@example",
      "streamable.com/tools",
      "www.ptt.cc/bbs/C_Chat/index.html",
      "www.gocomics.com/garfield",
      "ifunny.co/user/test",
      "www.aliexpress.com/account",
      "www.dailymotion.com/user/abc",
      "framatube.org/accounts/example",
      "streamable.com/5awx0?token=private",
    ])
      check("https://" + path);
  } finally {
    console.log = log;
  }
}
async function mbedTests() {
  const samples = [
    ["X", "x.com/jack/status/20", "jack/status/20", "just setting up my twttr"],
    ["Twitter", "twitter.com/jack/status/20", "jack/status/20", "just setting up my twttr"],
    ["Instagram", "instagram.com/p/BsOGulcndj-/", "p/BsOGulcndj-/", "world_record_egg"],
    ["Instagram", "instagram.com/reel/DggJ6HXJodo/", "reel/DggJ6HXJodo/", "an aurora from space"],
    [
      "Reddit",
      "reddit.com/r/pics/comments/92dd8/test_post_please_ignore/",
      "r/pics/comments/92dd8/test_post_please_ignore/",
      "test post please ignore",
    ],
    ["Reddit", "reddit.com/r/comics/s/TjDGhcl22d", "r/comics/s/TjDGhcl22d", "15iyszj"],
    ["Reddit", "redd.it/92dd8", "comments/92dd8", "test post please ignore"],
    [
      "Bluesky",
      "bsky.app/profile/pfrazee.com/post/3lech75aa7k2f",
      "profile/pfrazee.com/post/3lech75aa7k2f",
      "kit pics",
    ],
    [
      "Mastodon",
      "mastodon.social/@wonderofscience/110723800573904226",
      "mastodon.social/@wonderofscience/110723800573904226",
      "wonder of science",
    ],
    ["Facebook", "facebook.com/reel/578721235067082", "reel/578721235067082", "double"],
    ["Facebook", "facebook.com/watch?v=578721235067082", "watch?v=578721235067082", "double"],
    ["Facebook", "facebook.com/share/v/1GdMNgXLSG/", "share/v/1GdMNgXLSG/", "1gdmngxlsg"],
    ["Threads", "threads.com/@zuck/post/DTa3-B1EbTp", "@zuck/post/DTa3-B1EbTp", "@zuck"],
    ["Threads", "threads.com/share/EMVx6cDLh", "th/share/EMVx6cDLh", "raven.faerie"],
    ["Threads", "threads.net/t/DTa3-B1EbTp", "th/t/DTa3-B1EbTp", "@zuck"],
    [
      "Twitch",
      "clips.twitch.tv/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
      "tw/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
      "forsen",
    ],
    ["Imgur", "imgur.com/gallery/A61SaA1", "im/gallery/A61SaA1", "mrw gifv"],
    ["Pinterest", "pinterest.com/pin/1060738518503398158/", "pin/1060738518503398158/", "rl7_y"],
    ["Pinterest", "pin.it/WD7abRnqf", "pin.it/WD7abRnqf", "103160647708755022"],
    ["YouTube", "youtube.com/shorts/8OD-2bQVimk", "shorts/8OD-2bQVimk", "8od-2bqvimk"],
    ["YouTube", "youtu.be/jNQXAC9IVRw", "jNQXAC9IVRw", "jawed"],
    ["YouTube", "www.youtube.com/watch?v=jNQXAC9IVRw", "watch?v=jNQXAC9IVRw", "jawed"],
    [
      "TikTok",
      "tiktok.com/@pointedblind0/photo/7660087732982517006",
      "@pointedblind0/photo/7660087732982517006",
      "7660087732982517006",
    ],
    [
      "TikTok",
      "tiktok.com/@to3a6hn/video/7691524601595088136",
      "@to3a6hn/video/7691524601595088136",
      "7691524601595088136",
    ],
  ];
  let tick,
    down = false,
    restored = false;
  global.setInterval = (fn) => {
    tick = fn;
    return 1;
  };
  settings.hosts = originalHosts;
  settings.pinShort = settings.youtubeDirect = true;
  global.fetch = async (url) => {
    if (restored && url.startsWith("https://fixupx.com/"))
      return { url, ok: true, text: () => "just setting up my twttr og:title" };
    const i = samples.findIndex((s) => url === "https://mbedfx.app/" + s[2]);
    if (i < 0) throw Error("offline");
    const body =
      samples[i][3] +
      ' application/activity+json og:video" /_media/yt <script id="discord:component-embed">{"component":{"components":[{"type":12,"items":[{},{}]}]}}</script>';
    return { url, ok: true, text: () => (down ? "Ambiguous link" : body) };
  };
  const log = console.log;
  try {
    console.log = () => {};
    plugin.start();
    await new Promise((resolve) => setImmediate(resolve));
    for (const state of [false, true, false]) {
      down = state;
      await tick();
      for (const [site, input, path] of samples) {
        const from = "https://" + input;
        if (!down) check(from, "https://mbedfx.app/" + path);
        else
          check(
            from,
            site === "Imgur"
              ? "https://imgur.com/gallery/A61SaA1"
              : input.startsWith("pinterest.com")
                ? "https://www." + input
                : input.includes("/shorts/")
                  ? "https://www.youtube.com/watch?v=8OD-2bQVimk"
                  : from,
          );
        settings[site] = false;
        check(from);
        settings[site] = true;
      }
    }
    check("https://vm.tiktok.com/ZS4Pknr1x/");
    check("https://youtu.be/jNQXAC9IVRw?t=10");
    check("https://youtube.com/shorts/8OD-2bQVimk?t=10", "https://www.youtube.com/watch?v=8OD-2bQVimk&t=10");
    check("https://youtube.com/watch?v=jNQXAC9IVRw&list=abc");
    check("https://x.com/jack/status/20?token=test");
    check("https://reddit.com/r/pics/comments/92dd8/title/comment");
    check("https://twitch.tv/forsen/clip/SomeClipName", "https://mbedfx.app/tw/SomeClipName");
    settings.pinShort = settings.youtubeDirect = false;
    check("https://pin.it/WD7abRnqf");
    check("https://youtu.be/jNQXAC9IVRw");
    settings.hosts = "x.com=custom.example";
    check("https://x.com/jack/status/20", "https://custom.example/jack/status/20");
    settings.hosts = originalHosts;
    restored = true;
    await tick();
    check("https://x.com/jack/status/20", "https://fixupx.com/jack/status/20");
  } finally {
    console.log = log;
  }
}

async function secondaryTests() {
  const samples = [
    [
      "DeviantArt",
      "www.deviantart.com/eneakelo/art/Minimalist-Mountain-Landscape-1178589527",
      "encda",
      "fixdeviantart.com/eneakelo/art/Minimalist-Mountain-Landscape-1178589527",
    ],
    ["RedNote", "xhslink.com/o/UYLfsAOonh", "encred", "fxrednote.seria.moe/o/UYLfsAOonh"],
    ["Misskey", "misskey.io/notes/ap7sliijot1f03nr", "encmk", "mbedfx.app/misskey.io/notes/ap7sliijot1f03nr"],
    [
      "Pinterest",
      "www.pinterest.com/pin/1060738518503398158/",
      "encpin",
      "mbedfx.app/pin/1060738518503398158/",
    ],
    ["Pinterest", "pin.it/WD7abRnqf", "encps", "mbedfx.app/pin.it/WD7abRnqf"],
  ];
  const other = [
    [
      "Spotify",
      "spotify.link/zu1pVRAg6Db",
      "fixspotify.link/zu1pVRAg6Db",
      "embeds.now/spotify.link/zu1pVRAg6Db",
    ],
    [
      "LinkedIn",
      "linkedin.com/feed/update/urn:li:ugcPost:7523059704806273027/",
      "fix.vg/linkedin.com/feed/update/urn:li:ugcPost:7523059704806273027/",
      "embeds.now/linkedin.com/feed/update/urn:li:ugcPost:7523059704806273027/",
    ],
  ];
  const ez = (src) => "embedez.com/download?q=" + encodeURIComponent("https://" + src);
  const log = console.log;
  let mode = "fallback",
    tick;
  settings.pinShort = true;
  global.setInterval = (fn) => {
    tick = fn;
    return 1;
  };
  global.fetch = async (url) => {
    const { hostname: h, pathname: p } = new URL(url);
    const response = (body, key) => ({ url, ok: true, text: () => body });
    if (
      mode === "recovered" &&
      (samples.some((row) => "https://" + row[3] === url) || other.some((row) => "https://" + row[3] === url))
    )
      return response(
        "minimalist mountain landscape chen sumiyakimelon application/activity+json rl7_y 103160647708755022 og:video og:image amer kayyal discord:component-embed 29x5jrazjzousnf45dhca5 tracks",
      );
    if (mode === "error") return response("Could not load post");
    const row = samples.find((r) => "https://" + ez(r[1]) === url);
    if (row) return response(row[1] + (row[2] === "encps" ? " og:video" : " og:image"), row[2]);
    if (h === "fix.vg" && p.startsWith("/linkedin.com/feed/"))
      return response("amer kayyal fix.vg/media/linkedin/", "vgli");
    if (h === "fix.vg" && /weibo/.test(p)) {
      const mobile = p.startsWith("/m."),
        video = p.endsWith("PuuM33YS9");
      if (mode === "partial" && mobile && video) throw Error("offline");
      return response(
        video ? "5172681390948981 /video/0" : "5173102157758765 fix.vg/media/weibo/image/",
        mobile ? (video ? "vgws" : "ws2") : video ? "vgwv" : "vgwb",
      );
    }
    const target = "https://open.fixspotify.com/playlist/29X5jraZJzOuSNF45dhca5";
    if (h === "fixspotify.link") {
      if (mode === "partial") return { url, status: 302, headers: { get: () => target } };
      return {
        ...response("ninja songs discord:component-embed", "spot"),
        url: mode === "badRedirect" ? target.replace("open.fixspotify.com", "other.example") : target,
      };
    }
    if (url === target) return response("ninja songs discord:component-embed", "spot");
    throw Error("offline");
  };
  try {
    console.log = () => {};
    plugin.start();
    await new Promise((resolve) => setImmediate(resolve));
    for (const phase of ["fallback", "partial", "badRedirect", "error", "recovered"]) {
      mode = phase;
      await tick();
      for (const [site, src, backup, primary] of [
        ...samples.map(([a, b, , d]) => [a, b, ez(b), d]),
        ...other,
      ]) {
        const input = "https://" + src;
        const failed = phase === "error" || (site === "Spotify" && phase === "badRedirect");
        check(input, "https://" + (phase === "recovered" ? primary : failed ? src : backup));
        check("<" + input + ">");
        settings[site] = false;
        check(input);
        settings[site] = true;
      }
      for (const host of ["weibo.com", "m.weibo.cn"]) {
        const path = host === "weibo.com" ? "/7405254778/PuuM33YS9" : "/status/PuuM33YS9";
        const fallback = mode === "error" || (mode === "partial" && host === "m.weibo.cn");
        check("https://" + host + path, "https://" + (fallback ? "weiboez.com" : "fix.vg/" + host) + path);
      }
      if (phase === "fallback") {
        check("https://lnkd.in/p/eXW-3-RF");
        check("https://linkedin.com/posts/sample");
        check("https://xhslink.com/o/UYLfsAOonh?other=123");
        check("https://misskey.io/notes/ap7sliijot1f03nr#part");
        check("https://m.weibo.cn/user/test");
        settings.pinShort = false;
        check("https://pin.it/WD7abRnqf");
        settings.pinShort = true;
      }
    }
  } finally {
    console.log = log;
  }
}

async function formatTests() {
  let tick, mode;
  global.setInterval = fn => { tick = fn; return 1; };
  settings.hosts = originalHosts;
  global.fetch = async url => {
    const h = new URL(url).hostname;
    const text = h === "old.reddit.com" ? "test post please ignore og:title"
      : h === "eeinstagram.com" ? "world_record_egg og:image"
      : mode === "down" ? ""
      : h === "fix.vg" && url.includes("/reddit.com/") ? "15iyszj discord:component-embed"
      : h === "fix.vg" || (h === "oginstagram.com" && mode === "first") ? 'an aurora from space og:video"'
      : "";
    return { ok: true, url, text: () => text };
  };
  const log = console.log;
  try {
    console.log = () => {};
    plugin.start();
    await new Promise(resolve => setImmediate(resolve));
    for (mode of ["first", "second", "down", "first"]) {
      await tick();
      const reel = "/reel/Abc/?a=1#part", share = "/r/comics/s/TjDGhcl22d";
      check("https://instagram.com" + reel, "https://" +
        (mode === "first" ? "oginstagram.com" : mode === "second" ? "fix.vg/instagram.com" : "instagram.com") + reel);
      check("https://reddit.com" + share, "https://" + (mode === "down" ? "" : "fix.vg/") + "reddit.com" + share);
      check("https://instagram.com/p/abc", "https://eeinstagram.com/p/abc");
      check("https://reddit.com/r/pics/comments/abc", "https://old.reddit.com/r/pics/comments/abc");
      check("https://imgur.com/gallery/A61SaA1");
    }
  } finally { console.log = log; }
}

failover()
  .then(formatTests)
  .then(extraRoutes)
  .then(moreSites)
  .then(mbedTests)
  .then(secondaryTests)
  .then(() => console.log(count + " assertions passed"));

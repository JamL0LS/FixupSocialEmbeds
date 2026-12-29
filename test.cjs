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
global.setTimeout = (resolve) => queueMicrotask(resolve); // Skip real pacing in offline tests.
function check(input, expected = input) {
  for (const run of [(m) => plugin.onBeforeMessageSend("", m), (m) => plugin.onBeforeMessageEdit("", "", m)]) {
    const m = { content: input };
    run(m);
    assert.equal(m.content, expected);
    count++;
  }
}
const rows = [
  ["Snapchat", "www.snapchat.com/spotlight/W7_abcdefghijklmn", "snapchatez.com/spotlight/W7_abcdefghijklmn"],
  ["Imgur", "imgur.com/gallery/title-123", "imgurez.com/gallery/title-123"],
  ["Tumblr", "abc.tumblr.com/post/123/test", "tpmblr.com/abc/123/test"],
  ["DeviantArt", "www.deviantart.com/artist/art/Title-123", "fixdeviantart.com/artist/art/Title-123"],
  ["Newgrounds", "www.newgrounds.com/portal/view/123", "newgroundsez.com/portal/view/123"],
  ["SoundCloud", "soundcloud.com/user/track", "soundcloud.com/user/track"],
  ["Spotify", "open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT", "fxspotify.com/track/4cOdK2wGLETKBW3PvgPWqT"],
  ["Spotify", "open.spotify.com/album/1ATL5GLyefJaxhQzSPVrLX", "open.fixspotify.com/album/1ATL5GLyefJaxhQzSPVrLX"],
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
        headers: { get: (k) => (k === "content-type" ? (mode === "audio" ? "audio/mpeg" : "video/mp4") : null) },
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
        check(input, down ? input : input.replace("tiktok.com", mode === "primary" ? "embeds.now" : "tnktok.com"));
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
    ["Facebook", "facebook.com/share/v/1GdMNgXLSG/", "1GdMNgXLSG og:video", "facebed.com/share/v/1GdMNgXLSG/"],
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
    let html = "test post please ignore kit pics og: double og:video scorpion og:image @zuck wonder of science";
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
failover()
  .then(extraRoutes)
  .then(() => console.log(count + " assertions passed"));

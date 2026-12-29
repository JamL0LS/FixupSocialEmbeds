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
failover().then(() => console.log(count + " assertions passed"));

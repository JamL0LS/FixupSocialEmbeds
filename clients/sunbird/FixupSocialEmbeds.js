// @name FixupSocialEmbeds
// @description Fix social previews when sending and editing messages.
// @version 1.0.0
// @author patchstep and contributors
// @permissions messages http discord-write
// SPDX-License-Identifier: GPL-3.0-or-later

(() => {
  // SPDX-License-Identifier: GPL-3.0-or-later
// Bind the unchanged Equicord-2 source to a client-specific API.
function makePlugin(bindings) {
  /** @type {Record<string, any> | undefined} */
  let plugin;
  const { fetch, URL, setTimeout, setInterval, clearInterval, console } = bindings;
  const equicord = {
    OptionType: bindings.OptionType || { BOOLEAN: "switch", STRING: "text" },
    definePluginSettings: bindings.settings,
    definePlugin(value) { plugin = value; }
  };
  /*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

(() => {
  const DEFAULT_REPLACEMENTS = [
    { inputHost: "x.com", outputHost: "fixupx.com" },
    { inputHost: "instagram.com", outputHost: "hhinstagram.com" },
    { inputHost: "reddit.com", outputHost: "vxreddit.com" },
    { inputHost: "bsky.app", outputHost: "fxbsky.app" },
    { inputHost: "twitter.com", outputHost: "fxtwitter.com" },
  ];

  // Site switches apply before host overrides or tracking cleanup.
  const groups = {
    X: ["x.com"],
    Twitter: ["twitter.com"],
    Instagram: ["instagram.com"],
    Reddit: ["reddit.com", "redd.it"],
    Bluesky: ["bsky.app"],
    YouTube: ["youtube.com", "m.youtube.com", "youtu.be"],
    Pixiv: ["pixiv.net"],
    Mastodon: ["mastodon.social"],
    TikTok: ["tiktok.com", "m.tiktok.com", "vt.tiktok.com", "vm.tiktok.com"],
    Facebook: ["facebook.com", "m.facebook.com"],
    Threads: ["threads.net", "threads.com"],
    Twitch: ["twitch.tv", "clips.twitch.tv", "m.twitch.tv"],
    Bilibili: ["bilibili.com", "m.bilibili.com"],
    Pinterest: ["pinterest.com", "pin.it"],
    Snapchat: ["snapchat.com"],
    Imgur: ["imgur.com", "m.imgur.com"],
    Tumblr: ["tumblr.com"],
    DeviantArt: ["deviantart.com"],
    Newgrounds: ["newgrounds.com"],
    SoundCloud: ["soundcloud.com"],
    Spotify: ["open.spotify.com", "spotify.link"],
    RedNote: ["xhslink.com"],
    Weibo: ["weibo.com", "m.weibo.cn"],
    LinkedIn: ["linkedin.com", "lnkd.in"],
    HoYoLAB: ["hoyolab.com"],
    Bandcamp: ["bandcamp.com"],
    MakerWorld: ["makerworld.com"],
    GoComics: ["gocomics.com"],
    PTT: ["ptt.cc"],
    Lemmy: ["lemmy.world"],
    Misskey: ["misskey.io"],
    PeerTube: ["framatube.org"],
    Streamable: ["streamable.com"],
    Dailymotion: ["dailymotion.com", "dai.ly"],
    AliExpress: ["aliexpress.com"],
    iFunny: ["ifunny.co"],
  };
  const siteByHost = new Map(Object.entries(groups).flatMap(([site, hosts]) => hosts.map((h) => [h, site])));
  const option = (description, value = true) => ({
    type: equicord.OptionType.BOOLEAN,
    description,
    default: value,
  });
  const settings = equicord.definePluginSettings({
    hosts: {
      type: equicord.OptionType.STRING,
      description: "Comma-separated input=output host pairs",
      default: DEFAULT_REPLACEMENTS.map((r) => r.inputHost + "=" + r.outputHost).join(", "),
    },
    pinShort: option("Try mbedfx for pin.it shares. Some links may not resolve.", false),
    youtubeDirect: option("Use mbedfx for plain watch and youtu.be links without playback options.", false),
    stripTracking: option("Remove known tracking parameters on supported links"),
    instagramStories: option(
      "Experimental public Story links via oginstagram.com. May fail for expired or private Stories.",
      false,
    ),
    ...Object.fromEntries(
      Object.keys(groups).map((site) => [
        site,
        option("Process " + site + " links", !["Dailymotion", "AliExpress"].includes(site)),
      ]),
    ),
  });
  function siteFor(host) {
    if (/^[\w-]+\.tumblr\.com$/.test(host)) return "Tumblr";
    if (/^[\w-]+\.bandcamp\.com$/.test(host)) return "Bandcamp";
    if (
      /^(?:(?:[a-z]{2}|[a-z]{2}-[a-z]{2})\.)?pinterest\.(?:com|co\.uk|ca|de|es|fr|it|jp|com\.au|com\.mx|com\.br|co\.kr|pt|ch|at|se|nz|ph|cl|dk|ie|nl|ru|co\.nz|co\.in|in)$/.test(
        host,
      )
    )
      return "Pinterest";
    return siteByHost.get(host);
  }
  // Keep each format independent. A working full link does not prove a short link resolves.
  // Each probe uses a fixed public example, never a draft or a user-supplied URL.
  const enhanced = [
    // Site, source host, accepted path, probe path, content marker, required preview feature.
    [
      "Bluesky",
      "bsky.app",
      /^\/profile\/[\w.:-]+\/post\/[\w-]+\/?$/,
      "/profile/pfrazee.com/post/3lech75aa7k2f",
      "kit pics",
      "gallery",
    ],
    ["Reddit", "redd.it", /^\/[a-z0-9]{4,10}\/?$/i, "/92dd8", "test post please ignore", "upvotes"],
    [
      "Spotify",
      "open.spotify.com",
      /^\/album\/[\da-zA-Z]{22}\/?$/,
      "/album/1ATL5GLyefJaxhQzSPVrLX",
      "scorpion",
      "tracks",
    ],
    [
      "Spotify",
      "open.spotify.com",
      /^\/playlist\/[\da-zA-Z]{22}\/?$/,
      "/playlist/37i9dQZF1DXcBWIGoYBM5M",
      "37i9dqzf1dxcbwigoybm5m",
      "tracks",
    ],
    ["Spotify", "spotify.link", /^\/[\w-]{6,32}\/?$/, "/zu1pVRAg6Db", "29x5jrazjzousnf45dhca5", "tracks"],
    ["LinkedIn", "lnkd.in", /^\/p\/[\w-]+\/?$/, "/p/eXW-3-RF", "alain terim", "og:image"],
    ["Threads", "threads.com", /^\/share\/[\w-]+\/?$/, "/share/EMVx6cDLh", "raven.faerie", "gallery"],
    [
      "Threads",
      "threads.com",
      /^\/@[\w.-]+\/post\/[\w-]+\/?$/,
      "/@zuck/post/DTa3-B1EbTp",
      "@zuck",
      "replies",
    ],
    ["Facebook", "facebook.com", /^\/share\/v\/[\w-]+\/?$/, "/share/v/1GdMNgXLSG/", "1gdmngxlsg", "og:video"],
    [
      "Mastodon",
      "mastodon.social",
      /^\/@[\w.-]+\/\d+\/?$/,
      "/@wonderofscience/110723800573904226",
      "wonder of science",
      "og:video",
    ],
    [
      "MakerWorld",
      "makerworld.com",
      /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?models\/[1-9]\d*(?:-[^/]+)?\/?$/i,
      "/en/models/3534783-affordable-ram",
      "affordable ram",
      "gallery",
    ],
    ["YouTube", "youtube.com", /^\/@[\w.-]+\/?$/, "/@NASA", "@nasa", "nasa.gov"],
  ];
  const available = new Map();
  let generation = 0;
  async function refreshEnhanced(run) {
    let sent = 0;
    for (const entry of enhanced) {
      const [site, domain, , sample, marker, feature] = entry;
      if (settings.store[site] === false) {
        available.delete(entry);
        continue;
      }
      // TikTok and LinkedIn already use seven requests on a normal startup.
      // Allow three more in the first minute, then resume with a fresh window.
      const delay = sent++ === 3 ? 48000 : 7500;
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (run !== generation) return;
      const ok = await healthy("embeds.now", "/" + domain + sample, marker, feature);
      if (run !== generation) return;
      available.set(entry, ok);
      if (domain === "spotify.link") {
        const fallback = !ok && (await spotifyShareHealthy());
        if (run !== generation) return;
        available.set("spotifyShare", fallback);
      }
      console.log(
        "Enhanced " +
          domain +
          sample.split("/").slice(0, 2).join("/") +
          " -> " +
          (ok ? "embeds.now" : "standard route"),
      );
    }
  }
  function enhancedLink(site, host, url, rule) {
    // Respect custom or removed Bluesky mappings in the existing Hosts setting.
    if (site === "Bluesky" && rule?.configured !== "fxbsky.app") return;
    if (rule && site !== "Bluesky") return;
    const entry = enhanced.find(
      ([owner, domain, pattern]) => owner === site && domain === host && pattern.test(url.pathname),
    );
    if (entry && available.get(entry) === true)
      return "https://embeds.now/" + host + url.pathname + url.search + url.hash;
  }

  // Each path family has its own public sample. Only probe backups when needed.
  // An empty primary means we prefer this route once its sample passes.
  const mbedRoutes = [
    ["X", "fixupx.com", /^\/\w+\/status\/\d+\/?$/, "/jack/status/20", "just setting up my twttr"],
    ["Twitter", "fxtwitter.com", /^\/\w+\/status\/\d+\/?$/, "/jack/status/20", "just setting up my twttr"],
    ["Instagram", "hhinstagram.com", /^\/p\/[\w-]+\/?$/, "/p/BsOGulcndj-/", "world_record_egg"],
    [
      "Instagram",
      "hhinstagram.com",
      /^\/reel\/[\w-]+\/?$/,
      "/reel/DggJ6HXJodo/",
      "an aurora from space",
      "og:video",
    ],
    [
      "Reddit",
      "vxreddit.com",
      /^\/r\/\w+\/comments\/\w+(?:\/[^/]*)?\/?$/,
      "/r/pics/comments/92dd8/test_post_please_ignore/",
      "test post please ignore",
    ],
    ["Reddit", "vxreddit.com", /^\/r\/\w+\/s\/\w{10}\/?$/, "/r/comics/s/TjDGhcl22d", "15iyszj"],
    ["Reddit", "enhanced", /^\/[a-z0-9]{4,10}\/?$/i, "/comments/92dd8", "test post please ignore"],
    [
      "Bluesky",
      "fxbsky.app",
      /^\/profile\/[\w.:-]+\/post\/[\w-]+\/?$/,
      "/profile/pfrazee.com/post/3lech75aa7k2f",
      "kit pics",
    ],
    [
      "Mastodon",
      "fxmas.to",
      /^\/@[\w.-]+\/\d+\/?$/,
      "/mastodon.social/@wonderofscience/110723800573904226",
      "wonder of science",
      "og:video",
    ],
    ["Facebook", "facebed.com", /^\/reel\/\d+\/?$/, "/reel/578721235067082", "double"],
    ["Facebook", "facebed.com", /^\/watch\/?$/, "/watch?v=578721235067082", "double"],
    ["Facebook", "enhanced", /^\/share\/v\/[\w-]+\/?$/, "/share/v/1GdMNgXLSG/", "1gdmngxlsg", "og:video"],
    ["Threads", "fixthreads.seria.moe", /^\/@[\w.-]+\/post\/[\w-]+\/?$/, "/@zuck/post/DTa3-B1EbTp", "@zuck"],
    ["Threads", "enhanced", /^\/share\/[\w-]+\/?$/, "/th/share/EMVx6cDLh", "raven.faerie"],
    ["Threads", "", /^\/t\/[\w-]{11}\/?$/, "/th/t/DTa3-B1EbTp", "@zuck"],
    [
      "Twitch",
      "fxtwitch.seria.moe",
      /^\/tw\/[\w-]{8,}\/?$/,
      "/tw/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
      "forsen",
      "og:video",
    ],
    ["Imgur", "", /^\/gallery\/(?:[\w-]+-)?[a-zA-Z0-9]{5,7}\/?$/, "/im/gallery/A61SaA1", "mrw gifv"],
    ["Pinterest", "", /^\/pin\/(?:[\w-]+--)?\d{5,22}\/?$/, "/pin/1060738518503398158/", "rl7_y"],
    [
      "Pinterest",
      "",
      /^\/[a-zA-Z0-9]{7,10}\/?$/,
      "/pin.it/WD7abRnqf",
      "103160647708755022",
      "og:video",
      "pinShort",
    ],
    ["YouTube", "", /^\/shorts\/[\w-]{11}\/?$/, "/shorts/8OD-2bQVimk", "8od-2bqvimk", "/_media/yt"],
    ["YouTube", "", /^\/[\w-]{11}\/?$/, "/jNQXAC9IVRw", "jawed", "/_media/yt", "youtubeDirect"],
    ["YouTube", "", /^\/watch$/, "/watch?v=jNQXAC9IVRw", "jawed", "/_media/yt", "youtubeDirect"],
  ];
  async function refreshMbed(run, enhancedOnly = false) {
    const seen = new Map();
    for (const entry of mbedRoutes) {
      const [site, primary, pattern, sample, marker, feature, option] = entry;
      if (run !== generation) return;
      if ((primary === "enhanced") !== enhancedOnly) continue;
      const active = settings.store[site] !== false && (!option || settings.store[option]);
      const needed = enhancedOnly
        ? enhanced.some((e) => e[0] === site && pattern.test(e[3]) && available.get(e) === false)
        : !primary || routes.get(primary) !== primary;
      if (!active || !needed) {
        available.delete(entry);
        continue;
      }
      if (!seen.has(sample))
        seen.set(sample, await healthy("mbedfx.app", sample, marker, feature || "application/activity+json"));
      if (run !== generation) return;
      available.set(entry, seen.get(sample));
      console.log(
        "mbedfx " +
          site +
          " " +
          sample.split("/")[1] +
          " -> " +
          (seen.get(sample) ? "ready" : "standard route"),
      );
    }
  }
  function mbedLink(site, host, url, rule) {
    let path = url.pathname;
    if (rule && !DEFAULT_REPLACEMENTS.some((r) => r.inputHost === host && r.outputHost === rule.configured))
      return;
    if (!rule && DEFAULT_REPLACEMENTS.some((r) => r.inputHost === host)) return;
    if (site === "Twitch") {
      const clip = (host === "clips.twitch.tv" ? /^\/([\w-]{8,})\/?$/ : /^\/\w+\/clip\/([\w-]{8,})\/?$/).exec(
        path,
      );
      if (!clip) return;
      path = "/tw/" + clip[1];
    }
    for (const entry of mbedRoutes) {
      const [owner, primary, pattern, , , , option] = entry;
      if (
        owner !== site ||
        (primary && primary !== "enhanced" && routes.get(primary) === primary) ||
        !available.get(entry) ||
        !pattern.test(path) ||
        (option && !settings.store[option])
      )
        continue;
      if (primary === "enhanced") {
        if (host === "redd.it") path = "/comments" + path;
        else if (host === "threads.com") path = "/th" + path;
        else if (host !== "facebook.com") continue;
      } else if (site === "Reddit" && host !== "reddit.com") continue;
      if (site === "Mastodon") path = "/mastodon.social" + path;
      if (site === "Imgur") path = "/im" + path;
      if (site === "Threads" && path.startsWith("/t/")) path = "/th" + path;
      if (site === "Pinterest") {
        if ((option === "pinShort") !== (host === "pin.it")) continue;
        if (option) path = "/pin.it" + path;
      }
      if (site === "Facebook" && path.startsWith("/watch") && !/^\?v=\d{5,}$/.test(url.search)) continue;
      if (site === "YouTube") {
        // Leave timed links, playlists and other playback controls on YouTube.
        if (url.hash || (path === "/watch" ? !/^\?v=[\w-]{11}$/.test(url.search) : url.search)) continue;
        if ((host === "youtu.be") !== /^\/[\w-]{11}\/?$/.test(path)) continue;
      }
      return "https://mbedfx.app" + path + url.search + url.hash;
    }
  }

  // Share only a canonical public path with EmbedEZ. Keep extra parameters out of the nested URL.
  function ezLink(source) {
    return "https://embedez.com/download?q=" + encodeURIComponent("https://" + source);
  }
  const secondary = [
    [
      "DeviantArt",
      "fixdeviantart.com",
      "www.deviantart.com",
      /^\/[\w-]+\/art\/[\w-]+-\d+\/?$/,
      "/eneakelo/art/Minimalist-Mountain-Landscape-1178589527",
      "og:image",
    ],
    ["RedNote", "fxrednote.seria.moe", "xhslink.com", /^\/o\/[\w-]+\/?$/, "/o/UYLfsAOonh", "og:image"],
    [
      "Misskey",
      "Misskey",
      "misskey.io",
      /^\/notes\/[a-z0-9]{8,32}\/?$/i,
      "/notes/ap7sliijot1f03nr",
      "og:image",
    ],
    [
      "Pinterest",
      "pin",
      "www.pinterest.com",
      /^\/pin\/(?:[\w-]+--)?\d{5,22}\/?$/,
      "/pin/1060738518503398158/",
      "og:image",
    ],
    ["Pinterest", "pinShort", "pin.it", /^\/[a-zA-Z0-9]{7,10}\/?$/, "/WD7abRnqf", "og:video"],
  ];
  async function spotifyShareHealthy() {
    const path = "/playlist/29X5jraZJzOuSNF45dhca5";
    try {
      const res = await fetch("https://fixspotify.link/zu1pVRAg6Db", {
        headers: { "User-Agent": "Discordbot/2.0 (+https://discordapp.com)" },
      });
      const redirected = res.status === 302;
      const target = new URL(redirected ? res.headers.get("location") : res.url);
      if (target.origin !== "https://open.fixspotify.com" || target.pathname !== path) return false;
      if (redirected) return healthy("open.fixspotify.com", path, "ninja songs", "discord:component-embed");
      const html = res.ok && (await res.text()).toLowerCase();
      return !!html && html.includes("ninja songs") && html.includes("discord:component-embed");
    } catch {
      return false;
    }
  }
  async function refreshSecondary(run) {
    for (const entry of secondary) {
      if (run !== generation) return;
      const [site, key, domain, , sample, tag] = entry;
      const needed =
        site === "Pinterest"
          ? (key !== "pinShort" || settings.store.pinShort) &&
            !mbedRoutes.some((r) => r[0] === site && r[2].test(sample) && available.get(r))
          : routes.get(key) === "";
      if (!needed || settings.store[site] === false) {
        available.delete(entry);
        continue;
      }
      const url = new URL(ezLink(domain + sample));
      const ok = await healthy(url.hostname, url.pathname + url.search, (domain + sample).toLowerCase(), tag);
      if (run !== generation) return;
      available.set(entry, ok);
    }
    if (settings.store.LinkedIn !== false && routes.get("embeds.now") === "") {
      const ok = await healthy(
        "fix.vg",
        "/linkedin.com/feed/update/urn:li:ugcPost:7523059704806273027/",
        "amer kayyal",
        "fix.vg/media/linkedin/",
      );
      if (run !== generation) return;
      available.set("linkedinFeed", ok);
    } else available.delete("linkedinFeed");
    // Weibo has opaque IDs. Require both an image and a video from each spelling.
    for (const [domain, prefix] of [
      ["weibo.com", "/7405254778/"],
      ["m.weibo.cn", "/status/"],
    ]) {
      if (run !== generation) return;
      const ok =
        settings.store.Weibo !== false &&
        (await healthy(
          "fix.vg",
          "/" + domain + prefix + "PuFIHwypn",
          "5173102157758765",
          "fix.vg/media/weibo/image/",
        )) &&
        (await healthy("fix.vg", "/" + domain + prefix + "PuuM33YS9", "5172681390948981", "/video/0"));
      if (run !== generation) return;
      available.set(domain, ok);
      if (settings.store.Weibo !== false)
        console.log("Weibo " + domain + " -> " + (ok ? "fix.vg" : "weiboez.com"));
    }
  }
  function secondaryLink(site, host, url) {
    const path = url.pathname;
    if (
      site === "Weibo" &&
      (host === "m.weibo.cn" ? /^\/status\/[A-Za-z0-9]+\/?$/ : /^\/\d+\/[A-Za-z0-9]+\/?$/).test(path)
    )
      return (
        (available.get(host) ? "https://fix.vg/" + host : "https://weiboez.com") +
        path +
        url.search +
        url.hash
      );
    if (
      site === "Spotify" &&
      host === "spotify.link" &&
      available.get("spotifyShare") &&
      /^\/[\w-]{6,32}\/?$/.test(path)
    )
      return "https://fixspotify.link" + path + url.search + url.hash;
    if (
      site === "LinkedIn" &&
      host === "linkedin.com" &&
      routes.get("embeds.now") === "" &&
      available.get("linkedinFeed") &&
      /^\/feed\/update\/urn:li:ugcPost:\d+\/?$/.test(path)
    )
      return "https://fix.vg/linkedin.com" + path + url.search + url.hash;
    if (url.search || url.hash) return;
    for (const entry of secondary) {
      const [owner, key, domain, pattern] = entry;
      if (owner !== site || !available.get(entry) || !pattern.test(path)) continue;
      if (site === "Pinterest") {
        if ((key === "pinShort") !== (host === "pin.it")) continue;
      } else if (routes.get(key) !== "") continue;
      return ezLink(domain + path);
    }
  }

  // A normal Reddit post or Instagram photo cannot validate these fallback paths.
  const formatBackups = [
    ["Reddit", "vxreddit.com", /^\/r\/\w+\/s\/\w{10}\/?$/, "fix.vg", "/reddit.com",
      "/r/comics/s/TjDGhcl22d", "15iyszj", "discord:component-embed"],
    ["Instagram", "hhinstagram.com", /^\/reel\/[\w-]+\/?$/, "oginstagram.com", "",
      "/reel/DggJ6HXJodo/", "an aurora from space", 'og:video"'],
    ["Instagram", "hhinstagram.com", /^\/reel\/[\w-]+\/?$/, "fix.vg", "/instagram.com",
      "/reel/DggJ6HXJodo/", "an aurora from space", 'og:video"'],
  ];
  async function refreshFormats(run) {
    for (const entry of formatBackups) {
      const [site, primary, , domain, prefix, sample, marker, tag] = entry;
      if (run !== generation) return;
      const ok = settings.store[site] !== false && routes.get(primary) !== primary &&
        await healthy(domain, prefix + sample, marker, tag);
      if (run !== generation) return;
      available.set(entry, ok);
    }
  }

  function rewrite(value, rules) {
    let url;
    try {
      url = new URL(value);
    } catch {
      return value;
    }
    if (
      url.username ||
      url.password ||
      url.port ||
      value.includes("\\") ||
      /[?&](?:signature|sig|token|x-amz-signature|x-goog-signature|xsec_token|access_token|authkey|secret_token|key-pair-id|policy)=/i.test(
        value,
      )
    )
      return value;
    const raw = url.hostname.toLowerCase(),
      host = raw.replace(/^www\./, "");
    const site = siteFor(host);
    if (host === "pin.it" && !settings.store.pinShort) return value;
    const rule = rules.find((r) => r.inputHost === raw);
    if ((!site && !rule) || (site && settings.store[site] === false)) return value;
    const path = url.pathname;
    let original = value;
    if (site && settings.store.stripTracking !== false && url.search) {
      const kept = url.search
        .slice(1)
        .split("&")
        .filter((part) => {
          const key = part.split("=")[0].toLowerCase();
          if (/^(utm_\w+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|igsh)$/.test(key)) return false;
          if (["YouTube", "Spotify", "SoundCloud"].includes(site) && key === "si") return false;
          if (site === "TikTok" && /^(?:_r|_t|is_from_webapp|sender_device|sender_web_id)$/.test(key))
            return false;
          if (site === "Bilibili" && /^spm_id_from$/.test(key)) return false;
          return true;
        })
        .join("&");
      if (kept !== url.search.slice(1)) {
        original = value.slice(0, value.indexOf("?")) + (kept ? "?" + kept : "") + url.hash;
        url.search = kept ? "?" + kept : "";
      }
    }
    if (site === "Instagram" && path.startsWith("/share/") && rule?.configured === "hhinstagram.com")
      return original;
    if (site === "Instagram" && /^\/stories(?:\/|$)/i.test(path)) {
      if (!settings.store.instagramStories || !/^\/stories\/(?!highlights\/)[\w.]+\/\d+\/?$/.test(path))
        return original;
      return "https://oginstagram.com" + path + url.search + url.hash;
    }
    const improved = enhancedLink(site, host, url, rule);
    if (improved) return improved;
    const alternate = mbedLink(site, host, url, rule);
    if (alternate) return alternate;
    let needsFormatBackup = false;
    for (const entry of formatBackups) {
      const [owner, primary, pattern, domain, prefix] = entry;
      if (site !== owner || rule?.configured !== primary || rule.outputHost === primary || !pattern.test(path))
        continue;
      needsFormatBackup = true;
      if (available.get(entry)) return "https://" + domain + prefix + path + url.search + url.hash;
    }
    if (needsFormatBackup) return original;
    if (!rule) {
      const backup = secondaryLink(site, host, url);
      if (backup) return backup;
    }
    if (rule) {
      if (!rule.outputHost) return original;
      url.hostname = rule.outputHost;
      return url.toString();
    }
    return special(url, site) || original;
  }
  function replaceSocialHosts(content, rules) {
    return content.replace(/(`+)[\s\S]*?\1|<https?:\/\/[^<>\s]+>|https?:\/\/[^\s<>\x60]+/gi, (match) => {
      if (!/^https?:/i.test(match)) return match;
      const core = match.replace(/[.,:;"\x27>)|\]!?*]+$/g, "");
      return rewrite(core, rules) + match.slice(core.length);
    });
  }

  // Only route recognized post formats. Never resolve user links during composition.
  // Shared services need independent checks for each source, even on the same hostname.
  const external = {
    GoComics: ["fxgocomics.com", "/garfield/2024/01/01", "garfield", "featureassets.gocomics.com"],
    PTT: ["fxptt.seria.moe", "/bbs/C_Chat/M.1745505996.A.757.html", "ns2", "gallery"],
    Lemmy: ["mbedfx.app", "/lemmy.world/post/30994085", "helmcken falls", "application/activity+json"],
    Misskey: [
      "mbedfx.app",
      "/misskey.io/notes/ap7sliijot1f03nr",
      "sumiyakimelon",
      "application/activity+json",
    ],
    PeerTube: ["mbedfx.app", "/framatube.org/w/s3zLHRFn76KcDmuTsoDUXB", "framasoft", "og:video"],
    Streamable: ["mbedfx.app", "/st/5awx0", "streamable video #5awx0", "application/activity+json"],
    Dailymotion: ["mbedfx.app", "/dm/x8ocv9e", "fortune", "og:video"],
    AliExpress: ["www.alimbedxpress.com", "/item/1005007883702652.html", "filament", "og:image"],
  };
  async function refreshExternal(run) {
    for (const [site, args] of Object.entries(external)) {
      if (run !== generation) return;
      if (settings.store[site] === false) {
        routes.delete(site);
        continue;
      }
      const ok = await healthy(...args);
      if (run !== generation) return;
      routes.set(site, ok ? args[0] : "");
      console.log("Preview check " + site + " -> " + (ok ? args[0] : "original URL"));
    }
  }
  function externalLink(site, host, path, suffix) {
    const provider = routes.get(site) ?? external[site]?.[0];
    if (!provider) return;
    let dest;
    switch (site) {
      case "GoComics":
        if (/^\/[a-z0-9-]+\/\d{4}\/\d{2}\/\d{2}\/?$/i.test(path)) dest = path;
        break;
      case "PTT":
        if (/^\/bbs\/[\w-]+\/M\.\d+\.A\.[\da-f]+\.html$/i.test(path)) dest = path;
        break;
      case "Lemmy":
        if (/^\/post\/\d+\/?$/.test(path)) dest = "/lemmy.world" + path;
        break;
      case "Misskey":
        if (/^\/notes\/[a-z0-9]{8,32}\/?$/i.test(path)) dest = "/misskey.io" + path;
        break;
      case "PeerTube":
        if (/^\/w\/[A-Za-z0-9]{22}\/?$/.test(path)) dest = "/framatube.org" + path;
        break;
      case "Streamable":
        if (
          /^\/[a-z0-9]{5,6}\/?$/.test(path) &&
          !/^\/(tools|login|signup|terms|upload|videos|backup|plans|about|embed)\/?$/.test(path)
        )
          dest = "/st" + path;
        break;
      case "Dailymotion": {
        const m = (host === "dai.ly" ? /^\/(x[a-z0-9]+)\/?$/ : /^\/video\/(x[a-z0-9]+)(?:_[\w-]+)?\/?$/).exec(
          path,
        );
        if (m) dest = "/dm/" + m[1];
        break;
      }
      case "AliExpress":
        if (/^\/item\/\d+\.html$/.test(path)) dest = path;
        break;
    }
    if (dest) return "https://" + provider + dest + suffix;
  }

  function special(url, site) {
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const path = url.pathname,
      suffix = url.search + url.hash;
    if (url.port) return;
    if (external[site]) return externalLink(site, host, path, suffix);
    if (site === "iFunny" && /^\/picture\/[\w-]+\/?$/.test(path))
      return "https://ifunnyez.co" + path + suffix;
    function via(primary, p = path, backupPath = p) {
      const dest = routes.get(primary) ?? primary;
      if (!dest) return;
      return "https://" + dest + (dest === primary ? p : backupPath) + suffix;
    }
    if (site === "YouTube" && /^\/clip\/[\w-]+\/?$/.test(path))
      return "https://www.youtube.com" + path + suffix;
    if (host === "facebook.com" && /^\/share\/v\/[\w-]+\/?$/.test(path)) return via("facebed.com");
    if (host === "threads.com" && /^\/share\/[\w-]+\/?$/.test(path)) return via("fixthreads.seria.moe");
    if (site === "Facebook" && /^\/watch\/?$/.test(path) && /[?&]v=\d+(?:&|$)/.test(url.search))
      return via("facebed.com");
    if (site === "TikTok") return tikTokLink(host, path, suffix);
    if (site === "Snapchat" && /^\/spotlight\/[\w-]{15,}\/?$/.test(path)) return via("snapchatez.com");
    if (site === "Tumblr") {
      if (host === "tumblr.com" && /^\/[\w-]+\/\d+/.test(path)) return via("tpmblr.com");
      if (host !== "tumblr.com" && /^\/post\/\d+/.test(path))
        return via("tpmblr.com", "/" + host.split(".")[0] + path.slice(5));
    }
    if (site === "DeviantArt" && /^\/[\w-]+\/art\/[\w-]+-\d+\/?$/.test(path)) return via("fixdeviantart.com");
    if (site === "Newgrounds" && /^\/(?:art\/view\/[\w-]+\/[\w-]+|portal\/view\/\d+)\/?$/.test(path))
      return via("newgroundsez.com");
    if (host === "open.spotify.com" && /^\/(?:track|album|playlist)\/[A-Za-z0-9]{22}\/?$/.test(path)) {
      if (path.startsWith("/track/")) return via("fxspotify.com");
      return via("open.fixspotify.com");
    }
    if (site === "RedNote" && /^\/o\/[\w-]+\/?$/.test(path)) return via("fxrednote.seria.moe");

    if (
      host === "linkedin.com" &&
      /^\/(?:posts\/[^/]+|feed\/update\/urn:li:(?:ugcPost|activity|share):\d+)\/?$/.test(path)
    )
      return via("embeds.now", "/linkedin.com" + path);
    if (site === "HoYoLAB" && /^\/article\/\d+\/?$/.test(path)) return via("hoyo.studiobutter.io.vn");

    let m;
    if (
      ["youtube.com", "m.youtube.com"].includes(host) &&
      (m = path.match(/^\/(?:shorts|live)\/([\w-]{11})\/?$/))
    ) {
      const extra = url.search
        .slice(1)
        .split("&")
        .filter((x) => x && !/^v=/i.test(x));
      return (
        "https://www.youtube.com/watch?v=" + m[1] + (extra.length ? "&" + extra.join("&") : "") + url.hash
      );
    }
    if (host === "pixiv.net" && (m = path.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(artworks\/\d+)\/?$/i)))
      return via("www.phixiv.net", "/" + m[1]);
    if (host === "mastodon.social" && /^\/@[\w.-]+\/\d+\/?$/.test(path))
      return via("fxmas.to", "/mastodon.social" + path);
    if (["facebook.com", "m.facebook.com"].includes(host) && /^\/reel\/\d+\/?$/.test(path))
      return via("facebed.com");
    if (["threads.net", "threads.com"].includes(host) && /^\/@[\w.-]+\/post\/[\w-]+\/?$/.test(path))
      return via("fixthreads.seria.moe");
    if (
      (host === "clips.twitch.tv" && (m = path.match(/^\/([\w-]{8,})\/?$/))) ||
      (["twitch.tv", "m.twitch.tv"].includes(host) && (m = path.match(/^\/\w+\/clip\/([\w-]{8,})\/?$/)))
    )
      return via("fxtwitch.seria.moe", "/clip/" + m[1], "/" + m[1]);
    if (["bilibili.com", "m.bilibili.com"].includes(host) && /^\/video\/BV[a-zA-Z0-9]{10}\/?$/.test(path))
      return via("fxbilibili.seria.moe");
    if (site === "Pinterest" && /^\/pin\/(?:[\w-]+--)?\d+\/?$/.test(path))
      return "https://www.pinterest.com" + path + suffix;
  }

  // Fixed public examples only. Each row has a primary, fallback, path, marker and optional tag.
  const providers = [
    ["fixupx.com", "fxtwitter.com", "/jack/status/20", "just setting up my twttr"],
    ["fxtwitter.com", "fixupx.com", "/jack/status/20", "just setting up my twttr"],
    ["hhinstagram.com", "eeinstagram.com", "/p/BsOGulcndj-/", "world_record_egg"],
    [
      "vxreddit.com",
      "old.reddit.com",
      "/r/pics/comments/92dd8/test_post_please_ignore/",
      "test post please ignore",
    ],
    ["fxbsky.app", "bskye.app", "/profile/pfrazee.com/post/3lech75aa7k2f", "kit pics"],
  ];
  const routes = new Map();
  let timer;
  providers.push(
    ...[
      ["www.phixiv.net", "www.ppxiv.net", "/artworks/124748386", "mika pikazo", "og:image"],
      [
        "fxmas.to",
        "",
        "/mastodon.social/@wonderofscience/110723800573904226",
        "wonder of science",
        "og:video",
      ],
      ["facebed.com", "www.facebed.com", "/reel/578721235067082", "double", "og:video"],
      ["fixthreads.seria.moe", "fzthreads.com", "/@zuck/post/DTa3-B1EbTp", "@zuck", "og:image"],
      [
        "fxtwitch.seria.moe",
        "clips.twitch.tv",
        "/clip/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
        "forsen",
        "og:video",
      ],
      ["fxbilibili.seria.moe", "vxbilibili.com", "/video/BV1SMaJ6nETt", "mate 90", "og:video"],
    ],
  );

  providers.push(
    ...[
      ["tpmblr.com", "txtumblr.com", "/mikf123/172687798174", "mikf123", "og:image"],
      [
        "fixdeviantart.com",
        "",
        "/eneakelo/art/Minimalist-Mountain-Landscape-1178589527",
        "minimalist mountain landscape",
        "og:image",
      ],
      ["fxspotify.com", "open.fixspotify.com", "/track/4cOdK2wGLETKBW3PvgPWqT", "rick astley", "og:title"],
      ["open.fixspotify.com", "", "/album/1ATL5GLyefJaxhQzSPVrLX", "scorpion", "og:image"],
      ["fxrednote.seria.moe", "", "/o/UYLfsAOonh", "chen", "og:image"],
      [
        "embeds.now",
        "",
        "/linkedin.com/feed/update/urn:li:ugcPost:7523059704806273027/",
        "amer kayyal",
        "og:video",
      ],
      ["hoyo.studiobutter.io.vn", "", "/article/47787792", "maintenance preview", "og:image"],
    ],
  );
  async function healthy(host, path, marker, tag = "og:") {
    if (!host) return false;
    try {
      const headers = { "User-Agent": "Discordbot/2.0 (+https://discordapp.com)" };
      if (host === "kktiktok.com") headers.Range = "bytes=0-127";
      if (host === "clips.twitch.tv") path = path.replace("/clip/", "/");
      const response = await fetch("https://" + host + path, { headers });
      if (host === "kktiktok.com") {
        const dest = new URL(response.headers.get("location") || response.url);
        return (
          dest.protocol === "https:" &&
          /\.tiktokcdn(?:-us)?\.com$/.test(dest.hostname) &&
          (response.status === 302 ||
            (response.ok && /^video\//.test(response.headers.get("content-type") || "")))
        );
      }
      if (!response.ok || new URL(response.url).hostname !== host) return false;
      const html = (await response.text()).toLowerCase();
      if (!html.includes(marker)) return false;
      if (host === "embeds.now" && !html.includes("discord:component-embed")) return false;
      if (tag !== "gallery") return html.includes(tag);
      const script = html.match(/<script[^>]*id=["']discord:component-embed["'][^>]*>([\s\S]*?)<\/script>/i);
      return (
        !!script &&
        JSON.parse(script[1]).component.components.some((c) => c.type === 12 && c.items?.length > 1)
      );
    } catch {
      return false;
    }
  }
  const owners = {
    "fixupx.com": "X",
    "fxtwitter.com": "Twitter",
    "hhinstagram.com": "Instagram",
    "vxreddit.com": "Reddit",
    "fxbsky.app": "Bluesky",
    "www.phixiv.net": "Pixiv",
    "fxmas.to": "Mastodon",

    "facebed.com": "Facebook",
    "fixthreads.seria.moe": "Threads",
    "fxtwitch.seria.moe": "Twitch",
    "fxbilibili.seria.moe": "Bilibili",
    "tpmblr.com": "Tumblr",
    "fixdeviantart.com": "DeviantArt",
    "fxspotify.com": "Spotify",
    "open.fixspotify.com": "Spotify",
    "fxrednote.seria.moe": "RedNote",
    "embeds.now": "LinkedIn",
    "hoyo.studiobutter.io.vn": "HoYoLAB",
  };
  // A short code does not tell us whether the post is a photo or video.
  // Probe public examples only. Never send a user's URL to a resolver.
  function tikTokUrl(kind, provider, path) {
    if (kind === "vm" || kind === "vt") return "https://" + kind + "." + provider + path;
    return "https://" + provider + (provider === "embeds.now" ? "/tiktok.com" : "") + path;
  }

  function tikTokLink(host, path, suffix) {
    const short = /^(vm|vt)\.tiktok\.com$/.exec(host);
    const kind = short
      ? /^\/[\w-]+\/?$/.test(path) && short[1]
      : /^\/@[\w.-]+\/(photo|video)\/\d+\/?$/.exec(path)?.[1];
    if (!kind) return;
    const provider = routes.get("TikTok:" + kind) ?? "embeds.now";
    if (provider && (kind === "video" || provider !== "kktiktok.com"))
      return tikTokUrl(kind, provider, path) + suffix;
  }

  async function tikTokProbe(kind, provider, format) {
    const short = kind === "vm" || kind === "vt";
    const photo = format === "photo";
    const id = photo ? "7660087732982517006" : "7691524601595088136";
    const path = short
      ? photo
        ? "/ZS4Pknr1x/"
        : "/ZSbyuXQJu/"
      : (photo ? "/@pointedblind0/photo/" : "/@to3a6hn/video/") + id;
    try {
      const url = tikTokUrl(kind, provider, path);
      const res = await fetch(url, { headers: { "User-Agent": "Discordbot/2.0 (+https://discordapp.com)" } });
      const final = new URL(res.url);
      if (
        !res.ok ||
        final.protocol !== "https:" ||
        (final.hostname !== provider && final.hostname !== new URL(url).hostname)
      )
        return false;
      const html = await res.text();
      if (!html.includes(id)) return false;
      if (!photo) return /og:video["']/.test(html);
      if (provider === "tnktok.com") return (html.match(/og:image["']/g) || []).length > 1;
      const json = html.match(/<script[^>]*id=["']discord:component-embed["'][^>]*>([\s\S]*?)<\/script>/i);
      return (
        !!json && JSON.parse(json[1]).component.components.some((c) => c.type === 12 && c.items?.length > 1)
      );
    } catch {
      return false;
    }
  }

  async function refreshTikTok() {
    const kinds = ["photo", "video", "vm", "vt"];
    if (settings.store.TikTok === false) {
      for (const kind of kinds) routes.delete("TikTok:" + kind);
      return;
    }
    await Promise.all(
      kinds.map(async (kind) => {
        let target = "";
        for (const provider of [
          "embeds.now",
          ...(["photo", "video"].includes(kind) ? ["mbedfx.app"] : []),
          "tnktok.com",
        ]) {
          const ok =
            kind === "photo" || kind === "video"
              ? await tikTokProbe(kind, provider, kind)
              : (await tikTokProbe(kind, provider, "photo")) && (await tikTokProbe(kind, provider, "video"));
          if (ok) {
            target = provider;
            break;
          }
        }
        if (
          !target &&
          kind === "video" &&
          (await healthy("kktiktok.com", "/@willsmith/video/7032216839878905134"))
        )
          target = "kktiktok.com";
        routes.set("TikTok:" + kind, target);
        console.log("TikTok " + kind + " -> " + (target || "original URL"));
      }),
    );
  }

  async function refresh() {
    const run = ++generation;
    await refreshTikTok();
    const checks = new Map();
    function check(host, path, marker, tag) {
      const key = host + path;
      if (!checks.has(key)) checks.set(key, healthy(host, path, marker, tag));
      return checks.get(key);
    }
    for (let offset = 0; offset < providers.length; offset += 5)
      await Promise.all(
        providers.slice(offset, offset + 5).map(async ([primary, backup, path, marker, tag]) => {
          if (settings.store[owners[primary]] === false) {
            routes.delete(primary);
            return;
          }
          const target = (await check(primary, path, marker, tag))
            ? primary
            : (await check(backup, path, marker, tag))
              ? backup
              : "";
          routes.set(primary, target);
          console.log("Preview check " + primary + " -> " + (target || "original URL"));
        }),
      );
    if (run === generation)
      await Promise.all([
        refreshFormats(run),
        refreshExternal(run)
          .then(() => refreshMbed(run))
          .then(() => refreshSecondary(run)),
        refreshEnhanced(run).then(() => refreshMbed(run, true)),
      ]);
  }
  function fixMessage(message) {
    if (typeof message.content !== "string") return;
    const rules = settings.store.hosts.split(",").map((pair) => {
      let [inputHost, outputHost = ""] = pair.split("=");
      inputHost = inputHost.trim().toLowerCase();
      const host = outputHost.trim().toLowerCase();
      return { inputHost, configured: host, outputHost: routes.get(host) ?? host };
    });
    for (const rule of rules.slice()) {
      if (DEFAULT_REPLACEMENTS.some((r) => r.inputHost === rule.inputHost.trim()))
        rules.push({ ...rule, inputHost: "www." + rule.inputHost.trim() });
    }
    message.content = replaceSocialHosts(message.content, rules);
  }
  equicord.definePlugin({
    name: "FixupSocialEmbeds",
    description: "Rewrite social links before sending or editing.",
    authors: [{ name: "patchstep", id: "0" }],
    settings,
    stop() {
      generation++;
      clearInterval(timer);
    },
    start() {
      routes.clear();
      available.clear();
      const samples = [
        ["www.pixiv.net/en/artworks/124748386", "www.phixiv.net/artworks/124748386"],
        ["mastodon.social/@abc/123", "fxmas.to/mastodon.social/@abc/123"],
        ["www.tiktok.com/@abc/video/123", "embeds.now/tiktok.com/@abc/video/123"],
        ["vm.tiktok.com/abc/", "vm.embeds.now/abc/"],
        ["vt.tiktok.com/abc/", "vt.embeds.now/abc/"],
        ["www.tiktok.com/@abc/photo/123", "embeds.now/tiktok.com/@abc/photo/123"],
        ["www.facebook.com/reel/123", "facebed.com/reel/123"],
        ["threads.net/@abc/post/Abc", "fixthreads.seria.moe/@abc/post/Abc"],
        ["twitch.tv/abc/clip/SomeClipName", "fxtwitch.seria.moe/clip/SomeClipName"],
        ["www.bilibili.com/video/BV1SMaJ6nETt", "fxbilibili.seria.moe/video/BV1SMaJ6nETt"],
        ["youtube.com/shorts/8OD-2bQVimk?t=3", "www.youtube.com/watch?v=8OD-2bQVimk&t=3"],
        ["uk.pinterest.com/pin/123/", "www.pinterest.com/pin/123/"],
      ];
      const passed = samples.filter(
        ([input, expected]) =>
          special(
            new URL("https://" + input),
            siteFor(new URL("https://" + input).hostname.replace(/^www\./, "")),
          ) ===
          "https://" + expected,
      ).length;
      console.log("Extended URL self-test " + passed + "/" + samples.length);
      void refresh();
      timer = setInterval(refresh, 30 * 60 * 1000);
      const ok = DEFAULT_REPLACEMENTS.filter((r) => settings.store[siteFor(r.inputHost)] !== false).every(
        (r) =>
          replaceSocialHosts("https://" + r.inputHost + "/test?q=1#f", DEFAULT_REPLACEMENTS) ===
          "https://" + r.outputHost + "/test?q=1#f",
      );
      console.log("FixupSocialEmbeds URL self-test " + (ok ? "passed" : "failed"));
    },
    onBeforeMessageSend(_channelId, message) {
      fixMessage(message);
    },

    onBeforeMessageEdit(_channelId, _messageId, message) {
      fixMessage(message);
    },
  });
})();

  if (!plugin) throw Error("FixupSocialEmbeds did not register");
  return plugin;
}


  // QuickJS has no browser URL class. Accept only simple public HTTP(S) hosts.
  class PublicURL {
    constructor(input) {
      const match = /^(https?:)\/\/([A-Za-z0-9.-]+)(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i.exec(input);
      if (!match || /[\\\s\x00-\x1f]/.test(input)) throw Error("Unsupported URL");
      this.protocol = match[1].toLowerCase();
      this.hostname = match[2].toLowerCase();
      this.pathname = match[3] || "/";
      this.search = match[4] || "";
      this.hash = match[5] || "";
    }
    get origin() { return this.protocol + "//" + this.hostname; }
    toString() { return this.origin + this.pathname + this.search + this.hash; }
  }
  const plugin = makePlugin({
    URL: PublicURL,
    console: { log: (...args) => phoenix.log.info(...args) },
    setTimeout: (fn, ms) => phoenix.sleep(ms).then(fn),
    setInterval(fn, ms) {
      const timer = { active: true };
      async function repeat() {
        while (timer.active) {
          await phoenix.sleep(ms);
          if (timer.active) await fn();
        }
      }
      repeat().catch(err => phoenix.log.warn(String(err)));
      return timer;
    },
    clearInterval(timer) { if (timer) timer.active = false; },
    settings(defs) {
      const schema = {};
      for (const [key, spec] of Object.entries(defs)) {
        schema[key] = { ...spec, title: key };
      }
      return { store: phoenix.settings.define(schema) };
    },
    async fetch(url, init) {
      // Phoenix omits final URLs and headers. Never claim a media redirect we cannot verify.
      const host = new PublicURL(url).hostname;
      if (host === "kktiktok.com") throw Error("Media redirects unavailable");
      const spotify = host === "fixspotify.link";
      const response = await phoenix.fetch(url, {
        ...init, redirectHosts: spotify ? ["open.fixspotify.com"] : [host, ...(host.endsWith(".embeds.now") ? ["embeds.now"] : host.endsWith(".tnktok.com") ? ["tnktok.com"] : [])]
      });
      const text = response.text();
      // Require the expected playlist in the fetched redirect body.
      if (spotify && !text.includes("open.fixspotify.com/playlist/29X5jraZJzOuSNF45dhca5")) throw Error("Unexpected playlist");
      return { url: spotify ? "https://open.fixspotify.com/playlist/29X5jraZJzOuSNF45dhca5" : url,
        ok: response.ok, status: response.status, text: () => text };
    }
  });
  phoenix.messages.onSend(text => {
    const message = { content: text };
    plugin.onBeforeMessageSend("", message);
    if (text !== message.content) return message.content;
  });
  phoenix.discord.onRequest({method:"PATCH",pathPrefix:"/channels/",pathIncludes:"/messages/"}, req => {
    const match = /^\/channels\/(\d+)\/messages\/(\d+)(?:\?.*)?$/.exec(req.path);
    if (!match) return;
    const body = req.json();
    if (typeof body?.content !== "string") return;
    const message = { content: body.content };
    plugin.onBeforeMessageEdit(match[1], match[2], message);
    if (body.content !== message.content) return { body: { ...body, content: message.content } };
  });
  phoenix.onUnload(() => plugin.stop());
  plugin.start();
})();

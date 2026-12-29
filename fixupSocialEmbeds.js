// @name FixupSocialEmbeds
// @description Rewrite social links before sending or editing.
// @author patchstep 0
// @tags Chat, Utility
// @enabled true
// Modified 2026-12-29 for Equicord-2 with additional sites, health checks and fallback routing.
// Equicord-2 adaptation of mia-cx/equicord-plugins 2c491eb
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
    { inputHost: "twitter.com", outputHost: "fxtwitter.com" }
];

const URL_REGEX = /(https?:\/\/[^\s<]+[^<.,:;"'>)|\]\s])/gi;

function normalizeHost(value) {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed) return "";

    try {
        return new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`).hostname;
    } catch {
        return trimmed.replace(/^\.+|\.+$/g, "");
    }
}

function replaceUrlHost(value, replacements) {
    let url;

    try {
        url = new URL(value);
    } catch {
        return value;
    }

    if (url.username || url.password) return value;
    const currentHost = url.hostname.toLowerCase();
    const replacement = replacements.find(rule =>
        normalizeHost(rule.inputHost) === currentHost
        && normalizeHost(rule.outputHost)
);

    if (!replacement) return special(url) || value;

    url.hostname = normalizeHost(replacement.outputHost);
    return url.toString();
}

function replaceSocialHosts(content, replacements) {
    if (!/https?:\/\//i.test(content)) return content;
    return content.replace(URL_REGEX, url => replaceUrlHost(url, replacements));
}


const settings = equicord.definePluginSettings({
    hosts: {type: equicord.OptionType.STRING, description: "Comma-separated input=output host pairs",
        default: DEFAULT_REPLACEMENTS.map(r=>r.inputHost+"="+r.outputHost).join(", ")}
});

function special(url) {
    const host=url.hostname.toLowerCase().replace(/^www\./,"");
    const path=url.pathname, suffix=url.search+url.hash;
    if (url.port) return;
    function via(primary, p=path, backupPath=p) {
        const dest=routes.get(primary) ?? primary;
        if (!dest) return;
        return "https://"+dest+(dest===primary?p:backupPath)+suffix;
    }
    let m;
    if (["youtube.com","m.youtube.com"].includes(host) && (m=path.match(/^\/shorts\/([\w-]{11})\/?$/))) {
        const extra=url.search.slice(1).split("&").filter(x=>x&&!/^v=/i.test(x));
        return "https://www.youtube.com/watch?v="+m[1]+(extra.length?"&"+extra.join("&"):"")+url.hash;
    }
    if (host==="pixiv.net" && (m=path.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(artworks\/\d+)\/?$/i)))
        return via("www.phixiv.net","/"+m[1]);
    if (host==="mastodon.social" && /^\/@[\w.-]+\/\d+\/?$/.test(path))
        return via("fxmas.to","/mastodon.social"+path);
    if (["tiktok.com","m.tiktok.com"].includes(host) && /^\/@[\w.-]+\/video\/\d+\/?$/.test(path))
        return via("tnktok.com");
    if (["vm.tiktok.com","vt.tiktok.com"].includes(host) && /^\/[\w-]+\/?$/.test(path)) {
        const dest=routes.get("tnktok.com") ?? "tnktok.com";
        if (dest) return "https://"+host.slice(0,3)+dest+path+suffix;
    }
    if (["facebook.com","m.facebook.com"].includes(host) && /^\/reel\/\d+\/?$/.test(path))
        return via("facebed.com");
    if (["threads.net","threads.com"].includes(host) && /^\/@[\w.-]+\/post\/[\w-]+\/?$/.test(path))
        return via("fixthreads.seria.moe");
    if (host==="clips.twitch.tv" && (m=path.match(/^\/([\w-]{8,})\/?$/)) ||
        ["twitch.tv","m.twitch.tv"].includes(host) && (m=path.match(/^\/\w+\/clip\/([\w-]{8,})\/?$/)))
        return via("fxtwitch.seria.moe","/clip/"+m[1],"/"+m[1]);
    if (["bilibili.com","m.bilibili.com"].includes(host) && /^\/video\/BV[a-zA-Z0-9]{10}\/?$/.test(path))
        return via("fxbilibili.seria.moe");
    if (/^(?:(?:[a-z]{2}|[a-z]{2}-[a-z]{2})\.)?pinterest\.(?:com|co\.uk|ca|de|es|fr|it|jp|com\.au|com\.mx|com\.br|co\.kr|pt|ch|at|se|nz|ph|cl|dk|ie|nl|ru|co\.nz|co\.in|in)$/.test(host) &&
        /^\/pin\/(?:[\w-]+--)?\d+\/?$/.test(path))
        return "https://www.pinterest.com"+path+suffix;
}

const providers = [
    ["fixupx.com","fxtwitter.com","/jack/status/20","just setting up my twttr"],
    ["fxtwitter.com","fixupx.com","/jack/status/20","just setting up my twttr"],
    ["hhinstagram.com","eeinstagram.com","/p/BsOGulcndj-/","world_record_egg"],
    ["vxreddit.com","old.reddit.com","/r/pics/comments/92dd8/test_post_please_ignore/","test post please ignore"],
    ["fxbsky.app","bskye.app","/profile/pfrazee.com/post/3lech75aa7k2f","kit pics"]
];
const routes = new Map();
let timer;
providers.push(...[
  [
    "www.phixiv.net",
    "www.ppxiv.net",
    "/artworks/124748386",
    "mika pikazo",
    "og:image"
  ],
  [
    "fxmas.to",
    "",
    "/mastodon.social/@wonderofscience/110723800573904226",
    "wonder of science",
    "og:video"
  ],
  [
    "tnktok.com",
    "kktiktok.com",
    "/@willsmith/video/7032216839878905134",
    "willsmith",
    "og:video"
  ],
  [
    "facebed.com",
    "www.facebed.com",
    "/reel/578721235067082",
    "double",
    "og:video"
  ],
  [
    "fixthreads.seria.moe",
    "fzthreads.com",
    "/@zuck/post/DTa3-B1EbTp",
    "@zuck",
    "og:image"
  ],
  [
    "fxtwitch.seria.moe",
    "clips.twitch.tv",
    "/clip/ColdbloodedPowerfulDurianPupper-zS2syJ91CNRIqC4v",
    "forsen",
    "og:video"
  ],
  [
    "fxbilibili.seria.moe",
    "vxbilibili.com",
    "/video/BV1SMaJ6nETt",
    "mate 90",
    "og:video"
  ]
]);
async function healthy(host,path,marker,tag="og:"){
    if(!host) return false;
    try {
        const headers={"User-Agent":"Discordbot/2.0 (+https://discordapp.com)"};
        if(host==="kktiktok.com") headers.Range="bytes=0-127";
        if(host==="clips.twitch.tv") path=path.replace("/clip/","/");
        const response=await fetch("https://"+host+path,{headers});
        if(host==="kktiktok.com") {
            const dest=new URL(response.headers.get("location")||response.url);
            return dest.protocol==="https:" && /\.tiktokcdn(?:-us)?\.com$/.test(dest.hostname) &&
                (response.status===302 || (response.ok && /^video\//.test(response.headers.get("content-type")||"")));
        }
        if(!response.ok || new URL(response.url).hostname!==host) return false;
        const html=(await response.text()).toLowerCase();
        return html.includes(tag) && html.includes(marker);
    } catch {return false;}
}
async function refresh(){
    const checks=new Map();
    function check(host,path,marker,tag){
        if(!checks.has(host)) checks.set(host,healthy(host,path,marker,tag));
        return checks.get(host);
    }
    await Promise.all(providers.map(async ([primary,backup,path,marker,tag])=>{
        const target=await check(primary,path,marker,tag)?primary:await check(backup,path,marker,tag)?backup:"";
        routes.set(primary,target);
        console.log("Preview check "+primary+" -> "+(target||"original URL"));
    }));
}
function fixMessage(message) {
    if (typeof message.content !== "string") return;
    const rules = settings.store.hosts.split(",").map(pair=>{
        const [inputHost,outputHost=""]=pair.split("=");
        const host=outputHost.trim().toLowerCase();
        return {inputHost,outputHost:routes.get(host) ?? host};
    });
    for(const rule of rules.slice()){
        if(DEFAULT_REPLACEMENTS.some(r=>r.inputHost===rule.inputHost.trim()))
            rules.push({...rule,inputHost:"www."+rule.inputHost.trim()});
    }
    message.content = replaceSocialHosts(message.content,rules);
}
equicord.definePlugin({
    name:"FixupSocialEmbeds",description:"Rewrite social links before sending or editing.",
    authors:[{name:"patchstep",id:"0"}],settings,
    stop(){ clearInterval(timer); },
    start(){
        routes.clear();
        const samples=[
  [
    "www.pixiv.net/en/artworks/124748386",
    "www.phixiv.net/artworks/124748386"
  ],
  [
    "mastodon.social/@abc/123",
    "fxmas.to/mastodon.social/@abc/123"
  ],
  [
    "www.tiktok.com/@abc/video/123",
    "tnktok.com/@abc/video/123"
  ],
  [
    "www.facebook.com/reel/123",
    "facebed.com/reel/123"
  ],
  [
    "threads.net/@abc/post/Abc",
    "fixthreads.seria.moe/@abc/post/Abc"
  ],
  [
    "twitch.tv/abc/clip/SomeClipName",
    "fxtwitch.seria.moe/clip/SomeClipName"
  ],
  [
    "www.bilibili.com/video/BV1SMaJ6nETt",
    "fxbilibili.seria.moe/video/BV1SMaJ6nETt"
  ],
  [
    "youtube.com/shorts/8OD-2bQVimk?t=3",
    "www.youtube.com/watch?v=8OD-2bQVimk&t=3"
  ],
  [
    "uk.pinterest.com/pin/123/",
    "www.pinterest.com/pin/123/"
  ]
];
        const passed=samples.filter(([input,expected])=>replaceSocialHosts("https://"+input,[])==="https://"+expected).length;
        console.log("Extended URL self-test "+passed+"/"+samples.length);
        void refresh();
        timer=setInterval(refresh, 30*60*1000);
        const ok=DEFAULT_REPLACEMENTS.every(r=>replaceSocialHosts("https://"+r.inputHost+"/test?q=1#f",DEFAULT_REPLACEMENTS)==="https://"+r.outputHost+"/test?q=1#f");
        console.log("FixupSocialEmbeds URL self-test "+(ok?"passed":"failed"));
    },
    onBeforeMessageSend(_channelId, message) {
        fixMessage(message);
    },

    onBeforeMessageEdit(_channelId, _messageId, message) {
        fixMessage(message);
    }
});

})();


// SPDX-License-Identifier: GPL-3.0-or-later
const fs = require("node:fs"), vm = require("node:vm");
process.chdir(__dirname);
const read = path => fs.readFileSync(path, "utf8").replace(/\r\n/g,"\n");
const core = read("fixupSocialEmbeds.js");
const shared = read("adapters/shared.js").replace("/* ENGINE */", () => core.slice(core.indexOf("/*")));
const output = "clients/";
const vc = "fixupSocialEmbeds/";
const save = (path, text) => {
  fs.mkdirSync(require("node:path").dirname(path), { recursive: true });
  fs.writeFileSync(path,text);
};

// Exercise failure paths offline so the native bridge accepts only exact public samples.
async function probes() {
  const urls = new Set();
  let instance;
  const equicord = {
    OptionType: { STRING: "text", BOOLEAN: "switch" },
    definePlugin: p => instance = p,
    definePluginSettings: defs => ({ store: Object.fromEntries(Object.entries(defs).map(([k,v]) => [k,v.default === false ? true : v.default])) })
  };
  vm.runInNewContext(core, { equicord, URL, setTimeout: queueMicrotask, setInterval: () => 1, clearInterval() {},
    fetch: async url => {
      urls.add(url);
      if (url.startsWith("https://fixspotify.link/")) return { status:302,headers:{get:()=>"https://open.fixspotify.com/playlist/29X5jraZJzOuSNF45dhca5"} };
      if (url.endsWith("/PuFIHwypn")) return {ok:true,url,text:()=>"5173102157758765 fix.vg/media/weibo/image/"};
      if (url.includes("ZS4Pknr1x")) return {ok:true,url,text:()=>'7660087732982517006 og:image" og:image" <script id="discord:component-embed">{"component":{"components":[{"type":12,"items":[{},{}]}]}}</script>'};
      throw Error("offline");
    }
  });
  instance.start();
  await new Promise(resolve=>setImmediate(resolve));
  instance.stop();
  if (urls.size < 70) throw Error("Incomplete probe collection");
  return JSON.stringify([...urls].sort(),null,4);
}
(async()=>{
  for (const [file,target] of [["betterdiscord","betterdiscord/FixupSocialEmbeds.plugin.js"],["sunbird","sunbird/FixupSocialEmbeds.js"]])
    save(output+target,read("adapters/"+file+".js").replace("/* SHARED */",()=>shared));
  save(vc+"engine.js",shared+"\nexport default makePlugin;\n");
  save(vc+"index.tsx",read("adapters/index.ts"));
  const samples=await probes();
  save(vc+"native.ts",read("adapters/native.ts").replace("/* PROBES */",()=>samples));
})();

// SPDX-License-Identifier: GPL-3.0-or-later
// Offline tests. CLIENT_SOURCES points at the four optional client source snapshots.
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ts = require("typescript");
const root = process.env.CLIENT_SOURCES;
const read = p => fs.readFileSync(path.join(__dirname,p), "utf8");
const cases = [
 ["https://x.com/jack/status/20?utm_source=test","https://fixupx.com/jack/status/20"],
 ["See https://twitter.com/jack/status/20!","See https://fxtwitter.com/jack/status/20!"],
 ["https://instagram.com/p/BsOGulcndj-/","https://hhinstagram.com/p/BsOGulcndj-/"],
 ["https://youtu.be/abcdefghijk?si=abc&t=12","https://youtu.be/abcdefghijk?t=12"],
 ["https://vm.tiktok.com/ZS4Pknr1x/","https://vm.embeds.now/ZS4Pknr1x/"],
 ["https://www.tiktok.com/@a/photo/123","https://embeds.now/tiktok.com/@a/photo/123"],
 ["https://www.tiktok.com/@a/video/123","https://embeds.now/tiktok.com/@a/video/123"],
 ["https://x.com/private?token=example"],["<https://x.com/jack/status/20>"],
 ["https://example.org/unchanged"],["https://x.com.evil.invalid/anything"],
 [String.fromCharCode(96)+"https://x.com/jack/status/20"+String.fromCharCode(96)]
];
const pending = () => new Promise(()=>{});
const env = { URL, setInterval:()=>1, clearInterval(){}, setTimeout(){}, console:{log(){}},fetch:pending };
function load(src, imports={}, globals={}) {
 const out=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const exports={};
 new Function("exports","require",...Object.keys(globals),out)(exports,key=>{
   assert.ok(Object.hasOwn(imports,key),key);return imports[key]
 },...Object.values(globals));
 return exports;
}
const defaults = defs=>Object.fromEntries(Object.entries(defs).map(([k,d])=>[k,d.default]));
function source(name,file){
 return require("node:child_process").execFileSync("git",["-C",path.join(root,name),"show","HEAD:"+file],{encoding:"utf8"});
}
function better(){
 const actions = {sendMessage:(id,msg)=>msg.content,editMessage:(id,mid,msg)=>msg.content??msg};
 const old=actions.sendMessage;
 const patcher=root?load(source("BetterDiscord","src/betterdiscord/modules/patcher.ts"),{
   "@common/logger":{default:{err:assert.fail}},"./discordmodules":{default:{}},"@webpack":{}
 }).default:null;
 const saved={};
 class BdApi {
   Data={load:k=>saved[k],save:(k,v)=>saved[k]=v};
   Webpack={getByKeys:()=>actions};
   Net={fetch:pending};
   Patcher={before:(obj,key,cb)=>{
     if(patcher)return patcher.before("FixupSocialEmbeds",obj,key,cb);
     const original=obj[key];obj[key]=(...args)=>{cb(obj,args);return original(...args)};
   },unpatchAll:()=>patcher?patcher.unpatchAll("FixupSocialEmbeds"):actions.sendMessage=old};
 }
 const module={exports:{}};
 const document={createElement:()=>({style:{},children:[],append(x){this.children.push(x)}})};
 vm.runInNewContext(read("clients/betterdiscord/FixupSocialEmbeds.plugin.js"),{module,BdApi,...env,document});
 const bd=new module.exports();bd.start();
 for(const [src,dst=src] of cases){
   assert.equal(actions.sendMessage("1",{content:src}),dst);
   assert.equal(actions.editMessage("1","2",{content:src}),dst);
   assert.equal(actions.editMessage("1","2",src),dst);
 }
 const toggle=bd.getSettingsPanel().children.find(el=>el.textContent.startsWith("X ")).children[0];
 toggle.checked=false;toggle.onchange();assert.equal(saved.X,false);
 assert.equal(actions.sendMessage("1",{content:cases[0][0]}),cases[0][0]);
 bd.stop();assert.equal(actions.sendMessage,old);
 console.log("BetterDiscord send, edit, settings, unpatch OK");
}
async function vencord(name){
 const repo=name==="Vesktop"?"Vencord":name;
 const dir="fixupSocialEmbeds/";
 const native=load(read(dir+"native.ts"),{},{
   fetch:async url=>new Response("sample",{status:200})
 });
 assert.equal(await native.checkPreview(null,"https://example.org/"),null);
 for(const format of ["weibo.com/7405254778","m.weibo.cn/status"])assert.ok(await native.checkPreview(null,"https://fix.vg/"+format+"/PuuM33YS9"));
 assert.equal((await native.checkPreview(null,"https://fixupx.com/jack/status/20")).body,"sample");
 const engine=load(read(dir+"engine.js"),{},env);
 const plugin=load(read(dir+"index.tsx"),{
   "./engine":engine,"@api/Settings":{definePluginSettings:d=>({store:defaults(d)})},
   "@utils/types":{default:p=>p,OptionType:{BOOLEAN:3,STRING:0}}
 },{...env,VencordNative:{pluginHelpers:{FixupSocialEmbeds:{checkPreview:pending}}}}).default;
 let send=plugin.onBeforeMessageSend,edit=plugin.onBeforeMessageEdit;
 if(root){
   const events=load(source(repo,"src/api/MessageEvents.ts"),{"@utils/Logger":{Logger:class{error=assert.fail}},"@webpack/common":{}});
   events.addMessagePreSendListener(send);events.addMessagePreEditListener(edit);
   send=events._handlePreSend;edit=events._handlePreEdit;
   if(name==="Vesktop"){
     const loader=source(name,"src/main/utils/vencordLoader.ts");
     const files=loader.match(/export const FILES_TO_DOWNLOAD = \[[^\]]+\];/)[0];
     const validate=loader.match(/export async function isValidVencordInstall[^]*?\n}/)[0];
     const helper=load(files+"\n"+validate,{}, {join:path.join,existsAsync:fs.existsSync});
     assert.ok(await helper.isValidVencordInstall(path.join(root,"Vencord","dist")));
   }
 }
 plugin.start();
 for(const [src,dst=src] of cases){
   const a={content:src},b={content:src};await send("1",a,{}, {}, {});await edit("1","2",b);
   assert.equal(a.content,dst);assert.equal(b.content,dst);
 }
 plugin.settings.store.X=false;
 const off={content:cases[0][0]};await send("1",off,{},{},{});assert.equal(off.content,cases[0][0]);
 plugin.stop();console.log(name+" send, edit, settings, IPC allowlist OK");
}
async function sunbird(){
 const q=await require("quickjs-emscripten").getQuickJS();
 const script=read("clients/sunbird/FixupSocialEmbeds.js");
 const prelude="const cases="+JSON.stringify(cases)+";const defaults="+defaults.toString()+";"+`
 let send, edit, store, unload;
 const phoenix={settings:{define:d=>store=defaults(d)}, log:{info(){},warn(){}}, sleep:()=>new Promise(()=>{}),
   fetch:()=>new Promise(()=>{}),onUnload:fn=>unload=fn,messages:{onSend:fn=>send=fn},
   discord:{onRequest:(f,fn)=>{if(f.method!=="PATCH"||f.pathPrefix!=="/channels/")throw Error("filter");edit=fn}}};`;
 const test=`
 for(const [src,dst=src] of cases){
   if((send(src)??src)!==dst)throw Error("send "+src);
   const req={path:"/channels/1/messages/2",json:()=>({content:src,flags:4})};
   const result=edit(req)?.body??req.json();
   if(result.content!==dst || result.flags!==4)throw Error("edit "+src);
   if(edit({...req,path:"/channels/1/messages/2/reactions"}))throw Error("wrong path");
 }
 store.X=false;if(send(cases[0][0])!==undefined)throw Error("disabled");
 unload();true;`;
 assert.equal(q.evalCode(prelude+"\n"+script+"\n"+test),true);
 console.log("Sunbird QuickJS send, PATCH edits, settings, unload OK");
}
(async()=>{better();await sunbird();for(const name of ["Vencord","Vesktop","Equicord"])await vencord(name)})().catch(e=>{console.error(e);process.exitCode=1});

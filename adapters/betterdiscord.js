/**
 * @name FixupSocialEmbeds
 * @author patchstep and contributors
 * @version 1.0.0
 * @description Fix social previews when sending and editing messages.
 * @source https://github.com/JamL0LS/FixupSocialEmbeds
 */
// SPDX-License-Identifier: GPL-3.0-or-later
/* SHARED */
module.exports = class FixupSocialEmbeds {
  constructor() {
    this.api = new BdApi("FixupSocialEmbeds");
    this.plugin = makePlugin({
      URL, console, setTimeout, setInterval, clearInterval,
      fetch: (url, init) => this.api.Net.fetch(url, init),
      settings: defs => {
        this.defs = defs;
        const store = {};
        for (const [key, def] of Object.entries(defs)) {
          const saved = this.api.Data.load(key);
          store[key] = typeof saved === typeof def.default ? saved : def.default;
        }
        return { store };
      }
    });
  }
  start() {
    const { Webpack, Patcher } = this.api;
    const send = Webpack.getByKeys("sendMessage","editMessage") || Webpack.getByKeys("sendMessage");
    const edit = send?.editMessage ? send : Webpack.getByKeys("editMessage");
    if (!send || !edit) throw Error("Discord message actions unavailable");
    try {
      Patcher.before(send, "sendMessage", (_, args) => {
        if (typeof args[1]?.content === "string") this.plugin.onBeforeMessageSend(args[0], args[1]);
      });
      Patcher.before(edit, "editMessage", (_, args) => {
        const value = args[2];
        if (typeof value === "string") {
          const obj = { content: value };
          this.plugin.onBeforeMessageEdit(args[0], args[1], obj);
          args[2] = obj.content;
        } else if (typeof value?.content === "string") this.plugin.onBeforeMessageEdit(args[0], args[1], value);
      });
      this.plugin.start();
    } catch (error) { Patcher.unpatchAll(); throw error; }
  }
  stop() { this.api.Patcher.unpatchAll(); this.plugin.stop(); }
  getSettingsPanel() {
    const panel = document.createElement("div");
    for (const [key, def] of Object.entries(this.defs)) {
      const label = document.createElement("label");
      label.style.cssText = "display:block;margin:12px;color:var(--text-normal)";
      label.textContent = key + " — " + def.description + " ";
      const input = document.createElement("input");
      const bool = typeof def.default === "boolean";
      input.type = bool ? "checkbox" : "text";
      const prop = bool ? "checked" : "value";
      input[prop] = this.plugin.settings.store[key];
      input.onchange = () => {
        this.plugin.settings.store[key] = input[prop];
        this.api.Data.save(key, input[prop]);
      };
      label.append(input);
      panel.append(label);
    }
    return panel;
  }
};

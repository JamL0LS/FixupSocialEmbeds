// @name FixupSocialEmbeds
// @description Fix social previews when sending and editing messages.
// @version 1.0.0
// @author patchstep and contributors
// @permissions messages http discord-write
// SPDX-License-Identifier: GPL-3.0-or-later

(() => {
  /* SHARED */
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

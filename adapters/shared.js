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
  /* ENGINE */
  if (!plugin) throw Error("FixupSocialEmbeds did not register");
  return plugin;
}


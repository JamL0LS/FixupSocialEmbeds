// SPDX-License-Identifier: GPL-3.0-or-later
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import makePlugin from "./engine";

async function probe(url: string) {
    const native = VencordNative.pluginHelpers.FixupSocialEmbeds as PluginNative<typeof import("./native")>;
    const result = await native.checkPreview(url);
    if (!result) throw new Error("Preview unavailable");
    return {
        ...result,
        headers: { get: (key: string) => key === "location" ? result.location : result.mime },
        text: () => result.body
    };
}

const engine = makePlugin({
    URL, console, setTimeout, setInterval, clearInterval,
    OptionType: { STRING: OptionType.STRING, BOOLEAN: OptionType.BOOLEAN },
    settings: definePluginSettings, fetch: probe
});

export default definePlugin({
    name: "FixupSocialEmbeds",
    description: "Fix social previews before sending or editing messages.",
    authors: [{ name: "patchstep and contributors", id: 0n }],
    settings: engine.settings,
    start() {
        // Preserve the original five-host plugin's settings once on upgrade.
        const store = engine.settings.store;
        const previous = store.hostReplacements;
        if (Array.isArray(previous) && !store.socialHostsMigrated) {
            if (previous.every(pair => typeof pair?.inputHost === "string" && typeof pair?.outputHost === "string"))
                store.hosts = previous.map(pair => pair.inputHost + "=" + pair.outputHost).join(", ");
            store.socialHostsMigrated = true;
        }
        engine.start();
    },
    stop: engine.stop,
    onBeforeMessageSend: engine.onBeforeMessageSend,
    onBeforeMessageEdit: engine.onBeforeMessageEdit
});

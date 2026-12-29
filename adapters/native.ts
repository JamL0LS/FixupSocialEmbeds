// SPDX-License-Identifier: GPL-3.0-or-later
import type { IpcMainInvokeEvent } from "electron";

// Generated from public health checks. Never expose arbitrary network access via IPC.
const probes = new Set<string>(/* PROBES */);
export async function checkPreview(_: IpcMainInvokeEvent, url: string) {
    if (!probes.has(url)) return null;
    const headers: Record<string, string> = { "User-Agent": "Discordbot/2.0 (+https://discordapp.com)" };
    if (url.startsWith("https://kktiktok.com/")) headers.Range = "bytes=0-127";
    try {
        const response = await fetch(url, { headers, redirect: "manual", signal: AbortSignal.timeout(12000) });
        const mime = response.headers.get("content-type") || "";
        const location = response.headers.get("location");
        let body = "";
        if (response.ok && !mime.startsWith("video/") && response.body) {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let size = 0;
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.length;
                if (size > 2000000) { await reader.cancel(); return null; }
                body += decoder.decode(value, { stream: true });
            }
            body += decoder.decode();
        } else await response.body?.cancel();
        return { ok: response.ok, status: response.status, url, mime, location, body };
    } catch { return null; }
}

// SPDX-License-Identifier: GPL-3.0-or-later
// Node 22+. No npm packages, API token, remote shell commands or self-update.
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { Script } = require("node:vm");
const { join, dirname, resolve, basename } = path;
const platform = process.platform,
  win = platform === "win32",
  mac = platform === "darwin";
const state = join(
  win
    ? process.env.LOCALAPPDATA
    : mac
      ? join(os.homedir(), "Library", "Application Support")
      : process.env.XDG_STATE_HOME || join(os.homedir(), ".local", "state"),
  "FixupSocialEmbeds",
);
const runner = join(state, "updater.cjs");
const api = "https://api.github.com/repos/JamL0LS/FixupSocialEmbeds";
const initial = {
  "fixupSocialEmbeds.js": "6746ee8e6398ee2ad61ab9d73f2c48af26776dab",
  "clients/betterdiscord/FixupSocialEmbeds.plugin.js": "cfeab9de73796d3fcb34c5469ebec735d9890276",
  "clients/sunbird/FixupSocialEmbeds.js": "b575a2967f155b387fe414991ef950574be29aa8",
  "fixupSocialEmbeds/engine.js": "31429cf54f773ea7fe011cb951bfabf6b2f02bef",
  "fixupSocialEmbeds/index.tsx": "2f10d0e1adb66c1d989a164f7a9a42ad8e84645d",
  "fixupSocialEmbeds/native.ts": "27ef693393fe437a9abde4eda28d1d4888cf1d0d",
};
const simple = {
  sunbird: "clients/sunbird/FixupSocialEmbeds.js",
  betterdiscord: "clients/betterdiscord/FixupSocialEmbeds.plugin.js",
  "equicord-2": "fixupSocialEmbeds.js",
};
const ids = [...Object.keys(simple), "vencord", "vesktop", "equicord"];
function insist(ok, msg) {
  if (!ok) throw Error(msg);
}
function hash(data) {
  return createHash("sha1")
    .update("blob " + data.length + "\0")
    .update(data)
    .digest("hex");
}
const normal = (data) => Buffer.from(data.toString("utf8").replace(/\r\n/g, "\n"));
const json = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const mkdir = (p) => fs.mkdirSync(p, { recursive: true, mode: 0o700 });
function write(file, bytes) {
  mkdir(dirname(file));
  const tmp = file + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, bytes, { flag: "wx", mode: 0o600 });
  try {
    fs.renameSync(tmp, file);
  } finally {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
function target(client, location) {
  insist(ids.includes(client), "Choose " + ids.join(", "));
  const compiled = !simple[client];
  if (!location && win && client === "equicord-2")
    location = join(
      process.env.EQUICORD_HOME || join(process.env.LOCALAPPDATA, "Equicord"),
      "plugins",
      "fixupSocialEmbeds.js",
    );
  if (!location && win && client === "betterdiscord")
    location = join(process.env.APPDATA, "BetterDiscord", "plugins", "FixupSocialEmbeds.plugin.js");
  insist(location, "Provide the existing plugin file or the client source checkout.");
  const root = resolve(location);
  insist(!/[\r\n"]/.test(root), "Invalid path");
  const files = compiled
    ? Object.keys(initial).filter((k) => k.startsWith("fixupSocialEmbeds/"))
    : [simple[client]];
  if (compiled) {
    const pkg = json(join(root, "package.json"));
    insist(pkg.name === (client === "equicord" ? "equicord" : "vencord"), "Wrong client checkout");
    insist(fs.existsSync(join(root, "node_modules")), "Use an already working desktop source checkout");
  }
  const paths = files.map((k) => (compiled ? join(root, "src", "userplugins", k) : root));
  for (const file of paths) {
    insist(fs.lstatSync(file).isFile(), "Expected a regular installed file: " + file);
    if (compiled)
      insist(
        fs.realpathSync(file) === join(fs.realpathSync(root), path.relative(root, file)),
        "Linked plugin path refused",
      );
  }
  return { client, compiled, root, files, paths };
}
async function request(route) {
  const response = await fetch(api + route, {
    headers: { "User-Agent": "FixupSocialEmbeds-Desktop-Updater", "Cache-Control": "no-cache" },
    redirect: "error",
    signal: AbortSignal.timeout(25000),
  });
  insist(response.ok, "GitHub HTTP " + response.status);
  return response.json();
}
async function manifest() {
  const tree = await request("/git/trees/main?recursive=1");
  insist(!tree.truncated && /^[a-f0-9]{40}$/.test(tree.sha), "Incomplete GitHub tree");
  return tree;
}
async function download(entry) {
  const blob = await request("/git/blobs/" + entry.sha);
  insist(blob.encoding === "base64", "Invalid blob encoding");
  const data = Buffer.from(blob.content, "base64");
  insist(data.length === entry.size && hash(data) === entry.sha, "GitHub blob mismatch");
  return data;
}
function outputs(t) {
  const paths = [];
  for (const rel of t.client === "equicord" ? ["dist/desktop", "dist/equibop"] : ["dist"]) {
    const dir = join(t.root, rel);
    if (!fs.existsSync(dir)) continue;
    insist(fs.realpathSync(dir) === join(fs.realpathSync(t.root), rel), "Linked output directory refused");
    for (const f of fs.readdirSync(dir)) {
      if (
        !/^(?:patcher|renderer|main|preload|vencordDesktop(?:Main|Renderer|Preload))\.(?:js|css)(?:\.map|\.LEGAL\.txt)?$|^package\.json$/.test(
          f,
        )
      )
        continue;
      const p = join(dir, f);
      insist(fs.lstatSync(p).isFile(), "Unexpected build output");
      paths.push(p);
    }
  }
  return paths;
}
function compile(t) {
  execFileSync(
    process.execPath,
    ["--require=./scripts/suppressExperimentalWarnings.js", "scripts/build/build.mjs"],
    { cwd: t.root, windowsHide: true, timeout: 180000, maxBuffer: 4e6, stdio: "pipe" },
  );
  const dir = t.client === "equicord" ? "dist/desktop" : "dist";
  const names =
    t.client === "vesktop"
      ? ["vencordDesktopRenderer.js", "vencordDesktopMain.js"]
      : ["renderer.js", "patcher.js"];
  for (const f of names)
    insist(
      fs.readFileSync(join(t.root, dir, f), "utf8").includes("FixupSocialEmbeds"),
      "Missing plugin in " + f,
    );
}
async function apply(t, tree, prior, dir, get = download, build = compile) {
  const originals = t.paths.map((p) => fs.readFileSync(p));
  const expected = {},
    changes = [];
  for (const [i, key] of t.files.entries()) {
    const item = tree.tree.find((e) => e.path === key);
    insist(
      item?.type === "blob" &&
        item.mode === "100644" &&
        item.size > 200 &&
        item.size < 1000000 &&
        /^[0-9a-f]{40}$/.test(item.sha),
      "Invalid or missing " + key,
    );
    const local = hash(originals[i]),
      lf = hash(normal(originals[i]));
    expected[key] = item.sha;
    if (local === item.sha || lf === item.sha) continue;
    const previous = prior ? prior[key] : initial[key];
    insist(local === previous || lf === previous, "Local edits or unrecognized version. Kept " + key);
    const data = await get(item);
    insist(hash(data) === item.sha, "Unexpected content: " + key);
    if (!t.compiled) {
      insist(data.toString().includes("FixupSocialEmbeds"), "Unexpected plugin");
      new Script(data.toString(), { filename: key });
    }
    changes.push([i, data]);
  }
  if (!changes.length) return { expected, result: "current" };
  const saved = new Map(t.paths.map((p, i) => [p, originals[i]]));
  if (t.compiled) for (const p of outputs(t)) saved.set(p, fs.readFileSync(p));
  const backup = join(dir, "backup");
  for (const [p, data] of saved)
    write(join(backup, t.compiled ? path.relative(t.root, p) : basename(p)), data);
  for (const [p, data] of saved) insist(fs.readFileSync(p).equals(data), "Concurrent change: " + p);
  try {
    for (const [i, data] of changes) write(t.paths[i], data);
    if (t.compiled) build(t);
    for (const [i, data] of changes)
      insist(fs.readFileSync(t.paths[i]).equals(data), "Post-install mismatch");
  } catch (err) {
    for (const [p, data] of saved) if (!fs.existsSync(p) || !fs.readFileSync(p).equals(data)) write(p, data);
    throw Error("Restored previous files. " + err.message.slice(0, 250));
  }
  return { expected, result: t.compiled ? "rebuilt" : "updated" };
}
const label = "io.github.jaml0ls.fixupsocialembeds";
function schedule(enable) {
  const run = (exe, args, options = {}) =>
    execFileSync(exe, args, { windowsHide: true, stdio: "inherit", ...options });
  if (win) {
    const ps = join(process.env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const script = [
      "$ErrorActionPreference='Stop'",
      "$user=[Security.Principal.WindowsIdentity]::GetCurrent().Name",
      "$name='FixupSocialEmbeds-'+[Security.Principal.WindowsIdentity]::GetCurrent().User.Value",
      enable
        ? [
            "$action=New-ScheduledTaskAction -Execute $env:FSE_NODE -Argument ('\"'+$env:FSE_FILE+'\" check')",
            "$trigger=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(5) -RepetitionInterval (New-TimeSpan -Hours 6)",
            "$principal=New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited",
            "$options=New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)",
            "Register-ScheduledTask -TaskName $name -Action $action -Principal $principal -Trigger $trigger -Settings $options -Description 'Update registered FixupSocialEmbeds desktop plugins from JamL0LS/FixupSocialEmbeds' -Force | Out-Null",
          ].join(";")
        : "if(Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue){Unregister-ScheduledTask -TaskName $name -Confirm:$false}",
    ].join(";");
    run(ps, ["-NoProfile", "-NonInteractive", "-Command", script], {
      env: { ...process.env, FSE_NODE: process.execPath, FSE_FILE: runner },
    });
  } else if (mac) {
    const file = join(os.homedir(), "Library/LaunchAgents", label + ".plist"),
      domain = "gui/" + process.getuid();
    const xml = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    if (fs.existsSync(file)) {
      try {
        run("/bin/launchctl", ["bootout", domain, file]);
      } catch {}
      if (!enable) fs.unlinkSync(file);
    }
    if (enable) {
      write(
        file,
        '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>Label</key><string>' +
          label +
          "</string><key>ProgramArguments</key><array>" +
          [process.execPath, runner, "check"].map((v) => "<string>" + xml(v) + "</string>").join("") +
          "</array><key>RunAtLoad</key><true/><key>StartInterval</key><integer>21600</integer></dict></plist>",
      );
      run("/bin/launchctl", ["bootstrap", domain, file]);
    }
  } else if (platform === "linux") {
    const dir = join(process.env.XDG_CONFIG_HOME || join(os.homedir(), ".config"), "systemd/user");
    const service = join(dir, label + ".service"),
      timer = join(dir, label + ".timer");
    const ctl = (...args) => run("systemctl", ["--user", ...args]);
    const quote = (s) => JSON.stringify(s.replaceAll("%", "%%").replaceAll("$", "$$$$"));
    if (enable) {
      write(
        service,
        "[Unit]\nDescription=FixupSocialEmbeds update\n[Service]\nType=oneshot\nTimeoutStartSec=30min\nExecStart=" +
          quote(process.execPath) +
          " " +
          quote(runner) +
          " check\n",
      );
      write(
        timer,
        "[Unit]\nDescription=FixupSocialEmbeds update schedule\n[Timer]\nOnStartupSec=5min\nOnUnitActiveSec=6h\n[Install]\nWantedBy=timers.target\n",
      );
      ctl("daemon-reload");
      ctl("enable", "--now", label + ".timer");
    } else {
      if (fs.existsSync(timer)) ctl("disable", "--now", label + ".timer");
      for (const f of [timer, service]) if (fs.existsSync(f)) fs.unlinkSync(f);
      ctl("daemon-reload");
    }
  } else throw Error("Unsupported scheduler");
}
async function main([command, client, location]) {
  const config = join(state, "installs.json"),
    last = join(state, "last-check.json");
  const readConfig = () => (fs.existsSync(config) ? json(config) : []);
  if (command === "status") {
    console.log(
      state,
      readConfig().map((t) => ({ client: t.client, root: t.root })),
      fs.existsSync(last) ? json(last) : "No checks yet",
    );
    return;
  }
  if (!["enable", "check", "disable"].includes(command)) {
    console.log(
      "node updater.cjs enable <" +
        ids.join("|") +
        "> <installed file or checkout>\nnode updater.cjs check | status | disable <client or all>",
    );
    return;
  }
  mkdir(state);
  const lock = join(state, "running");
  if (fs.existsSync(lock) && Date.now() - fs.statSync(lock).mtimeMs > 3600000) fs.unlinkSync(lock);
  fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
  const reports = [];
  try {
    let installs = readConfig();
    if (command === "disable") {
      insist(client === "all" || ids.includes(client), "Provide a client or all");
      installs = installs.filter((t) => client !== "all" && t.client !== client);
      if (!installs.length) schedule(false);
      write(config, JSON.stringify(installs));
      console.log("Disabled", client);
      return;
    }
    let chosen;
    if (command === "enable") {
      chosen = target(client, location);
      const same = installs.find((t) => t.root === chosen.root);
      if (same) insist(same.client === client, "That path is already managed as " + same.client);
      insist(
        !installs.some((t) => t.client === client && t.root !== chosen.root),
        "Disable the old path first",
      );
      if (!same) installs.push({ client, root: chosen.root });
    }
    if (!installs.length) {
      console.log("No registered installs");
      return;
    }
    const tree = await manifest();
    for (const entry of installs) {
      if (chosen && entry.client !== chosen.client) continue;
      try {
        const t = target(entry.client, entry.root);
        const result = await apply(t, tree, entry.expected, join(state, t.client));
        entry.expected = result.expected;
        reports.push({ client: t.client, revision: tree.sha, result: result.result });
      } catch (e) {
        reports.push({ client: entry.client, error: e.message });
        process.exitCode = 1;
        if (chosen) throw e;
      }
    }
    write(config, JSON.stringify(installs));
    if (chosen) {
      if (resolve(__filename) !== runner) write(runner, fs.readFileSync(__filename));
      schedule(true);
      console.log("Registered six-hour checks for", client);
    }
    console.log(reports);
  } catch (e) {
    reports.push({ error: e.message });
    throw e;
  } finally {
    fs.unlinkSync(lock);
    write(last, JSON.stringify({ time: new Date().toISOString(), reports }, null, 2));
  }
}
module.exports = { target, apply, hash, manifest, download, compile, initial };
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });

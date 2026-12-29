// SPDX-License-Identifier: GPL-3.0-or-later
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { target, apply, hash, compile, initial } = require("./updater.cjs");
const sources = process.env.FSE_TEST_BUILDS;
const stage = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "fse-update-"));
function put(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}
async function check(client, src) {
  const dir = path.join(stage, client);
  const compiled = !src;
  let where = compiled ? dir : path.join(dir, path.basename(src));
  if (compiled && sources) {
    const checkout = path.join(sources, client === "equicord" ? "Equicord" : "Vencord");
    fs.cpSync(checkout, dir, {
      recursive: true,
      filter: (p) => !["dist", "node_modules", ".git", "userplugins"].includes(path.basename(p)),
    });
    fs.symlinkSync(path.join(checkout, "node_modules"), path.join(dir, "node_modules"), "junction");
    process.env.VENCORD_REMOTE = "Vendicated/Vencord";
    process.env.EQUICORD_REMOTE = "Equicord/Equicord";
    process.env.VENCORD_HASH = "test";
    process.env.EQUICORD_HASH = "test";
  }
  if (compiled && !sources) {
    put(
      path.join(dir, "package.json"),
      JSON.stringify({ name: client === "equicord" ? "equicord" : "vencord" }),
    );
    fs.mkdirSync(path.join(dir, "node_modules"));
  }
  const files = src ? [src] : Object.keys(initial).filter((k) => k.startsWith("fixupSocialEmbeds/"));
  for (const k of files)
    put(compiled ? path.join(dir, "src/userplugins", k) : where, fs.readFileSync(path.join(__dirname, k)));
  const t = target(client, where);
  const before = t.paths.map((p) => fs.readFileSync(p));
  const make = (bytes) => ({
    tree: files.map((key, i) => ({
      path: key,
      sha: hash(bytes[i]),
      mode: "100644",
      type: "blob",
      size: bytes[i].length,
      data: bytes[i],
    })),
  });
  const get = async (item) => item.data;
  const same = await apply(t, make(before), null, dir, get);
  assert.equal(same.result, "current");
  const updated = before.map((b) => Buffer.concat([b, Buffer.from("\n// test update\n")]));
  const tree = make(updated);
  let builds = 0;
  function build(t) {
    builds++;
    if (sources) compile(t);
  }
  await assert.rejects(
    apply(t, tree, same.expected, dir, async () => Buffer.from("wrong"), build),
    /Unexpected content/,
  );
  if (compiled) {
    const sample = path.join(where, client === "equicord" ? "dist/desktop/renderer.js" : "dist/renderer.js");
    put(sample, "old renderer");
    const original = fs.readFileSync(sample);
    await assert.rejects(
      apply(t, tree, same.expected, dir, get, () => {
        put(sample, "bad");
        throw Error("failed build");
      }),
      /Restored/,
    );
    assert.ok(original.equals(fs.readFileSync(sample)));
  }
  assert.ok(before.every((b, i) => fs.readFileSync(t.paths[i]).equals(b)));
  const next = await apply(t, tree, same.expected, dir, get, build);
  assert.equal(next.result, compiled ? "rebuilt" : "updated");
  assert.ok(updated.every((b, i) => fs.readFileSync(t.paths[i]).equals(b)));
  assert.equal((await apply(t, tree, next.expected, dir, get, build)).result, "current");
  assert.equal(builds, compiled ? 1 : 0);
  await assert.rejects(apply(t, make(before), same.expected, dir, get, build), /Local edits/);
  await apply(t, make(before), next.expected, dir, get, build);
  assert.ok(before.every((b, i) => fs.readFileSync(t.paths[i]).equals(b)));
  console.log(client, "passed");
}
(async () => {
  await check("equicord-2", "fixupSocialEmbeds.js");
  await check("sunbird", "clients/sunbird/FixupSocialEmbeds.js");
  await check("betterdiscord", "clients/betterdiscord/FixupSocialEmbeds.plugin.js");
  for (const c of ["vencord", "vesktop", "equicord"]) await check(c);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

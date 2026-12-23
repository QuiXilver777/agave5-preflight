// Checks that the browser demo engine is the repo's real engine and that the demo scripts parse.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("browser engine files are generated from src/", () => {
  execFileSync(process.execPath, [path.join(root, "scripts/build-browser.mjs"), "agave"], { cwd: root });
  const rules = fs.readFileSync(path.join(root, "docs/engine-rules.js"), "utf8");
  assert.ok(rules.endsWith(fs.readFileSync(path.join(root, "src/rules.mjs"), "utf8")));
  const eng = fs.readFileSync(path.join(root, "docs/engine-scanner.js"), "utf8");
  assert.doesNotMatch(eng, /node:/);
  assert.ok(eng.includes('from "./engine-rules.js"'));
});

test("browser demo matches the CLI on every fixture", async () => {
  const node = await import("../src/scanner.mjs");
  const demo = await import("../docs/demo.js");
  const dir = path.join(root, "test/fixtures");
  const files = fs.readdirSync(dir, { recursive: true }).map(f => path.join(dir, f)).filter(f => fs.statSync(f).isFile() && !f.includes("node_modules"));
  let total = 0;
  for (const f of files) {
    const cli = node.scanPaths([f]).findings;
    const text = fs.readFileSync(f, "utf8");
    const web = demo.scan(text, path.basename(f)).findings;
    const key = (x) => x.ruleId + "@" + x.line + ":" + x.column;
    assert.deepEqual(web.map(key).sort(), cli.map(key).sort(), f);
    total += cli.length;
  }
  assert.ok(total > 0);
  const sample = demo.scan(demo.SAMPLE.code, demo.SAMPLE.lang).findings;
  assert.ok(sample.length >= 5, "broken sample should produce several findings");
});

test("demo scripts have no syntax errors and the page wires them up", () => {
  for (const f of ["docs/demo.js", "docs/demo-core.js", "docs/engine-rules.js", "docs/engine-scanner.js"]) execFileSync(process.execPath, ["--check", path.join(root, f)]);
  const html = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");
  for (const id of ['id="try-live"', 'id="qx-load"', 'id="qx-run"', 'id="qx-code"', 'src="./demo.js"']) assert.ok(html.includes(id), id);
  for (const f of ["docs/demo-core.js"]) assert.doesNotMatch(fs.readFileSync(path.join(root, f), "utf8"), /\bfetch\s*\(|XMLHttpRequest|sendBeacon/);
});

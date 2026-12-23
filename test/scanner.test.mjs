import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { scanPaths, buildRules, scanText } from "../src/scanner.mjs";
import { REMOVED_RPC_METHODS, REMOVED_FLAGS_BREAKING } from "../src/rules.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(HERE, "fixtures");
const BIN = path.join(HERE, "..", "bin", "agave5-preflight.mjs");
const cli = (...args) => spawnSync(process.execPath, [BIN, ...args], { encoding: "utf8", cwd: HERE + "/.." });
const rel = f => f.replace(FIX + path.sep, "").split(path.sep).join("/");
const ids = (sub) => scanPaths([path.join(FIX, sub)]).findings.map(f => rel(f.file) + ":" + f.line + ":" + f.ruleId);

test("rule set covers exactly the six removed account-scan methods", () => {
  assert.deepEqual(REMOVED_RPC_METHODS.map(m => m.method), ["getProgramAccounts", "getTokenAccountsByOwner", "getTokenAccountsByDelegate", "getSupply", "getLargestAccounts", "getTokenLargestAccounts"]);
  assert.equal(REMOVED_FLAGS_BREAKING.length, 14);
});

test("TypeScript / web3.js client: method calls, parsed variants, raw JSON-RPC strings, removed endpoint", () => {
  assert.deepEqual(ids("ts"), [
    "ts/client.ts:7:rpc/getProgramAccounts",
    "ts/client.ts:8:rpc/getProgramAccounts",
    "ts/client.ts:13:rpc/getTokenAccountsByOwner",
    "ts/client.ts:17:rpc/getTokenAccountsByDelegate",
    "ts/client.ts:21:rpc/circulating-supply-endpoint",
    "ts/client.ts:22:rpc/getSupply",
    "ts/client.ts:23:rpc/getLargestAccounts",
    "ts/client.ts:24:rpc/getTokenLargestAccounts",
  ]);
});

test("comments are ignored by default and reported with --include-comments", () => {
  const a = scanPaths([path.join(FIX, "ts")]).findings;
  assert.ok(!a.some(f => f.line === 6));
  const b = scanPaths([path.join(FIX, "ts")], { ignoreComments: false }).findings;
  assert.ok(b.some(f => f.line === 6 && f.ruleId === "rpc/getProgramAccounts" && f.inComment));
});

test("Anchor program.account.<name>.all() is flagged, including multi-line chains", () => {
  assert.deepEqual(ids("anchor"), ["anchor/positions.ts:6:anchor/account-all", "anchor/positions.ts:7:anchor/account-all"]);
});

test("Anchor .all() is not flagged in non-Anchor JS", () => {
  const rules = buildRules();
  const f = scanText("const x = list.account.foo.all();", "plain.js", rules, "js");
  assert.equal(f.length, 0);
});

test("Rust client calls, raw method strings, and removed crates", () => {
  assert.deepEqual(ids("rust"), [
    "rust/Cargo.toml:6:rust/solana-program-test",
    "rust/Cargo.toml:7:rust/solana-program-test",
    "rust/client.rs:7:rpc/getProgramAccounts",
    "rust/client.rs:8:rpc/getSupply",
    "rust/client.rs:9:rpc/getLargestAccounts",
    "rust/client.rs:11:rpc/getTokenAccountsByOwner",
    "rust/client.rs:12:rpc/getTokenLargestAccounts",
    "rust/tests_helper.rs:1:rust/solana-program-test",
  ]);
});

test("Python solana-py calls", () => {
  assert.deepEqual(ids("py"), ["py/holders.py:4:rpc/getProgramAccounts", "py/holders.py:5:rpc/getTokenAccountsByOwner", "py/holders.py:6:rpc/getSupply"]);
});

test("validator startup script, systemd unit, monitor script, test-validator CI, extensionless script", () => {
  assert.deepEqual(ids("validator"), [
    "validator/monitor.sh:3:cli/solana-supply",
    "validator/monitor.sh:5:cli/solana-largest-accounts",
    "validator/monitor.sh:6:rpc/getSupply",
    "validator/noext-start:2:flag--accounts-db-foreground-threads",
    "validator/noext-start:2:flag--no-skip-initial-accounts-db-clean",
    "validator/noext-start:2:flag--accounts-db-access-storages-method",
    "validator/solana.service:4:flag--no-wait-for-vote-to-start-leader",
    "validator/solana.service:4:flag--poh-hashes-per-batch",
    "validator/solana.service:4:flag--no-delay-leader-block-for-pending-fork",
    "validator/solana.service:4:flag--accounts-db-cache-limit-mb",
    "validator/solana.service:4:flag--enable-accounts-disk-index",
    "validator/solana.service:4:flag--tpu-vote-transaction-receive-threads",
    "validator/solana.service:4:flag--account-shrink-path",
    "validator/solana.service:4:flag/--bind-address-multihoming",
    "validator/start-validator.sh:4:flag--tower",
    "validator/start-validator.sh:5:flag--no-poh-speed-test",
    "validator/start-validator.sh:6:flag--require-tower",
    "validator/start-validator.sh:7:flag--poh-pinned-cpu-core",
    "validator/start-validator.sh:9:flag/--bind-address-multihoming",
    "validator/start-validator.sh:10:flag--account-index",
    "validator/start-validator.sh:11:flag--account-index-include-key",
    "validator/start-validator.sh:12:flag--accounts-index-scan-results-limit-mb",
    "validator/test-validator-ci.sh:2:flag--alpenglow",
  ]);
});

test("deprecated account-index flags are warnings, not errors", () => {
  const f = scanPaths([path.join(FIX, "validator", "start-validator.sh")]).findings;
  const warn = f.filter(x => x.severity === "warning").map(x => x.subject);
  assert.deepEqual(warn, ["--account-index", "--account-index-include-key", "--accounts-index-scan-results-limit-mb"]);
});

test("--require-tower is not double-counted as --tower", () => {
  const f = scanPaths([path.join(FIX, "validator", "start-validator.sh")]).findings.filter(x => x.line === 6);
  assert.deepEqual(f.map(x => x.ruleId), ["flag--require-tower"]);
});

test("clean fixtures and node_modules produce no findings", () => {
  assert.deepEqual(ids("clean"), []);
  const all = scanPaths([FIX]).findings;
  assert.ok(!all.some(f => f.file.includes("node_modules")));
});

test("--validator-script scans an arbitrary file as a startup script", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "a5p-"));
  const p = path.join(tmp, "validator-start");
  fs.writeFileSync(p, "agave-validator --tower --ledger /l\n");
  const r = cli("test/fixtures/clean", "--validator-script", p, "--format", "json");
  assert.equal(r.status, 1);
  const j = JSON.parse(r.stdout);
  assert.equal(j.findings.length, 1);
  assert.equal(j.findings[0].ruleId, "flag--tower");
});

test("CLI exit codes: 1 on breaking findings, 0 when clean, 0 with --fail-on none, 2 on bad usage", () => {
  assert.equal(cli("test/fixtures").status, 1);
  assert.equal(cli("test/fixtures/clean").status, 0);
  assert.equal(cli("test/fixtures", "--fail-on", "none").status, 0);
  assert.equal(cli("test/fixtures/validator/start-validator.sh", "--fail-on", "warning").status, 1);
  assert.equal(cli("--bogus").status, 2);
  assert.equal(cli("does/not/exist").status, 2);
});

test("warnings alone do not fail unless --fail-on warning", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "a5p-"));
  fs.writeFileSync(path.join(tmp, "v.sh"), "#!/bin/sh\nagave-validator --account-index program-id\n");
  assert.equal(cli(tmp).status, 0);
  assert.equal(cli(tmp, "--fail-on", "warning").status, 1);
});

test("JSON report has line/column, severity, summary and sources", () => {
  const r = cli("test/fixtures/ts", "--json");
  const j = JSON.parse(r.stdout);
  assert.equal(j.tool, "agave5-preflight");
  assert.equal(j.summary.error, 8);
  assert.equal(j.findings[0].line, 7);
  assert.equal(j.findings[0].column, 28);
  assert.match(j.sources.changelog, /anza-xyz\/agave/);
});

test("SARIF report is valid 2.1.0 shape with locations", () => {
  const r = cli("test/fixtures", "--sarif");
  const s = JSON.parse(r.stdout);
  assert.equal(s.version, "2.1.0");
  assert.equal(s.runs[0].tool.driver.name, "agave5-preflight");
  assert.ok(s.runs[0].results.length > 30);
  const first = s.runs[0].results[0];
  assert.ok(first.locations[0].physicalLocation.region.startLine >= 1);
  assert.ok(["error", "warning", "note"].includes(first.level));
});

test("--include-planned adds notes for planned RPC 2.0 moves without failing CI", () => {
  const r = cli("test/fixtures/clean", "--include-planned", "--json");
  const j = JSON.parse(r.stdout);
  assert.ok(j.summary.note >= 2);
  assert.equal(r.status, 0);
});

test("--output writes the report to a file; --list-rules prints sources", () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "a5p-")), "r.sarif");
  const r = cli("test/fixtures/ts", "--sarif", "--output", tmp);
  assert.equal(r.status, 1);
  assert.equal(r.stdout, "");
  assert.equal(JSON.parse(fs.readFileSync(tmp, "utf8")).version, "2.1.0");
  const l = cli("--list-rules");
  assert.equal(l.status, 0);
  assert.match(l.stdout, /flag--tower/);
});

test("live probe reports -32601 from a node that removed a method", async () => {
  const http = await import("node:http");
  const srv = http.createServer((req, res) => {
    let b = ""; req.on("data", d => b += d); req.on("end", () => {
      if (req.url === "/v0/circulating-supply") { res.statusCode = 404; return res.end("not found"); }
      const j = JSON.parse(b);
      res.setHeader("content-type", "application/json");
      if (j.method === "getVersion") return res.end(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { "solana-core": "5.0.0" } }));
      res.end(JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32601, message: "Method not found" } }));
    });
  });
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port;
  const r = await new Promise((resolve) => {
    const ch = spawn(process.execPath, [BIN, "probe", "http://127.0.0.1:" + port]);
    let out = ""; ch.stdout.on("data", d => out += d);
    ch.on("close", status => resolve({ status, stdout: out }));
  });
  srv.close();
  assert.equal(r.status, 1);
  const j = JSON.parse(r.stdout);
  assert.equal(j.checks.filter(c => c.removedHere).length, 4);
});

#!/usr/bin/env node
// agave5-preflight: find code and validator scripts that break on Solana's Agave v5.0.
import fs from "node:fs";
import { scanPaths, summarize, toSarif, VERSION } from "../src/scanner.mjs";
import { SCHEDULE, SOURCES, REMOVED_RPC_METHODS, REMOVED_FLAGS_BREAKING, TEST_VALIDATOR_REMOVED_FLAGS, DEPRECATED_FLAGS } from "../src/rules.mjs";

const HELP = `agave5-preflight ${VERSION}

Scan a Solana codebase and validator startup scripts for changes that break on Agave v5.0.

Usage:
  agave5-preflight [paths...] [options]
  npx github:QuiXilver777/agave5-preflight . 

Options:
  --format <text|json|sarif>   Output format (default: text)
  --json                      Same as --format json
  --sarif                     Same as --format sarif
  --output <file>             Write the report to a file instead of stdout
  --validator-script <file>   Also scan this file as a validator startup script (repeatable)
  --fail-on <error|warning|note|none>  Exit 1 when findings at or above this level exist (default: error)
  --include-planned           Also list (as notes) the read methods Solana Foundation says are planned to move to RPC 2.0
  --include-comments          Also report matches on comment lines
  --list-rules                Print every rule with its official source
  --no-color                  Disable ANSI colors
  -h, --help                  Show help
  -v, --version               Show version

Exit codes: 0 = clean (per --fail-on), 1 = breaking findings, 2 = usage error.
`;

function parseArgs(argv) {
  const o = { paths: [], format: "text", output: null, validatorScripts: [], failOn: "error", includePlanned: false, ignoreComments: true, color: process.stdout.isTTY && !process.env.NO_COLOR };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { if (i + 1 >= argv.length) throw new Error(a + " needs a value"); return argv[++i]; };
    if (a === "-h" || a === "--help") o.help = true;
    else if (a === "-v" || a === "--version") o.version = true;
    else if (a === "--json") o.format = "json";
    else if (a === "--sarif") o.format = "sarif";
    else if (a === "--format") o.format = next();
    else if (a.startsWith("--format=")) o.format = a.slice(9);
    else if (a === "--output" || a === "-o") o.output = next();
    else if (a === "--validator-script") o.validatorScripts.push(next());
    else if (a === "--fail-on") o.failOn = next();
    else if (a === "--include-planned") o.includePlanned = true;
    else if (a === "--include-comments") o.ignoreComments = false;
    else if (a === "--list-rules") o.listRules = true;
    else if (a === "--no-color") o.color = false;
    else if (a.startsWith("-") && a !== "-") throw new Error("unknown option " + a);
    else o.paths.push(a);
  }
  if (!["text", "json", "sarif"].includes(o.format)) throw new Error("bad --format " + o.format);
  if (!["error", "warning", "note", "none"].includes(o.failOn)) throw new Error("bad --fail-on " + o.failOn);
  return o;
}

async function probe(url) {
  const out = { url, version: null, checks: [] };
  const call = async (method, params = []) => {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(15000) });
    return res.json();
  };
  try { const v = await call("getVersion"); out.version = v.result ?? v.error ?? null; } catch (e) { out.version = "unreachable: " + e.message; }
  const probes = [
    ["getProgramAccounts", ["Config1111111111111111111111111111111111111", { encoding: "base64", dataSlice: { offset: 0, length: 0 } }]],
    ["getSupply", [{ commitment: "confirmed", excludeNonCirculatingAccountsList: true }]],
    ["getLargestAccounts", [{ commitment: "confirmed" }]],
  ];
  for (const [m, p] of probes) {
    try {
      const r = await call(m, p);
      const code = r.error?.code;
      out.checks.push({ method: m, status: r.error ? "error" : "ok", code: code ?? null, message: r.error?.message ?? null, removedHere: code === -32601 });
    } catch (e) { out.checks.push({ method: m, status: "unreachable", message: e.message }); }
  }
  try {
    const res = await fetch(url.replace(/\/+$/, "") + "/v0/circulating-supply", { signal: AbortSignal.timeout(15000) });
    out.checks.push({ method: "GET /v0/circulating-supply", status: res.ok ? "ok" : "http " + res.status, removedHere: res.status === 404 });
  } catch (e) { out.checks.push({ method: "GET /v0/circulating-supply", status: "unreachable", message: e.message }); }
  return out;
}

const COLORS = { error: "\x1b[31m", warning: "\x1b[33m", note: "\x1b[36m", dim: "\x1b[2m", reset: "\x1b[0m", bold: "\x1b[1m" };

async function main() {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { process.stderr.write("error: " + e.message + "\n\n" + HELP); return 2; }
  if (o.help) { process.stdout.write(HELP); return 0; }
  if (o.version) { process.stdout.write(VERSION + "\n"); return 0; }
  const { scanPaths: _ } = { scanPaths };
  if (o.listRules) {
    const { buildRules } = await import("../src/scanner.mjs");
    for (const r of buildRules({ includePlanned: true })) process.stdout.write([r.severity.padEnd(7), r.id.padEnd(40), r.message, "[" + r.source + "]"].join("  ") + "\n");
    return 0;
  }

  if (o.paths[0] === "probe") {
    if (!o.paths[1]) { process.stderr.write("usage: agave5-preflight probe <rpc-url>\n"); return 2; }
    const res = await probe(o.paths[1]);
    process.stdout.write(JSON.stringify(res, null, 2) + "\n");
    return res.checks.some(c => c.removedHere) ? 1 : 0;
  }

  const paths = o.paths.length ? o.paths : ["."];
  for (const p of [...paths, ...o.validatorScripts]) if (!fs.existsSync(p)) { process.stderr.write("error: path not found: " + p + "\n"); return 2; }
  const res = scanPaths(paths, { includePlanned: o.includePlanned, ignoreComments: o.ignoreComments, validatorScripts: o.validatorScripts });
  const sum = summarize(res.findings);
  let text;
  if (o.format === "json") {
    text = JSON.stringify({ tool: "agave5-preflight", version: VERSION, scannedFiles: res.files.length, summary: sum, sources: SOURCES, schedule: Object.fromEntries(SCHEDULE), findings: res.findings }, null, 2) + "\n";
  } else if (o.format === "sarif") {
    text = JSON.stringify(toSarif(res.findings, res.rules), null, 2) + "\n";
  } else {
    const c = (k, s) => (o.color ? COLORS[k] + s + COLORS.reset : s);
    const lines = [];
    for (const f of res.findings) {
      lines.push(`${f.file}:${f.line}:${f.column}: ${c(f.severity, f.severity)} ${f.ruleId}  ${f.message}`);
      lines.push(c("dim", "    > " + f.snippet));
      lines.push(c("dim", "    fix: " + f.fix));
    }
    lines.push("");
    lines.push(`agave5-preflight ${VERSION}: scanned ${res.files.length} file(s); ${sum.error} error(s), ${sum.warning} warning(s), ${sum.note} note(s).`);
    if (sum.error) {
      lines.push("");
      lines.push("Agave v5.0 rollout (tentative, " + SOURCES.schedule + "):");
      for (const [m, d] of SCHEDULE) lines.push("  " + d + "  " + m);
      lines.push("");
      lines.push("Removed RPC methods fail with -32601 Method not found on an upgraded Agave node.");
      lines.push("A drop-in JSON-RPC split router that forwards just the removed methods to an endpoint that still serves them");
      lines.push("is part of the Agave5Rescue Emergency Kit: https://agave5-checkout.revenue-agent-jw.workers.dev");
    }
    text = lines.join("\n") + "\n";
  }
  if (o.output) fs.writeFileSync(o.output, text); else process.stdout.write(text);

  const order = { error: 3, warning: 2, note: 1 };
  if (o.failOn === "none") return 0;
  const threshold = order[o.failOn];
  return res.findings.some(f => order[f.severity] >= threshold) ? 1 : 0;
}

main().then(code => { process.exitCode = code; }, e => { process.stderr.write("error: " + (e?.stack || e) + "\n"); process.exitCode = 2; });

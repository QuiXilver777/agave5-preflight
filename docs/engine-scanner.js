// Browser build generated from src/scanner.mjs by scripts/build-browser.mjs. Do not edit by hand.
// Minimal path shim so the engine's filename-based language detection runs in the browser.
const path = {
  extname(p) { const b = String(p).split(/[\\/]/).pop(); const i = b.lastIndexOf("."); return i > 0 ? b.slice(i) : ""; },
  basename(p) { return String(p).split(/[\\/]/).pop(); },
};
// agave5-preflight scanner core. Zero dependencies; runs on Node 18+.


import {
  REMOVED_RPC_METHODS, PLANNED_RPC2_METHODS, REMOVED_FLAGS_BREAKING, TEST_VALIDATOR_REMOVED_FLAGS,
  DEPRECATED_FLAGS, SOURCES,
} from "./engine-rules.js";

export const VERSION = "1.0.0";

const SKIP_DIRS = new Set([".git", "node_modules", "target", "dist", "build", "out", ".next", ".anchor", "coverage", "vendor", ".venv", "venv", "__pycache__", ".turbo", ".cache"]);

const EXT_LANG = {
  ".ts": "js", ".tsx": "js", ".js": "js", ".jsx": "js", ".mjs": "js", ".cjs": "js", ".mts": "js", ".cts": "js",
  ".rs": "rust", ".py": "py",
  ".sh": "shell", ".bash": "shell", ".zsh": "shell", ".service": "shell", ".env": "shell", ".toml": "config",
  ".yaml": "config", ".yml": "config", ".json": "config", ".conf": "shell", ".cfg": "shell",
  ".go": "other", ".java": "other", ".kt": "other", ".cs": "other", ".rb": "other", ".php": "other", ".dart": "other", ".swift": "other",
};
const SHELL_NAMES = /^(dockerfile.*|.*\.dockerfile|start.*|run.*|validator.*|.*entrypoint.*)$/i;

const SNAKE = {
  getProgramAccounts: "get_program_accounts", getTokenAccountsByOwner: "get_token_accounts_by_owner",
  getTokenAccountsByDelegate: "get_token_accounts_by_delegate", getSupply: "get_supply",
  getLargestAccounts: "get_largest_accounts", getTokenLargestAccounts: "get_token_largest_accounts",
};

export function buildRules(opts = {}) {
  const rules = [];
  for (const m of REMOVED_RPC_METHODS) {
    const names = new Set([m.method]);
    if (m.method === "getProgramAccounts") names.add("getParsedProgramAccounts");
    if (m.method === "getTokenAccountsByOwner") names.add("getParsedTokenAccountsByOwner");
    if (m.method === "getTokenAccountsByDelegate") names.add("getParsedTokenAccountsByDelegate");
    const jsAlt = [...names].join("|");
    const rustAlt = m.rust.join("|");
    const pyAlt = [...new Set([...m.py, SNAKE[m.method]])].join("|");
    const anyAlt = [...new Set([jsAlt, rustAlt, pyAlt, SNAKE[m.method]])].join("|");
    rules.push({
      id: "rpc/" + m.method, severity: "error", kind: "rpc-method", subject: m.method,
      message: m.method + " was removed from Agave v5.0 RPC; calls to an upgraded Agave node (including solana-test-validator) fail with -32601 Method not found.",
      fix: m.fix, source: SOURCES.changelog,
      patterns: {
        js: new RegExp("(?<![\\w$])(?:" + jsAlt + "|" + SNAKE[m.method] + ")(?![\\w$])", "g"),
        rust: new RegExp("(?<![\\w])(?:" + rustAlt + "|\"" + m.method + "\")(?![\\w])", "g"),
        py: new RegExp("(?<![\\w])(?:" + pyAlt + "|" + m.method + ")(?![\\w])", "g"),
        shell: new RegExp("(?:\"|')" + m.method + "(?:\"|')", "g"),
        config: new RegExp("(?<![\\w])" + m.method + "(?![\\w])", "g"),
        other: new RegExp("(?<![\\w])(?:" + anyAlt + ")(?![\\w])", "g"),
      },
    });
  }
  rules.push({
    id: "anchor/account-all", severity: "error", kind: "rpc-method", subject: "getProgramAccounts",
    message: "Anchor program.account.<name>.all() fetches accounts with getProgramAccounts, which was removed from Agave v5.0 RPC.",
    fix: "Point the Anchor provider's Connection at an endpoint that serves getProgramAccounts (and use confirmed commitment), or fetch accounts by address / from an indexer.",
    source: SOURCES.rpcRemoval,
    patterns: { js: /\.account\s*\.\s*[A-Za-z_$][\w$]*\s*\.\s*all\s*\(/g },
    anchorOnly: true,
  });
  rules.push({
    id: "rpc/circulating-supply-endpoint", severity: "error", kind: "http-endpoint", subject: "/v0/circulating-supply",
    message: "The /v0/circulating-supply HTTP endpoint was removed in Agave v5.0.",
    fix: "Call getSupply on an endpoint that serves it (e.g. Cloudbreak) and read the circulating field.",
    source: SOURCES.changelog, all: /\/v0\/circulating-supply\b/g,
  });
  rules.push({
    id: "cli/solana-supply", severity: "error", kind: "cli-subcommand", subject: "solana supply",
    message: "The `solana supply` subcommand was removed in the Agave v5.0 CLI.",
    fix: "Use `solana total-supply` (total only), or query getSupply on an endpoint that serves it.",
    source: SOURCES.changelog, shellOnly: true, all: /(?<![\w\/.-])solana\s+supply(?![\w-])/g,
  });
  rules.push({
    id: "cli/solana-largest-accounts", severity: "error", kind: "cli-subcommand", subject: "solana largest-accounts",
    message: "The `solana largest-accounts` subcommand was removed in the Agave v5.0 CLI.",
    fix: "Query getLargestAccounts on an endpoint that serves it.",
    source: SOURCES.changelog, shellOnly: true, all: /(?<![\w\/.-])solana\s+largest-accounts(?![\w-])/g,
  });
  rules.push({
    id: "rust/solana-program-test", severity: "error", kind: "crate", subject: "solana-program-test",
    message: "The solana-program-test crate (and solana-banks-client / -interface / -server) was removed in Agave v5.0.",
    fix: "Migrate tests to Mollusk (https://github.com/anza-xyz/mollusk).",
    source: SOURCES.changelog,
    patterns: { rust: /(?<![\w])solana_(?:program_test|banks_client|banks_interface|banks_server)(?![\w])/g },
    all: /(?<![\w\/.-])solana-(?:program-test|banks-client|banks-interface|banks-server)(?![\w-])/g,
    manifestOnly: true,
  });

  for (const f of REMOVED_FLAGS_BREAKING) {
    rules.push({
      id: "flag" + f, severity: "error", kind: "validator-flag", subject: f,
      message: f + " was removed from the Agave v5.0 validator CLI; a validator started with it fails to parse its arguments.",
      fix: "Remove " + f + " from validator startup scripts / systemd units before upgrading to v5.0.",
      source: SOURCES.changelog, flag: f,
    });
  }
  for (const f of TEST_VALIDATOR_REMOVED_FLAGS) {
    rules.push({
      id: "flag" + f, severity: "error", kind: "validator-flag", subject: f,
      message: "solana-test-validator no longer accepts the deprecated " + f + " flag in Agave v5.0.",
      fix: "Remove " + f + " from solana-test-validator invocations.",
      source: SOURCES.changelog, flag: f,
    });
  }
  for (const f of DEPRECATED_FLAGS) {
    rules.push({
      id: "flag" + f, severity: "warning", kind: "validator-flag", subject: f,
      message: f + " is deprecated in Agave v5.0 (the RPC methods that used secondary account indexes were removed). It is still accepted but useless.",
      fix: "Remove " + f + " from validator startup arguments.",
      source: SOURCES.changelog, flag: f,
    });
  }
  rules.push({
    id: "flag/--bind-address-multihoming", severity: "error", kind: "validator-flag", subject: "--bind-address",
    message: "Multihoming support was removed in Agave v5.0: --bind-address accepts a single IP address.",
    fix: "Pass --bind-address only once, with a single IP.",
    source: SOURCES.changelog, bindAddress: true,
  });

  if (opts.includePlanned) {
    const groups = [
      ["Cloudbreak", PLANNED_RPC2_METHODS.cloudbreak], ["Superbank", PLANNED_RPC2_METHODS.superbank], ["Cloudbreak or Superbank", PLANNED_RPC2_METHODS.both],
    ];
    for (const [svc, methods] of groups) for (const meth of methods) {
      const snake = meth.replace(/[A-Z]/g, c => "_" + c.toLowerCase());
      rules.push({
        id: "planned/" + meth, severity: "note", kind: "planned-rpc2-move", subject: meth,
        message: meth + " is among the 31 read methods Solana Foundation says Agave v5.0 is planned to stop serving (moving to RPC 2.0 / " + svc + "). Only the six account-scan methods had been removed so far.",
        fix: "If you run your own Agave RPC node, plan to route " + meth + " to " + svc + ". Request confirmed instead of processed commitment.",
        source: SOURCES.rpcRemoval,
        all: new RegExp("(?<![\\w$])(?:" + meth + "|" + snake + ")(?![\\w$])", "g"),
      });
    }
  }
  return rules;
}

function langOf(file) {
  const ext = path.extname(file).toLowerCase();
  if (EXT_LANG[ext]) return EXT_LANG[ext];
  const base = path.basename(file);
  if (SHELL_NAMES.test(base)) return "shell";
  return null;
}
function isManifest(file) {
  const b = path.basename(file);
  return b === "Cargo.toml" || b === "Cargo.lock";
}

export function listFiles(target, out = []) {
  let st;
  try { st = fs.statSync(target); } catch { return out; }
  if (st.isFile()) { out.push(target); return out; }
  if (!st.isDirectory()) return out;
  for (const e of fs.readdirSync(target, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(target, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) listFiles(p, out); }
    else if (e.isFile()) out.push(p);
  }
  return out;
}

function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return starts;
}
function posOf(starts, idx) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; }
  return { line: lo + 1, column: idx - starts[lo] + 1 };
}
function isCommentLine(line, lang) {
  const t = line.trim();
  if (lang === "shell" || lang === "config" || lang === "py") return t.startsWith("#");
  return t.startsWith("//") || t.startsWith("*") || t.startsWith("/*");
}

export function scanText(text, file, rules, langHint) {
  const lang = langHint || langOf(file) || "other";
  const findings = [];
  const starts = lineIndex(text);
  const lines = text.split("\n");
  const anchorFile = /@coral-xyz\/anchor|@project-serum\/anchor|anchor_client|declare_program!/.test(text);
  const push = (rule, idx, len) => {
    const { line, column } = posOf(starts, idx);
    const src = lines[line - 1] ?? "";
    findings.push({
      ruleId: rule.id, severity: rule.severity, kind: rule.kind, subject: rule.subject,
      file, line, column, endColumn: column + len,
      snippet: src.trim().slice(0, 240),
      inComment: isCommentLine(src, lang),
      message: rule.message, fix: rule.fix, source: rule.source,
    });
  };
  for (const rule of rules) {
    if (rule.anchorOnly && !(lang === "js" && anchorFile)) continue;
    if (rule.shellOnly && !(lang === "shell" || lang === "config")) continue;
    let re = null;
    if (rule.flag) {
      re = new RegExp("(?<![\\w-])" + rule.flag.replace(/-/g, "\\-") + "(?![\\w-])", "g");
      if (!/validator|solana|agave|ledger-tool/i.test(text)) continue;
    } else if (rule.bindAddress) {
      if (!/validator|solana|agave/i.test(text)) continue;
      const bre = /(?<![\w-])--bind-address(?:\s+|=)([^\s\\]+)/g;
      const hits = [...text.matchAll(bre)];
      const multi = hits.length > 1;
      for (let i = 0; i < hits.length; i++) {
        const h = hits[i];
        if ((multi && i > 0) || h[1].includes(",")) push(rule, h.index, h[0].length);
      }
      continue;
    } else if (rule.patterns) {
      re = rule.patterns[lang] || null;
      if (!re && rule.manifestOnly && isManifest(file)) re = rule.all;
      if (!re && !rule.manifestOnly && rule.all) re = rule.all;
    } else if (rule.all) {
      re = rule.all;
    }
    if (!re) continue;
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) push(rule, m.index, m[0].length);
  }
  return findings;
}

export function scanPaths(targets, opts = {}) {
  const rules = buildRules(opts);
  let findings = [];
  const files = [];
  const seen = new Set();
  const explicitScripts = new Set((opts.validatorScripts || []).map(s => path.resolve(s)));
  for (const t of targets) for (const f of listFiles(t)) {
    const abs = path.resolve(f);
    if (seen.has(abs) || explicitScripts.has(abs)) continue;
    seen.add(abs);
    let st; try { st = fs.statSync(f); } catch { continue; }
    if (st.size > (opts.maxFileBytes || 2_000_000)) continue;
    const explicit = targets.some(x => path.resolve(x) === abs);
    let lang = langOf(f);
    if (!lang && isManifest(f)) lang = "config";
    if (!lang && explicit) lang = "shell";
    if (!lang && !path.extname(f)) { try { const fd = fs.openSync(f, "r"); const b = Buffer.alloc(2); fs.readSync(fd, b, 0, 2, 0); fs.closeSync(fd); if (b.toString() === "#!") lang = "shell"; } catch {} }
    if (!lang) continue;
    let text; try { text = fs.readFileSync(f, "utf8"); } catch { continue; }
    if (text.includes("\u0000")) continue;
    files.push(f);
    findings.push(...scanText(text, f, rules, lang));
  }
  for (const s of opts.validatorScripts || []) {
    let text; try { text = fs.readFileSync(s, "utf8"); } catch { throw new Error("cannot read validator script: " + s); }
    files.push(s);
    findings.push(...scanText(text, s, rules, "shell"));
  }
  const ign = opts.ignoreComments !== false;
  const kept = findings.filter(f => !(ign && f.inComment));
  kept.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column || a.ruleId.localeCompare(b.ruleId));
  return { files, findings: kept, rules };
}

export function summarize(findings) {
  const s = { error: 0, warning: 0, note: 0 };
  for (const f of findings) s[f.severity] = (s[f.severity] || 0) + 1;
  return s;
}

export function toSarif(findings, rules) {
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [{
      tool: { driver: {
        name: "agave5-preflight", version: VERSION, informationUri: "https://github.com/QuiXilver777/agave5-preflight",
        rules: rules.map(r => ({ id: r.id, shortDescription: { text: r.subject }, fullDescription: { text: r.message }, help: { text: r.fix }, helpUri: r.source, defaultConfiguration: { level: r.severity } })),
      } },
      results: findings.map(f => ({
        ruleId: f.ruleId, level: f.severity, message: { text: f.message + " Fix: " + f.fix },
        locations: [{ physicalLocation: { artifactLocation: { uri: f.file.split(path.sep).join("/") }, region: { startLine: f.line, startColumn: f.column, endColumn: f.endColumn } } }],
      })),
    }],
  };
}

// agave5-preflight: live browser demo. Uses the repo's real rules (docs/engine-scanner.js, built from src/scanner.mjs).
import { buildRules, scanText } from "./engine-scanner.js";
import { mountDemo, esc } from "./demo-core.js";

export const SAMPLE = {
  lang: "client.ts",
  code: `import { Connection, PublicKey } from "@solana/web3.js";

const conn = new Connection(process.env.RPC_URL!);

export async function loadPools(programId: PublicKey) {
  // getProgramAccounts in a comment is ignored by default, same as the CLI
  const pools = await conn.getProgramAccounts(programId, { commitment: "confirmed" });
  const parsed = await conn.getParsedProgramAccounts(programId);
  return { pools, parsed };
}

export async function walletTokens(owner: PublicKey) {
  return conn.getParsedTokenAccountsByOwner(owner, { programId: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA") });
}

export async function raw(url: string) {
  return fetch(url, { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTokenAccountsByDelegate", params: [] }) });
}

export async function supply(url: string) {
  const a = await fetch(url + "/v0/circulating-supply");
  const b = await conn.getSupply();
  const c = await conn.getLargestAccounts();
  const d = await conn.getTokenLargestAccounts(new PublicKey("So11111111111111111111111111111111111111112"));
  return [a, b, c, d];
}

export async function fine(owner: PublicKey) {
  return conn.getAccountInfo(owner); // still served by Agave v5.0
}
`,
};

export function scan(text, filename) {
  const rules = buildRules({});
  const file = filename || "client.ts";
  const langHint = /^\s*#!/.test(text) && !/\.[a-z0-9]+$/i.test(file) ? "shell" : undefined;
  const findings = scanText(text, file, rules, langHint).filter((f) => !f.inComment);
  findings.sort((a, b) => a.line - b.line || a.column - b.column || a.ruleId.localeCompare(b.ruleId));
  return { findings };
}

const IMPACT = {
  "rpc-method": "returns -32601 Method not found once the RPC node runs Agave v5.0",
  "http-endpoint": "the HTTP endpoint no longer exists on Agave v5.0",
  "cli-subcommand": "the CLI subcommand was removed in Agave v5.0",
  "crate": "the crate was removed in Agave v5.0",
  "validator-flag": "the validator fails to parse its arguments on v5.0 (or the flag is deprecated)",
};

export function impact(findings) {
  if (!findings.length) return "<b>Estimated impact:</b> no Agave v5.0 removals found in this snippet. The CLI scans a whole repo, including Rust, Python, Anchor and validator scripts.";
  const errs = findings.filter((f) => f.severity === "error").length;
  const subjects = [...new Set(findings.map((f) => f.subject))];
  const kinds = [...new Set(findings.map((f) => f.kind))];
  return "<b>Estimated impact on Agave v5.0</b> (testnet from December 28, 2026; mainnet general adoption recommended January 25, 2027): <b>" + errs + "</b> breaking call(s) or flag(s) across <b>" + subjects.length + "</b> removed item(s): " +
    subjects.map((s) => "<code>" + esc(s) + "</code>").join(", ") + ".<ul>" + kinds.map((k) => "<li>" + esc(k) + ": " + esc(IMPACT[k] || "affected by Agave v5.0") + "</li>").join("") + "</ul>";
}

export function init() {
  mountDemo({
    toolName: "agave5-preflight", sample: SAMPLE, scan, impact,
    ctaText: (f) => f.length ? "This browser demo scans one snippet. The free MIT CLI and GitHub Action scan your whole repo and validator scripts; the Agave5Rescue Emergency Kit routes the removed RPC methods and migrates validator flags." : "Scan a whole repo with the free MIT CLI or GitHub Action.",
    ctaLinks: '<a class="btn alt" href="https://github.com/QuiXilver777/agave5-preflight">Free MIT CLI + GitHub Action</a> <a class="btn" href="https://agave5-checkout.revenue-agent-jw.workers.dev">Agave5Rescue Emergency Kit: 149 USDC on Base</a>',
  });
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
}

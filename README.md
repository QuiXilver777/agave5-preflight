# agave5-preflight

Find the code and validator startup flags that break on **Solana Agave v5.0**, before you upgrade.

Zero-dependency Node.js CLI (Node 18+) and GitHub Action. Scans TypeScript / JavaScript (web3.js, Anchor), Rust (`solana-client`), Python (`solana-py`), raw JSON-RPC strings, and validator shell scripts / systemd units. Prints line-numbered findings with severity and a fix hint, writes JSON or SARIF, and exits non-zero in CI when breaking usage exists.

- Landing page: https://quixilver777.github.io/agave5-preflight/
- Drop-in fix (paid): the **Agave5Rescue Emergency Kit**, a JSON-RPC split router, a local `solana-test-validator` rescue shim and a validator flag migration script: https://agave5-checkout.revenue-agent-jw.workers.dev

## Quick start

```bash
# scan the current repo
npx github:QuiXilver777/agave5-preflight .

# or clone
git clone https://github.com/QuiXilver777/agave5-preflight && cd agave5-preflight
node bin/agave5-preflight.mjs /path/to/your/project

# validator startup script / systemd unit
node bin/agave5-preflight.mjs --validator-script /home/sol/start-validator.sh --validator-script /etc/systemd/system/solana.service

# machine-readable reports
node bin/agave5-preflight.mjs . --json
node bin/agave5-preflight.mjs . --sarif --output agave5.sarif

# check whether an RPC endpoint still serves the removed methods
node bin/agave5-preflight.mjs probe https://your-rpc-endpoint
```

Example output:

```
src/pools.ts:42:28: error rpc/getProgramAccounts  getProgramAccounts was removed from Agave v5.0 RPC; calls to an upgraded Agave node (including solana-test-validator) fail with -32601 Method not found.
start-validator.sh:4:3: error flag--tower  --tower was removed from the Agave v5.0 validator CLI; a validator started with it fails to parse its arguments.
start-validator.sh:10:3: warning flag--account-index  --account-index is deprecated in Agave v5.0 ...
```

## GitHub Action

```yaml
# .github/workflows/agave5-preflight.yml
name: Agave v5.0 preflight
on: [push, pull_request]
jobs:
  preflight:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: QuiXilver777/agave5-preflight@v1.0.0
        with:
          path: .
          validator-script: ops/start-validator.sh   # optional
```

Inputs: `path` (default `.`), `validator-script`, `fail-on` (`error` default, `warning`, `note`, `none`), `sarif-file` (default `agave5-preflight.sarif`), `include-planned`. Outputs: `errors`, `warnings`, `sarif-file`. Findings show up as annotations on the pull request and in the job summary.

## What changed in Agave v5.0 (verified against official sources)

Every rule links to its source. Primary sources:

- Agave changelog at `v5.0.0-beta.0`: https://github.com/anza-xyz/agave/blob/v5.0.0-beta.0/CHANGELOG.md
- Agave v5.0 release schedule (tentative, "all dates are subject to change"): https://github.com/anza-xyz/agave/wiki/v5.0-Release-Schedule
- Solana Foundation, *RPC 2.0 and Agave RPC Removal*: https://solana.com/upgrades/rpc-v2-0-and-agave-rpc-removal

### Rollout schedule (tentative)

| Milestone | Target date |
| --- | --- |
| Testnet: recommend Agave nodes adopt v5.0 | 2026-12-28 |
| Testnet: begin v5.0 feature activations | 2027-01-04 |
| Devnet: upgrade to v5.0 | 2027-01-04 |
| Mainnet: volunteers move 20% of stake to v5.0 | 2027-01-18 |
| Mainnet: recommend v5.0 for general adoption | 2027-01-25 |
| Mainnet: begin v5.0 feature activations | 2027-02-01 |

RPC removals apply when a node upgrades its software, not at an epoch boundary.

### Removed RPC methods (errors)

`getProgramAccounts`, `getLargestAccounts`, `getSupply`, `getTokenLargestAccounts`, `getTokenAccountsByOwner`, `getTokenAccountsByDelegate`. A removed method is not registered, so the call returns `-32601 Method not found`. `solana-test-validator` is built from Agave, so local tests are affected too.

Also detected:

- web3.js parsed variants (`getParsedProgramAccounts`, `getParsedTokenAccountsByOwner`)
- Rust client methods (`get_program_accounts`, `get_program_ui_accounts_with_config`, `supply`, `supply_with_commitment`, `get_largest_accounts_with_config`, `get_token_accounts_by_owner*`, `get_token_accounts_by_delegate*`, `get_token_largest_accounts*`)
- Anchor `program.account.<name>.all()` (uses `getProgramAccounts`)
- HTTP endpoint `/v0/circulating-supply` (removed)
- `solana supply` and `solana largest-accounts` CLI subcommands (removed; `solana total-supply` stays)
- Rust `solana-program-test` / `solana-banks-*` crates (removed; use Mollusk)

Solana Foundation also describes a plan to stop serving 31 of 54 read methods from Agave and move them to the RPC 2.0 stack (Cloudbreak, Superbank); as of this writing only the six account-scan methods had landed. Run with `--include-planned` to list those methods as notes.

### Validator flags

Removed (errors): `--tower`, `--no-poh-speed-test`, `--no-wait-for-vote-to-start-leader`, `--poh-pinned-cpu-core`, `--poh-hashes-per-batch`, `--no-delay-leader-block-for-pending-fork`, `--account-shrink-path`, `--accounts-db-access-storages-method`, `--accounts-db-cache-limit-mb`, `--accounts-db-foreground-threads`, `--enable-accounts-disk-index`, `--no-skip-initial-accounts-db-clean`, `--require-tower` (also removed from `agave-validator set-identity`), `--tpu-vote-transaction-receive-threads`, and `--alpenglow` (`solana-test-validator`).

Multihoming was removed: `--bind-address` accepts a single IP address (error when repeated or given a comma-separated list).

Deprecated but still accepted (warnings): `--account-index`, `--account-index-include-key`, `--account-index-exclude-key`, `--accounts-index-scan-results-limit-mb`.

## CLI options

```
--format <text|json|sarif>   Output format (default: text)
--json / --sarif            Shortcuts for --format
--output <file>             Write report to a file
--validator-script <file>   Scan a file as a validator startup script (repeatable)
--fail-on <error|warning|note|none>  Exit 1 threshold (default: error)
--include-planned           Also list planned RPC 2.0 moves as notes
--include-comments          Also report matches on comment lines
--list-rules                Print every rule and its source
```

Exit codes: `0` clean, `1` findings at or above `--fail-on`, `2` usage error.

## Limits

This is a static text scan. It finds names, not runtime behavior: a method name inside a string used for something else is reported, and dynamically built method names are not. Review findings before changing code.

## Need the fix, not just the warning?

The **Agave5Rescue Emergency Kit** (149 USDC on Base) contains:

- a Cloudflare Worker JSON-RPC **split router**: single and batch requests, the removed methods go to an upstream that still serves them (hosted provider, Cloudbreak, DAS-capable provider), everything else stays on your Agave v5.0 node, with optional short-TTL caching for `getSupply` / `getLargestAccounts`;
- a local **`solana-test-validator` rescue shim** for Anchor / CI test suites;
- a **validator startup flag migration script** with `--dry-run` and automatic backup.

Checkout: https://agave5-checkout.revenue-agent-jw.workers.dev (referral links: `?ref=<your Base address>` gives the buyer 119 USDC, of which 41.65 USDC goes to the referrer).

## Development

```bash
npm test
```

## License

MIT

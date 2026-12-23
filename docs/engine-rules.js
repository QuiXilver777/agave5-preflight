// Browser build generated from src/rules.mjs by scripts/build-browser.mjs. Do not edit by hand.
// Verified Agave v5.0 breaking changes.
// Sources (checked 2026-12-23):
//   CHANGELOG.md at tag v5.0.0-beta.0: https://github.com/anza-xyz/agave/blob/v5.0.0-beta.0/CHANGELOG.md
//   Release schedule (tentative): https://github.com/anza-xyz/agave/wiki/v5.0-Release-Schedule
//   Solana Foundation: https://solana.com/upgrades/rpc-v2-0-and-agave-rpc-removal

export const SOURCES = {
  changelog: "https://github.com/anza-xyz/agave/blob/v5.0.0-beta.0/CHANGELOG.md",
  schedule: "https://github.com/anza-xyz/agave/wiki/v5.0-Release-Schedule",
  rpcRemoval: "https://solana.com/upgrades/rpc-v2-0-and-agave-rpc-removal",
};

export const SCHEDULE = [
  ["Testnet: recommend Agave nodes adopt v5.0", "2026-12-28"],
  ["Devnet: upgrade to v5.0", "2027-01-04"],
  ["Mainnet: volunteers move 20% of stake to v5.0", "2027-01-18"],
  ["Mainnet: recommend v5.0 for general adoption", "2027-01-25"],
  ["Mainnet: begin v5.0 feature activations", "2027-02-01"],
];

const CHANGELOG = SOURCES.changelog;

// The six rpc_accounts_scan methods removed in Agave v5.0 (already removed on the v5.0 branch).
export const REMOVED_RPC_METHODS = [
  {
    method: "getProgramAccounts",
    rust: ["get_program_accounts", "get_program_ui_accounts_with_config"],
    py: ["get_program_accounts"],
    fix: "Send it to an endpoint that still serves account scans (a hosted provider, or your own Cloudbreak / RPC 2.0 account service) through a method-aware router. Anchor program.account.<name>.all() calls getProgramAccounts under the hood.",
  },
  {
    method: "getTokenAccountsByOwner",
    rust: ["get_token_accounts_by_owner", "get_token_accounts_by_owner_with_commitment"],
    py: ["get_token_accounts_by_owner", "get_token_accounts_by_owner_json_parsed"],
    fix: "Route to an endpoint that serves account scans (hosted provider or Cloudbreak). Token-program queries on Cloudbreak must filter by owner, delegate, or mint.",
  },
  {
    method: "getTokenAccountsByDelegate",
    rust: ["get_token_accounts_by_delegate", "get_token_accounts_by_delegate_with_commitment"],
    py: ["get_token_accounts_by_delegate", "get_token_accounts_by_delegate_json_parsed"],
    fix: "Route to an endpoint that serves account scans (hosted provider or Cloudbreak).",
  },
  {
    method: "getSupply",
    rust: ["supply\\s*\\(", "supply_with_commitment\\s*\\("],
    py: ["get_supply"],
    fix: "Route to an endpoint that serves getSupply (hosted provider or a Cloudbreak instance with the supply module, seeded from a snapshot). The solana CLI keeps `solana total-supply`.",
  },
  {
    method: "getLargestAccounts",
    rust: ["get_largest_accounts_with_config"],
    py: ["get_largest_accounts"],
    fix: "Route to an endpoint that serves getLargestAccounts (hosted provider or Cloudbreak largest-accounts module).",
  },
  {
    method: "getTokenLargestAccounts",
    rust: ["get_token_largest_accounts", "get_token_largest_accounts_with_commitment"],
    py: ["get_token_largest_accounts"],
    fix: "Route to an endpoint that serves getTokenLargestAccounts (hosted provider or Cloudbreak token-largest-accounts module; Cloudbreak only serves mints in its tracked-mints list).",
  },
];

// Planned: Solana Foundation says Agave v5.0 is planned to stop serving 31 read methods; only the six above had landed.
export const PLANNED_RPC2_METHODS = {
  cloudbreak: ["getAccountInfo", "getMultipleAccounts", "getBalance", "getTokenAccountBalance", "getTokenSupply", "getGenesisHash", "getVersion", "getVoteAccounts"],
  superbank: ["getLatestBlockhash", "isBlockhashValid", "getSignatureStatuses", "getTransaction", "getSignaturesForAddress", "getBlock", "getBlocks", "getBlocksWithLimit", "getBlockHeight", "getBlockTime", "getTransactionCount", "getFirstAvailableBlock", "minimumLedgerSlot", "getInflationReward", "getEpochSchedule"],
  both: ["getSlot", "getHealth"],
};

export const REMOVED_FLAGS_BREAKING = [
  // TowerBFT/PoH related
  "--tower", "--no-poh-speed-test", "--no-wait-for-vote-to-start-leader", "--poh-pinned-cpu-core", "--poh-hashes-per-batch",
  "--no-delay-leader-block-for-pending-fork",
  // previously deprecated arguments
  "--account-shrink-path", "--accounts-db-access-storages-method", "--accounts-db-cache-limit-mb",
  "--accounts-db-foreground-threads", "--enable-accounts-disk-index", "--no-skip-initial-accounts-db-clean",
  "--require-tower", "--tpu-vote-transaction-receive-threads",
];
export const TEST_VALIDATOR_REMOVED_FLAGS = ["--alpenglow"];
export const DEPRECATED_FLAGS = ["--account-index", "--account-index-include-key", "--account-index-exclude-key", "--accounts-index-scan-results-limit-mb"];

export const RULE_SOURCE = CHANGELOG;

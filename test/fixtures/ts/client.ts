import { Connection, PublicKey } from "@solana/web3.js";

const conn = new Connection(process.env.RPC_URL!);

export async function loadPools(programId: PublicKey) {
  // getProgramAccounts in a comment should be ignored by default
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
  return conn.getAccountInfo(owner); // planned move only
}

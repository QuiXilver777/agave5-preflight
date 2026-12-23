import { Connection } from "@solana/web3.js";
const c = new Connection("https://api.mainnet-beta.solana.com");
export const f = (k: any) => c.getAccountInfo(k);
export const g = (k: any) => c.getTokenSupply(k);
export const myGetSupplyThing = 1;

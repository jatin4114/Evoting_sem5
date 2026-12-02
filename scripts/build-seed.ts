/**
 * Pre-mines the demo chain so first load is instant and deterministic.
 * Run: npx tsx scripts/build-seed.ts  → writes lib/seed-chain.json
 */
import { writeFileSync } from "node:fs";
import { genesis, makeTx, mine, verifyChain, type Block } from "../lib/chain";
import { ELECTION_ID, SEED_VOTES } from "../lib/seed";

const T0 = Date.UTC(2026, 10, 30, 9, 0, 0);

async function main() {
  const chain: Block[] = [await genesis(T0)];
  for (const [i, v] of SEED_VOTES.entries()) {
    const ts = T0 + (i + 1) * 7 * 60_000;
    const tx = await makeTx(ELECTION_ID, v.voterId, v.candidateId, ts);
    const prev = chain[chain.length - 1];
    chain.push(await mine({ index: chain.length, timestamp: ts, prevHash: prev.hash, txs: [tx] }));
  }
  const check = await verifyChain(chain);
  if (!check.ok) throw new Error("seed chain invalid");
  writeFileSync(new URL("../lib/seed-chain.json", import.meta.url), JSON.stringify(chain, null, 1));
  console.log(`mined ${chain.length} blocks`);
}

main();

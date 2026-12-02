/**
 * A small proof-of-work, hash-linked ledger for ballots.
 * Runs in the browser (and in Node 20+, used by the seed script) with Web Crypto SHA-256.
 */

export const DIFFICULTY = 3; // leading hex zeros required in a block hash
export const GENESIS_PREV = "0".repeat(64);

export type Tx = {
  /** receipt id = sha256 of the ballot contents */
  id: string;
  electionId: string;
  /** pseudonymous ballot commitment: sha256(electionId:voterId) */
  ballot: string;
  candidateId: string;
  timestamp: number;
};

export type Block = {
  index: number;
  timestamp: number;
  prevHash: string;
  nonce: number;
  txs: Tx[];
  hash: string;
};

const enc = new TextEncoder();

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const blockPayload = (b: Omit<Block, "hash">) =>
  `${b.index}|${b.timestamp}|${b.prevHash}|${b.nonce}|${JSON.stringify(b.txs)}`;

export const ballotCommitment = (electionId: string, voterId: string) => sha256(`${electionId}:${voterId}`);

export async function makeTx(electionId: string, voterId: string, candidateId: string, timestamp: number): Promise<Tx> {
  const ballot = await ballotCommitment(electionId, voterId);
  const id = await sha256(`${electionId}|${ballot}|${candidateId}|${timestamp}`);
  return { id, electionId, ballot, candidateId, timestamp };
}

export async function genesis(timestamp: number): Promise<Block> {
  return mine({ index: 0, timestamp, prevHash: GENESIS_PREV, txs: [] });
}

/** Proof of work: find a nonce whose hash starts with DIFFICULTY zeros. */
export async function mine(
  b: Omit<Block, "hash" | "nonce">,
  onProgress?: (nonce: number, hash: string) => void
): Promise<Block> {
  const target = "0".repeat(DIFFICULTY);
  let nonce = 0;
  for (;;) {
    const hash = await sha256(blockPayload({ ...b, nonce }));
    if (hash.startsWith(target)) return { ...b, nonce, hash };
    nonce++;
    if (onProgress && nonce % 64 === 0) {
      onProgress(nonce, hash);
      await new Promise((r) => setTimeout(r, 0)); // let the UI paint the mining counter
    }
  }
}

export type Integrity = { ok: boolean; brokenAt: number | null; checks: { index: number; hashOk: boolean; linkOk: boolean; powOk: boolean }[] };

/** Re-hash every block and check links + proof of work. */
export async function verifyChain(chain: Block[]): Promise<Integrity> {
  const checks: Integrity["checks"] = [];
  let brokenAt: number | null = null;
  for (let i = 0; i < chain.length; i++) {
    const b = chain[i];
    const { hash, ...rest } = b;
    const recomputed = await sha256(blockPayload(rest));
    const hashOk = recomputed === hash;
    const linkOk = i === 0 ? b.prevHash === GENESIS_PREV : b.prevHash === chain[i - 1].hash;
    const powOk = hash.startsWith("0".repeat(DIFFICULTY));
    checks.push({ index: b.index, hashOk, linkOk, powOk });
    if (brokenAt === null && !(hashOk && linkOk && powOk)) brokenAt = i;
  }
  return { ok: brokenAt === null, brokenAt, checks };
}

export const short = (h: string, n = 6) => `${h.slice(0, n)}…${h.slice(-4)}`;

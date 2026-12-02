# Ballotchain: blockchain-based voting

**Every vote counted. Every vote verifiable.** Tamper-evident elections for colleges and small organisations: verified voters, ballots sealed into a hash-linked proof-of-work chain, and results anyone can audit.

This branch is a hosted-demo rebuild in Next.js. The ledger runs in the browser with Web Crypto SHA-256, so there's nothing to install (no Ganache, MySQL or Truffle).

## Features

- **Voters:** register with a student ID, wait for verification (the page updates live), then cast one ballot. You get a receipt with the receipt ID, block, hash and commitment.
- **Officer:**
  - verification queue (verify or reject)
  - open, close or reopen the polls
  - live turnout and a live tally (officer only)
  - recent blocks
- **Ledger:**
  - each ballot is mined into a block (SHA-256 proof of work, difficulty `000`) that stores the previous block's hash
  - one ballot per voter, enforced through a pseudonymous ballot commitment, `sha256(electionId:voterId)`
- **Explorer:**
  - inspect every block and its ballots
  - **Verify integrity** re-hashes the whole chain
  - **Tamper with a vote** edits a stored ballot without re-mining, exactly what someone editing a database would do; the next verification pinpoints the broken block
- **Results:** hidden until the polls close so late voters aren't influenced, then counted directly from the chain.
- **Live sync:** open the officer console and the ballot in two tabs; actions in one appear instantly in the other (BroadcastChannel and localStorage).

## Run locally

```bash
npm install
npm run dev               # http://localhost:3000
npx tsx scripts/build-seed.ts   # optional: re-mine the seed chain (lib/seed-chain.json)
```

## Deploy

Import into Vercel (framework: Next.js) and deploy. No environment variables, no database.

## Notes and honest limits

- This is a single-browser demo ledger. A real election needs a shared network (the Solidity contract in [`legacy/backend/contracts/Election.sol`](legacy/backend/contracts/Election.sol) targets Ethereum) and real identity verification.
- Ballot commitments are deterministic, so they're pseudonymous, not anonymous. Production would use blind signatures or zero-knowledge proofs.
- The original contract had its `onlyAdmin` modifier commented out, so anyone could start or end an election. This rebuild enforces officer-only actions.

## History

The original project ([`legacy/`](legacy/)) used Solidity + Truffle on Ganache for votes, an Express + TypeORM API on MySQL for voter accounts (bcrypt + JWT cookies) and a React frontend.

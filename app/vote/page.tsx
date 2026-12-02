"use client";

import Link from "next/link";
import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Clock, Copy, Hammer, Loader2, ShieldCheck } from "lucide-react";
import { DIFFICULTY, short, type Block, type Tx } from "@/lib/chain";
import { castVote, findReceipt, registerVoter, signInVoter, useReady, useStore } from "@/lib/store";
import { cn, fmtDateTime } from "@/lib/utils";
import { CandidateMark, Card } from "@/components/ui";

function SignInVoter() {
  const { state } = useStore();
  const [name, setName] = React.useState("");
  const [sid, setSid] = React.useState("");
  const [err, setErr] = React.useState("");
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <Card className="p-7">
        <p className="label text-teal">New voter</p>
        <h2 className="mt-3 text-3xl font-semibold">Register to vote</h2>
        <p className="mt-2 text-sm text-muted">The election officer verifies your student ID before you can cast a ballot.</p>
        <form
          className="mt-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setErr("");
            try {
              registerVoter(name, sid);
            } catch (x) {
              setErr((x as Error).message);
            }
          }}
        >
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full rounded-2xl border border-line bg-bg px-4 py-3 outline-none focus:border-teal" />
          <input required value={sid} onChange={(e) => setSid(e.target.value)} placeholder="Student ID (e.g. CS2425)" className="hash w-full rounded-2xl border border-line bg-bg px-4 py-3 outline-none focus:border-teal" />
          {err ? <p className="text-sm text-red">{err}</p> : null}
          <button type="submit" className="w-full rounded-2xl bg-teal py-3 font-semibold text-teal-ink">Register</button>
        </form>
      </Card>
      <Card className="p-7">
        <p className="label text-muted">Demo shortcut</p>
        <h2 className="mt-3 text-3xl font-semibold">Continue as a student</h2>
        <ul className="scrollbar-thin mt-5 max-h-[340px] space-y-1 overflow-y-auto pr-1">
          {state.voters.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => signInVoter(v.id)} className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left hover:bg-panel-2">
                <span>
                  <span className="block font-medium">{v.name}</span>
                  <span className="hash text-xs text-muted">{v.studentId}</span>
                </span>
                <span className={cn("label rounded-full px-2 py-0.5", v.status === "verified" ? "bg-teal/15 text-teal" : v.status === "pending" ? "bg-amber/15 text-amber" : "bg-red/15 text-red")}>{v.status}</span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Mining({ nonce, hash }: { nonce: number; hash: string }) {
  return (
    <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-bg/85 p-5 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Card className="w-full max-w-lg p-8 text-center">
        <motion.div animate={{ rotate: [0, -18, 0] }} transition={{ repeat: Infinity, duration: 0.6 }} className="mx-auto w-fit">
          <Hammer className="h-10 w-10 text-teal" />
        </motion.div>
        <h2 className="mt-5 text-2xl font-semibold">Sealing your ballot</h2>
        <p className="mt-2 text-sm text-muted">Searching for a hash that starts with {"0".repeat(DIFFICULTY)} (proof of work)</p>
        <div className="mt-6 rounded-2xl border border-line bg-bg p-4 text-left">
          <p className="label text-muted">Nonce</p>
          <p className="hash text-3xl font-semibold tabular-nums text-teal">{nonce.toLocaleString()}</p>
          <p className="label mt-3 text-muted">Last hash</p>
          <p className="hash break-all text-xs text-muted">{hash || "…"}</p>
        </div>
      </Card>
    </motion.div>
  );
}

function Receipt({ tx, block, fresh }: { tx: Tx; block: Block; fresh?: boolean }) {
  const { state } = useStore();
  const [copied, setCopied] = React.useState(false);
  const cand = state.election.candidates.find((c) => c.id === tx.candidateId);
  return (
    <motion.div initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 22 }}>
      <Card className="overflow-hidden">
        <div className="flex items-center gap-4 border-b border-line bg-teal/10 p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal text-teal-ink">
            <Check className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-2xl font-semibold">{fresh ? "Your ballot is on the chain" : "You have already voted"}</h2>
            <p className="text-sm text-muted">Sealed in block #{block.index} · {fmtDateTime(block.timestamp)}</p>
          </div>
        </div>
        <dl className="grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="label text-muted">Receipt ID</dt>
            <dd className="mt-1 flex items-center gap-2">
              <code className="hash break-all text-sm text-teal">{tx.id}</code>
              <button type="button" aria-label="Copy receipt" onClick={() => { navigator.clipboard?.writeText(tx.id); setCopied(true); }} className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-panel-2">
                {copied ? <Check className="h-4 w-4 text-teal" /> : <Copy className="h-4 w-4" />}
              </button>
            </dd>
          </div>
          <div>
            <dt className="label text-muted">Block hash</dt>
            <dd className="hash mt-1 text-sm">{short(block.hash, 12)}</dd>
          </div>
          <div>
            <dt className="label text-muted">Previous hash</dt>
            <dd className="hash mt-1 text-sm">{short(block.prevHash, 12)}</dd>
          </div>
          <div>
            <dt className="label text-muted">Ballot commitment</dt>
            <dd className="hash mt-1 text-sm">{short(tx.ballot, 12)}</dd>
          </div>
          <div>
            <dt className="label text-muted">Your choice</dt>
            <dd className="mt-1 text-sm">{cand?.name}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-3 border-t border-line p-6">
          <Link href={`/explorer?block=${block.index}`} className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-teal-ink">View in explorer</Link>
          <Link href="/results" className="rounded-full border border-line px-5 py-2.5 text-sm hover:border-fg">Results</Link>
        </div>
      </Card>
    </motion.div>
  );
}

export default function VotePage() {
  const ready = useReady();
  const { state, voter } = useStore();
  const [choice, setChoice] = React.useState<string | null>(null);
  const [confirming, setConfirming] = React.useState(false);
  const [mining, setMining] = React.useState<{ nonce: number; hash: string } | null>(null);
  const [receipt, setReceipt] = React.useState<{ tx: Tx; block: Block; fresh: boolean } | null>(null);
  const [err, setErr] = React.useState("");

  // look up an existing receipt for this voter whenever the chain changes
  const chainLen = state.chain.length;
  React.useEffect(() => {
    if (!voter) return;
    let cancelled = false;
    findReceipt(voter.id).then((r) => {
      if (!cancelled) setReceipt((cur) => (r ? { ...r, fresh: cur?.fresh ?? false } : null));
    });
    return () => {
      cancelled = true;
    };
  }, [voter, chainLen]);

  if (!ready) return <main className="mx-auto max-w-5xl px-5 py-24 text-center text-muted"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></main>;

  const submit = async () => {
    if (!choice) return;
    setConfirming(false);
    setErr("");
    setMining({ nonce: 0, hash: "" });
    try {
      const started = Date.now();
      const r = await castVote(choice, (nonce, hash) => setMining({ nonce, hash }));
      setMining({ nonce: r.block.nonce, hash: r.block.hash });
      // keep the sealing step on screen long enough to read
      await new Promise((res) => setTimeout(res, Math.max(0, 1400 - (Date.now() - started))));
      setReceipt({ ...r, fresh: true });
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setMining(null);
    }
  };

  const e = state.election;
  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <p className="label text-teal">Ballot</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{e.title}</h1>
      <p className="mt-3 max-w-2xl text-muted">{e.description}</p>

      <div className="mt-10">
        {!voter ? (
          <SignInVoter />
        ) : receipt ? (
          <Receipt tx={receipt.tx} block={receipt.block} fresh={receipt.fresh} />
        ) : voter.status === "pending" ? (
          <Card className="p-10 text-center">
            <Clock className="mx-auto h-10 w-10 text-amber" />
            <h2 className="mt-5 text-3xl font-semibold">Waiting for verification</h2>
            <p className="mx-auto mt-2 max-w-md text-muted">
              Hi {voter.name.split(" ")[0]}, the election officer needs to verify <span className="hash text-fg">{voter.studentId}</span>. This page updates live: try approving yourself from the Officer tab.
            </p>
          </Card>
        ) : voter.status === "rejected" ? (
          <Card className="p-10 text-center">
            <h2 className="text-3xl font-semibold text-red">Registration rejected</h2>
            <p className="mt-2 text-muted">Contact the election officer if you think this is a mistake.</p>
          </Card>
        ) : e.status !== "live" ? (
          <Card className="p-10 text-center">
            <h2 className="text-3xl font-semibold">{e.status === "ended" ? "Voting has closed" : "Voting hasn't opened yet"}</h2>
            <Link href="/results" className="mt-5 inline-block rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-teal-ink">See results</Link>
          </Card>
        ) : (
          <>
            <div className="flex items-center gap-2 text-sm text-muted">
              <ShieldCheck className="h-4 w-4 text-teal" /> Verified as {voter.name} · choose one candidate
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {e.candidates.map((c) => {
                const on = choice === c.id;
                return (
                  <motion.button
                    key={c.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setChoice(c.id)}
                    aria-pressed={on}
                    className={cn("flex items-center gap-4 rounded-3xl border p-5 text-left transition", on ? "border-teal bg-teal/10" : "border-line bg-panel hover:border-teal/50")}
                  >
                    <CandidateMark c={c} size={56} />
                    <span className="flex-1">
                      <span className="block text-lg font-semibold">{c.name}</span>
                      <span className="block text-sm text-muted">{c.tagline}</span>
                    </span>
                    <span className={cn("flex h-7 w-7 items-center justify-center rounded-full border-2", on ? "border-teal bg-teal text-teal-ink" : "border-line")}>
                      {on ? <Check className="h-4 w-4" /> : null}
                    </span>
                  </motion.button>
                );
              })}
            </div>
            {err ? <p className="mt-4 text-sm text-red">{err}</p> : null}
            <button type="button" disabled={!choice} onClick={() => setConfirming(true)} className="mt-6 w-full rounded-2xl bg-teal py-4 font-semibold text-teal-ink transition disabled:opacity-30 sm:w-auto sm:px-10">
              Review ballot
            </button>
          </>
        )}
      </div>

      <AnimatePresence>
        {confirming && choice ? (
          <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-bg/80 p-5 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ y: 20, scale: 0.98 }} animate={{ y: 0, scale: 1 }} role="dialog" aria-label="Confirm ballot" className="w-full max-w-md rounded-3xl border border-line bg-panel p-7">
              <p className="label text-muted">Confirm your ballot</p>
              <div className="mt-5 flex items-center gap-4">
                <CandidateMark c={e.candidates.find((c) => c.id === choice)!} size={56} />
                <span className="text-2xl font-semibold">{e.candidates.find((c) => c.id === choice)?.name}</span>
              </div>
              <p className="mt-5 text-sm text-muted">Once sealed into a block your ballot can&apos;t be changed, and any edit to it would break the chain.</p>
              <div className="mt-7 flex gap-3">
                <button type="button" onClick={() => setConfirming(false)} className="flex-1 rounded-2xl border border-line py-3">Back</button>
                <button type="button" onClick={submit} className="flex-1 rounded-2xl bg-teal py-3 font-semibold text-teal-ink">Cast ballot</button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
        {mining ? <Mining key="mining" nonce={mining.nonce} hash={mining.hash} /> : null}
      </AnimatePresence>
    </main>
  );
}

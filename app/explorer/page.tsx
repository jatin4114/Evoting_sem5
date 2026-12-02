"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Link2, Loader2, ShieldCheck, Undo2, Wand2 } from "lucide-react";
import { short, verifyChain, type Integrity } from "@/lib/chain";
import { restore, tamper, useReady, useStore } from "@/lib/store";
import { cn, fmtDateTime } from "@/lib/utils";
import { Card } from "@/components/ui";

export default function ExplorerPage() {
  const ready = useReady();
  const { state } = useStore();
  const [selected, setSelected] = React.useState<number | null>(null);
  const [check, setCheck] = React.useState<Integrity | null>(null);
  const [checking, setChecking] = React.useState<number | null>(null); // index currently being animated
  const strip = React.useRef<HTMLDivElement>(null);

  // deep link ?block=N (from a voter receipt); default to the chain head
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("block");
    const t = window.setTimeout(() => setSelected(q ? Number(q) : null), 0);
    return () => window.clearTimeout(t);
  }, []);

  const head = state.chain.length - 1;
  const sel = selected ?? head;
  const block = state.chain[sel];

  React.useEffect(() => {
    strip.current?.querySelector(`[data-block="${sel}"]`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [sel, state.chain.length]);

  const runCheck = async () => {
    setCheck(null);
    const result = await verifyChain(state.chain);
    // walk the chain visually so the audit is legible
    for (let i = 0; i < state.chain.length; i++) {
      setChecking(i);
      strip.current?.querySelector(`[data-block="${i}"]`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      await new Promise((r) => setTimeout(r, 110));
    }
    setChecking(null);
    setCheck(result);
    if (result.brokenAt !== null) setSelected(result.brokenAt); // jump to the first bad block
  };

  // any chain change invalidates the previous audit
  const chainKey = state.chain.map((b) => b.hash + b.txs.map((t) => t.candidateId).join()).join();
  React.useEffect(() => {
    const t = window.setTimeout(() => setCheck(null), 0);
    return () => window.clearTimeout(t);
  }, [chainKey]);

  if (!ready) return <main className="mx-auto max-w-5xl px-5 py-24 text-center text-muted"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></main>;

  const statusOf = (i: number) => {
    if (checking !== null) return i < checking ? "ok" : i === checking ? "checking" : "idle";
    if (!check) return "idle";
    const c = check.checks[i];
    if (check.brokenAt !== null && i >= check.brokenAt) return c && c.hashOk && c.linkOk ? "downstream" : "broken";
    return "ok";
  };
  const cand = (id: string) => state.election.candidates.find((c) => c.id === id);

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <p className="label text-teal">Ledger explorer</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{state.chain.length} blocks, one unbroken chain.</h1>
          <p className="mt-2 max-w-xl text-muted">Every block stores the hash of the one before it. Change a single ballot and every later link stops matching.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={runCheck} disabled={checking !== null} className="inline-flex items-center gap-2 rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-teal-ink disabled:opacity-60">
            {checking !== null ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Verify integrity
          </button>
          {state.tampered == null ? (
            <button type="button" onClick={() => tamper(Math.max(1, Math.floor(state.chain.length / 2)))} className="inline-flex items-center gap-2 rounded-full border border-red/60 px-5 py-2.5 text-sm text-red hover:bg-red/10">
              <Wand2 className="h-4 w-4" /> Tamper with a vote
            </button>
          ) : (
            <button type="button" onClick={restore} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm hover:border-fg">
              <Undo2 className="h-4 w-4" /> Restore original
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {check ? (
          <motion.div
            key={check.ok ? "ok" : "bad"}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn("mt-6 flex items-center gap-3 rounded-2xl border p-4", check.ok ? "border-teal/40 bg-teal/10 text-teal" : "border-red/40 bg-red/10 text-red")}
          >
            {check.ok ? <ShieldCheck className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
            <span className="text-sm">
              {check.ok
                ? `All ${state.chain.length} blocks re-hashed: hashes, links and proof-of-work are valid.`
                : `Integrity broken at block #${check.brokenAt}: its stored hash no longer matches its contents, so every block after it is untrusted.`}
            </span>
          </motion.div>
        ) : state.tampered != null ? (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 rounded-2xl border border-amber/40 bg-amber/10 p-4 text-sm text-amber">
            Block #{state.tampered} was edited directly (a vote was switched without re-mining). Run &ldquo;Verify integrity&rdquo; to catch it.
          </motion.p>
        ) : null}
      </AnimatePresence>

      <div ref={strip} className="scrollbar-thin mt-8 flex items-stretch overflow-x-auto pb-4">
        {state.chain.map((b, i) => {
          const st = statusOf(i);
          return (
            <div key={i} className="flex items-center">
              {i > 0 ? (
                <span className={cn("h-[2px] w-8 shrink-0", st === "broken" || st === "downstream" ? "bg-red" : st === "ok" ? "bg-teal" : "bg-line")} />
              ) : null}
              <motion.button
                type="button"
                data-block={i}
                onClick={() => setSelected(i)}
                animate={st === "checking" ? { scale: 1.06 } : { scale: 1 }}
                className={cn(
                  "w-44 shrink-0 rounded-2xl border p-3 text-left transition-colors",
                  sel === i ? "bg-panel-2" : "bg-panel",
                  st === "broken" ? "border-red" : st === "downstream" ? "border-red/50" : st === "ok" ? "border-teal/60" : st === "checking" ? "border-teal" : sel === i ? "border-fg/40" : "border-line"
                )}
              >
                <span className="flex items-center justify-between">
                  <span className="hash text-sm font-semibold">#{b.index}</span>
                  <span className="label text-muted">{b.txs.length ? "ballot" : "genesis"}</span>
                </span>
                <span className={cn("hash mt-2 block text-xs", st === "broken" || st === "downstream" ? "text-red" : "text-teal")}>{short(b.hash, 8)}</span>
                <span className="hash mt-1 flex items-center gap-1 text-[10px] text-muted">
                  <Link2 className="h-3 w-3" /> {short(b.prevHash, 6)}
                </span>
              </motion.button>
            </div>
          );
        })}
      </div>

      {block ? (
        <motion.div key={sel} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-4 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Card className="p-6">
            <h2 className="label text-muted">Block #{block.index}</h2>
            <dl className="mt-4 space-y-4">
              {[
                ["Hash", block.hash],
                ["Previous hash", block.prevHash],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="label text-muted">{k}</dt>
                  <dd className="hash mt-1 break-all text-sm">{v}</dd>
                </div>
              ))}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <dt className="label text-muted">Nonce</dt>
                  <dd className="hash mt-1 text-sm">{block.nonce.toLocaleString()}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="label text-muted">Mined</dt>
                  <dd className="mt-1 text-sm">{fmtDateTime(block.timestamp)}</dd>
                </div>
              </div>
            </dl>
          </Card>
          <Card className="p-6">
            <h2 className="label text-muted">Ballots in this block</h2>
            {block.txs.length ? (
              block.txs.map((t) => (
                <dl key={t.id} className={cn("mt-4 space-y-3 rounded-2xl border p-4", state.tampered === block.index ? "border-red/50 bg-red/5" : "border-line")}>
                  <div>
                    <dt className="label text-muted">Receipt</dt>
                    <dd className="hash mt-1 break-all text-xs">{t.id}</dd>
                  </div>
                  <div>
                    <dt className="label text-muted">Ballot commitment (pseudonymous)</dt>
                    <dd className="hash mt-1 break-all text-xs text-muted">{t.ballot}</dd>
                  </div>
                  <div>
                    <dt className="label text-muted">Vote for</dt>
                    <dd className={cn("mt-1 font-medium", state.tampered === block.index && "text-red")}>
                      {cand(t.candidateId)?.name}
                      {state.tampered === block.index ? " (edited!)" : ""}
                    </dd>
                  </div>
                </dl>
              ))
            ) : (
              <p className="mt-4 text-sm text-muted">The genesis block anchors the chain and holds no ballots.</p>
            )}
          </Card>
        </motion.div>
      ) : null}
    </main>
  );
}

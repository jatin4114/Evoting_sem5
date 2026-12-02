"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Play, RotateCcw, ShieldCheck, Square, X } from "lucide-react";
import { short } from "@/lib/chain";
import { resetDemo, setElectionStatus, setVoterStatus, signInAdmin, tally, useReady, useStore } from "@/lib/store";
import { cn, fmtDateTime } from "@/lib/utils";
import { Card, TallyBars } from "@/components/ui";

export default function AdminPage() {
  const ready = useReady();
  const { state, isAdmin } = useStore();

  if (!ready) return <main className="mx-auto max-w-5xl px-5 py-24 text-center text-muted"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></main>;

  if (!isAdmin)
    return (
      <main className="mx-auto max-w-lg px-5 py-24 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-teal" />
        <h1 className="mt-6 text-4xl font-semibold">Election officer</h1>
        <p className="mt-3 text-muted">Verify voters, open and close polls, and watch turnout live. In production this sits behind real authentication; here it&apos;s one click.</p>
        <button type="button" onClick={signInAdmin} className="mt-8 rounded-full bg-teal px-7 py-3 font-semibold text-teal-ink">Sign in as officer (demo)</button>
      </main>
    );

  const e = state.election;
  const pending = state.voters.filter((v) => v.status === "pending");
  const verified = state.voters.filter((v) => v.status === "verified");
  const votes = state.chain.reduce((a, b) => a + b.txs.length, 0);
  const turnout = Math.round((votes / Math.max(1, verified.length)) * 100);

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <p className="label text-teal">Officer console</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{e.title}</h1>
          <p className="mt-2 text-sm text-muted">
            Status: <span className={cn("font-medium", e.status === "live" ? "text-teal" : "text-fg")}>{e.status}</span>
            {e.startedAt ? ` · opened ${fmtDateTime(e.startedAt)}` : ""}
            {e.endedAt ? ` · closed ${fmtDateTime(e.endedAt)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {e.status !== "live" ? (
            <button type="button" onClick={() => setElectionStatus("live")} className="inline-flex items-center gap-2 rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-teal-ink">
              <Play className="h-4 w-4" /> {e.status === "ended" ? "Reopen polls" : "Open polls"}
            </button>
          ) : (
            <button type="button" onClick={() => setElectionStatus("ended")} className="inline-flex items-center gap-2 rounded-full bg-red px-5 py-2.5 text-sm font-semibold text-white">
              <Square className="h-4 w-4" /> Close polls
            </button>
          )}
          <button type="button" onClick={resetDemo} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm text-muted hover:text-fg">
            <RotateCcw className="h-4 w-4" /> Reset demo
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["Ballots on chain", votes],
          ["Verified voters", verified.length],
          ["Awaiting verification", pending.length],
          ["Turnout", `${turnout}%`],
        ].map(([k, v]) => (
          <Card key={k} className="p-5">
            <p className="label text-muted">{k}</p>
            <p className="hash mt-3 text-4xl font-semibold">{v}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="label text-muted">Verification queue</h2>
            <span className="hash text-xs text-amber">{pending.length} pending</span>
          </div>
          <ul className="mt-4 space-y-2">
            <AnimatePresence initial={false}>
              {pending.map((v) => (
                <motion.li
                  key={v.id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-panel-2 p-3"
                >
                  <span>
                    <span className="block font-medium">{v.name}</span>
                    <span className="hash text-xs text-muted">{v.studentId} · registered {fmtDateTime(v.registeredAt)}</span>
                  </span>
                  <span className="flex gap-2">
                    <button type="button" aria-label={`Reject ${v.name}`} onClick={() => setVoterStatus(v.id, "rejected")} className="rounded-full border border-line p-2 text-muted hover:border-red hover:text-red">
                      <X className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label={`Verify ${v.name}`} onClick={() => setVoterStatus(v.id, "verified")} className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3.5 py-2 text-sm font-semibold text-teal-ink">
                      <Check className="h-4 w-4" /> Verify
                    </button>
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
            {!pending.length ? <li className="py-6 text-center text-sm text-muted">Everyone is verified.</li> : null}
          </ul>

          <h2 className="label mt-8 text-muted">Recent blocks</h2>
          <ul className="mt-3 divide-y divide-line">
            {[...state.chain].reverse().slice(0, 6).map((b) => (
              <motion.li key={b.hash} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between py-2.5 text-sm">
                <span className="hash">#{b.index}</span>
                <span className="hash text-muted">{short(b.hash, 10)}</span>
                <span className="text-xs text-muted">{b.txs.length ? `${b.txs.length} ballot` : "genesis"}</span>
              </motion.li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className="label text-muted">Live tally · visible to officer only</h2>
          <div className="mt-5">
            <TallyBars candidates={e.candidates} counts={tally(state.chain)} />
          </div>
        </Card>
      </div>
    </main>
  );
}

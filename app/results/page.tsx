"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Crown, Loader2, Lock } from "lucide-react";
import { tally, useReady, useStore } from "@/lib/store";
import { Card, CandidateMark, TallyBars } from "@/components/ui";

export default function ResultsPage() {
  const ready = useReady();
  const { state, isAdmin } = useStore();
  if (!ready) return <main className="mx-auto max-w-5xl px-5 py-24 text-center text-muted"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></main>;

  const e = state.election;
  const counts = tally(state.chain);
  const votes = [...counts.values()].reduce((a, b) => a + b, 0);
  const verified = state.voters.filter((v) => v.status === "verified").length;
  const max = Math.max(...counts.values());
  const winners = e.candidates.filter((c) => counts.get(c.id) === max && max > 0);
  const visible = e.status === "ended";

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <p className="label text-teal">Results</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{e.title}</h1>
      <p className="mt-3 text-muted">
        {votes} ballots from {verified} verified voters · {Math.round((votes / Math.max(1, verified)) * 100)}% turnout · counted directly from the chain
      </p>

      {visible ? (
        <>
          {winners.length ? (
            <motion.div initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 160, damping: 18 }}>
              <Card className="mt-10 flex items-center gap-5 border-teal/50 bg-teal/10 p-7">
                <CandidateMark c={winners[0]} size={72} />
                <div>
                  <p className="label flex items-center gap-2 text-teal">
                    <Crown className="h-4 w-4" /> {winners.length > 1 ? "Tie" : "Winner"}
                  </p>
                  <p className="mt-1 text-3xl font-semibold">{winners.map((w) => w.name).join(" & ")}</p>
                  <p className="text-sm text-muted">{max} votes</p>
                </div>
              </Card>
            </motion.div>
          ) : null}
          <Card className="mt-6 p-7">
            <TallyBars candidates={e.candidates} counts={counts} />
          </Card>
        </>
      ) : (
        <Card className="mt-10 p-10 text-center">
          <Lock className="mx-auto h-10 w-10 text-teal" />
          <h2 className="mt-5 text-3xl font-semibold">Results unlock when polls close</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">Hiding the running count avoids influencing late voters. {isAdmin ? "Close the polls from the officer console to publish." : "Turnout above updates live."}</p>
          <Link href={isAdmin ? "/admin" : "/vote"} className="mt-6 inline-block rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-teal-ink">
            {isAdmin ? "Officer console" : "Cast your ballot"}
          </Link>
        </Card>
      )}
    </main>
  );
}

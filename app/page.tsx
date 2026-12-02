"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Blocks, Fingerprint, Search, ShieldCheck, Vote } from "lucide-react";
import { short } from "@/lib/chain";
import { useStore } from "@/lib/store";

const ease = [0.16, 1, 0.3, 1] as const;

const STEPS = [
  { icon: Fingerprint, title: "Register", text: "Students sign up with their student ID." },
  { icon: ShieldCheck, title: "Get verified", text: "The election officer approves eligible voters." },
  { icon: Vote, title: "Cast a ballot", text: "One verified student, one ballot, enforced by the ledger." },
  { icon: Blocks, title: "Mined into a block", text: "Each ballot is sealed with SHA-256 proof-of-work and linked to the previous block." },
  { icon: Search, title: "Verify anything", text: "Re-hash the chain any time: one edited vote breaks every block after it." },
];

export default function Landing() {
  const { state } = useStore();
  const verified = state.voters.filter((v) => v.status === "verified").length;
  const votes = state.chain.reduce((a, b) => a + b.txs.length, 0);
  const head = state.chain[state.chain.length - 1];

  return (
    <main className="relative overflow-hidden">
      <div className="dots pointer-events-none absolute inset-x-0 top-0 h-[700px]" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-teal/10 blur-[120px]" />

      <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 lg:pt-24">
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="label inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-muted">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal" /> {state.election.title}
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }} className="mt-7 max-w-4xl text-5xl font-semibold leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
          Every vote counted. <span className="text-teal">Every vote verifiable.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15, ease }} className="mt-7 max-w-xl text-lg text-muted">
          Tamper-evident elections for colleges and small organisations. Verified voters, ballots sealed into a hash-linked chain, and results anyone can audit.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25, ease }} className="mt-10 grid gap-3 sm:grid-cols-3 lg:max-w-4xl">
          {[
            { href: "/vote", title: "Vote as a student", text: "Register, get verified, cast a ballot", primary: true },
            { href: "/admin", title: "Run the election", text: "Verify voters, open and close polls" },
            { href: "/explorer", title: "Audit the ledger", text: "Inspect blocks, try to tamper" },
          ].map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className={`group rounded-3xl border p-5 transition ${c.primary ? "border-teal bg-teal text-teal-ink" : "border-line bg-panel hover:border-teal/60"}`}
            >
              <span className="flex items-center justify-between font-semibold">
                {c.title} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
              <span className={`mt-1 block text-sm ${c.primary ? "text-teal-ink/70" : "text-muted"}`}>{c.text}</span>
            </Link>
          ))}
        </motion.div>

        <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-14 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-4">
          {[
            ["Ballots cast", String(votes)],
            ["Verified voters", String(verified)],
            ["Turnout", `${Math.round((votes / Math.max(1, verified)) * 100)}%`],
            ["Chain head", short(head.hash, 7)],
          ].map(([k, v]) => (
            <div key={k} className="bg-bg p-5">
              <dt className="label text-muted">{k}</dt>
              <dd className="hash mt-2 text-2xl font-semibold">{v}</dd>
            </div>
          ))}
        </motion.dl>
      </section>

      <section className="relative border-t border-line bg-panel/40">
        <div className="mx-auto max-w-7xl px-5 py-20">
          <p className="label text-teal">How it works</p>
          <h2 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">From student ID to sealed ballot.</h2>
          <ol className="mt-12 grid gap-4 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.6, ease }}
                className="rounded-3xl border border-line bg-panel p-5"
              >
                <span className="flex items-center justify-between">
                  <s.icon className="h-5 w-5 text-teal" />
                  <span className="hash text-xs text-muted">0{i + 1}</span>
                </span>
                <h3 className="mt-6 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted">{s.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-7xl px-5 py-8 text-sm text-muted">
          Originally built with Solidity, Truffle/Ganache, Express and MySQL. This demo re-implements the ledger in the browser with Web Crypto
          SHA-256 so it can be hosted anywhere.{" "}
          <a href="https://github.com/jatin4114/Evoting_sem5" target="_blank" rel="noreferrer" className="text-teal underline-offset-4 hover:underline">
            Source on GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}

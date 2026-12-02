"use client";

import * as React from "react";
import seedChain from "./seed-chain.json";
import { ballotCommitment, makeTx, mine, type Block, type Tx } from "./chain";
import { seedElection, seedVoters } from "./seed";
import type { Election, State, Voter } from "./types";

/**
 * Client store: localStorage persistence + BroadcastChannel live sync, so an
 * officer tab and a voter tab update each other instantly. The tab's role
 * (officer or a specific voter) lives in sessionStorage.
 */

const KEY = "evoting:v1";
const SESSION = "evoting:session";

const seed: State = { version: 1, election: seedElection, voters: seedVoters, chain: seedChain as Block[], tampered: null };

export type Session = { role: "admin" } | { role: "voter"; voterId: string } | null;

let state: State = seed;
let session: Session = null;
let backup: Block | null = null;
let booted = false;
let version = 0;
let channel: BroadcastChannel | null = null;
const listeners = new Set<() => void>();

const emit = () => {
  version++;
  listeners.forEach((l) => l());
};

function boot() {
  if (booted || typeof window === "undefined") return;
  booted = true;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as State;
      if (parsed.version === seed.version) state = parsed;
    }
    const s = sessionStorage.getItem(SESSION);
    if (s) session = JSON.parse(s);
  } catch {}
  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel("evoting");
    channel.onmessage = (e: MessageEvent<State>) => {
      state = e.data;
      emit();
    };
  }
  window.addEventListener("storage", (e) => {
    if (e.key === KEY && e.newValue) {
      state = JSON.parse(e.newValue);
      emit();
    }
  });
  emit();
}

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  channel?.postMessage(next);
  emit();
}

function subscribe(cb: () => void) {
  boot();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useStore() {
  React.useSyncExternalStore(subscribe, () => version, () => 0);
  const s = session;
  const voter = s?.role === "voter" ? state.voters.find((v) => v.id === s.voterId) ?? null : null;
  return { state, session, voter, isAdmin: session?.role === "admin" };
}

/** client-only readiness (localStorage + session loaded) */
export function useReady() {
  const v = React.useSyncExternalStore(subscribe, () => version, () => -1);
  return v >= 0 && booted;
}

/* ───────── session ───────── */

function setSession(s: Session) {
  session = s;
  try {
    if (s) sessionStorage.setItem(SESSION, JSON.stringify(s));
    else sessionStorage.removeItem(SESSION);
  } catch {}
  emit();
}
export const signInAdmin = () => setSession({ role: "admin" });
export const signInVoter = (voterId: string) => setSession({ role: "voter", voterId });
export const signOut = () => setSession(null);

/* ───────── voters ───────── */

export function registerVoter(name: string, studentId: string) {
  const sid = studentId.trim().toUpperCase();
  if (state.voters.some((v) => v.studentId === sid)) throw new Error("That student ID is already registered.");
  const v: Voter = { id: `v-${Date.now().toString(36)}`, name: name.trim(), studentId: sid, status: "pending", registeredAt: Date.now() };
  commit({ ...state, voters: [...state.voters, v] });
  signInVoter(v.id);
  return v;
}

function requireAdmin() {
  // the original contract had its onlyAdmin check commented out; here it is enforced
  if (session?.role !== "admin") throw new Error("Only the election officer can do this.");
}

export function setVoterStatus(id: string, status: Voter["status"]) {
  requireAdmin();
  commit({ ...state, voters: state.voters.map((v) => (v.id === id ? { ...v, status } : v)) });
}

/* ───────── election lifecycle ───────── */

export function setElectionStatus(status: Election["status"]) {
  requireAdmin();
  const now = Date.now();
  commit({
    ...state,
    election: {
      ...state.election,
      status,
      startedAt: status === "live" ? now : state.election.startedAt,
      endedAt: status === "ended" ? now : undefined,
    },
  });
}

export function resetDemo() {
  backup = null;
  try {
    localStorage.removeItem(KEY);
  } catch {}
  commit(seed);
}

/* ───────── voting ───────── */

export async function hasVoted(voterId: string, chain = state.chain) {
  const c = await ballotCommitment(state.election.id, voterId);
  return chain.some((b) => b.txs.some((t) => t.ballot === c && t.electionId === state.election.id));
}

export async function findReceipt(voterId: string): Promise<{ tx: Tx; block: Block } | null> {
  const c = await ballotCommitment(state.election.id, voterId);
  for (const block of state.chain) {
    const tx = block.txs.find((t) => t.ballot === c);
    if (tx) return { tx, block };
  }
  return null;
}

export async function castVote(candidateId: string, onProgress?: (nonce: number, hash: string) => void) {
  if (session?.role !== "voter") throw new Error("Sign in as a voter first.");
  const voter = state.voters.find((v) => v.id === (session as { voterId: string }).voterId);
  if (!voter || voter.status !== "verified") throw new Error("Your registration hasn't been verified yet.");
  if (state.election.status !== "live") throw new Error("Voting is not open.");
  if (await hasVoted(voter.id)) throw new Error("A ballot from you is already on the chain.");

  const tx = await makeTx(state.election.id, voter.id, candidateId, Date.now());
  const prev = state.chain[state.chain.length - 1];
  const block = await mine({ index: state.chain.length, timestamp: Date.now(), prevHash: prev.hash, txs: [tx] }, onProgress);
  // re-check after mining in case another tab appended meanwhile
  const latest = state.chain[state.chain.length - 1];
  const fixed = latest.hash === prev.hash ? block : await mine({ index: state.chain.length, timestamp: Date.now(), prevHash: latest.hash, txs: [tx] }, onProgress);
  commit({ ...state, chain: [...state.chain, fixed] });
  return { tx, block: fixed };
}

export function tally(chain = state.chain) {
  const counts = new Map(state.election.candidates.map((c) => [c.id, 0]));
  chain.forEach((b) => b.txs.forEach((t) => t.electionId === state.election.id && counts.set(t.candidateId, (counts.get(t.candidateId) ?? 0) + 1)));
  return counts;
}

/* ───────── tamper demo ───────── */

/** Edits a stored vote WITHOUT re-mining, exactly what an attacker editing a database would do. */
export function tamper(index: number) {
  const block = state.chain[index];
  if (!block?.txs.length) return;
  backup = block;
  const others = state.election.candidates.filter((c) => c.id !== block.txs[0].candidateId);
  const forged = { ...block, txs: [{ ...block.txs[0], candidateId: others[0].id }] };
  commit({ ...state, chain: state.chain.map((b, i) => (i === index ? forged : b)), tampered: index });
}

export function restore() {
  if (state.tampered == null) return;
  const idx = state.tampered;
  const original = backup;
  if (!original) return resetDemo();
  commit({ ...state, chain: state.chain.map((b, i) => (i === idx ? original : b)), tampered: null });
  backup = null;
}

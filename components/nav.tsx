"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { signOut, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/vote", label: "Vote" },
  { href: "/admin", label: "Officer" },
  { href: "/explorer", label: "Explorer" },
  { href: "/results", label: "Results" },
];

export function Nav() {
  const path = usePathname();
  const { session, voter, state } = useStore();
  const live = state.election.status === "live";
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="flex items-center gap-1">
            <span className="h-3.5 w-3.5 rounded-[4px] border-2 border-teal" />
            <span className="h-[2px] w-2 bg-teal" />
            <span className="h-3.5 w-3.5 rounded-[4px] bg-teal" />
          </span>
          Ballotchain
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {LINKS.map((l) => {
            const active = path.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} className={cn("relative rounded-full px-3 py-1.5 sm:px-4", active ? "text-teal-ink" : "text-muted hover:text-fg")}>
                {active ? <motion.span layoutId="nav" className="absolute inset-0 rounded-full bg-teal" transition={{ type: "spring", stiffness: 400, damping: 32 }} /> : null}
                <span className="relative">{l.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <span className={cn("label flex items-center gap-1.5", live ? "text-teal" : "text-muted")}>
            <span className={cn("h-1.5 w-1.5 rounded-full", live ? "animate-pulse bg-teal" : "bg-muted")} />
            {state.election.status}
          </span>
          {session ? (
            <button type="button" onClick={signOut} className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:text-fg" title="Sign out">
              {session.role === "admin" ? <ShieldCheck className="h-3.5 w-3.5 text-teal" /> : <UserRound className="h-3.5 w-3.5 text-teal" />}
              {session.role === "admin" ? "Officer" : voter?.name.split(" ")[0]}
              <LogOut className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}

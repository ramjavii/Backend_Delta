"use client"

import Link from "next/link"
import type { User } from "@/lib/types"
import { Coins, Flame, Target, ArrowRight } from "lucide-react"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { levelProgress } from "@/lib/utils"

interface PersonalizedWelcomePanelProps {
  user: User
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 19) return "Good afternoon"
  return "Good evening"
}

function LevelRing({ percent, level }: { percent: number; level: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="7" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (percent / 100) * c}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Level</div>
          <div className="font-display text-3xl font-semibold leading-none tabular">{level}</div>
        </div>
      </div>
    </div>
  )
}

export function PersonalizedWelcomePanel({ user }: PersonalizedWelcomePanelProps) {
  const { level, current, needed, remaining, percent } = levelProgress(user)
  const streak = user.streak || 0
  const solved = user.totalProblemsCompleted || user.problemsSolved || 0
  const memberSince = user.joinDate ? new Date(user.joinDate) : null

  const motivation =
    streak >= 7
      ? `You're on a ${streak}-day streak. Don't break the chain!`
      : streak >= 3
        ? `${streak} days in a row — great consistency.`
        : "Solve one problem today to start a new streak."

  const stats = [
    { label: "Coins", value: (user.coinBalance ?? 0).toLocaleString(), icon: Coins, tone: "text-warning bg-warning/10" },
    { label: "Day streak", value: streak, icon: Flame, tone: "text-primary bg-primary/10" },
    { label: "Problems solved", value: solved, icon: Target, tone: "text-success bg-success/10" },
  ]

  return (
    <section className="relative overflow-hidden rounded-2xl border bg-card">
      <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" aria-hidden />

      <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="text-sm text-muted-foreground">
            {format(new Date(), "EEEE, MMMM d")}
            {memberSince && <> · Member since {format(memberSince, "MMM yyyy")}</>}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {greeting()}, {user.username.split(" ")[0]}.
          </h2>
          <p className="mt-2 text-muted-foreground">{motivation}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/problems">
                Practice now <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/exams">Browse documents</Link>
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <LevelRing percent={percent} level={level} />
          <div className="text-sm">
            <div className="font-medium tabular">
              {current} / {needed} XP
            </div>
            <div className="text-muted-foreground">{remaining} XP to level {level + 1}</div>
          </div>
        </div>
      </div>

      <div className="relative grid grid-cols-3 divide-x border-t">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 p-4 sm:p-5">
            <span className={`hidden h-9 w-9 place-items-center rounded-lg sm:grid ${s.tone}`}>
              <s.icon className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display text-xl font-semibold tabular sm:text-2xl">{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

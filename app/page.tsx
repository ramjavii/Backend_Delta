"use client"

import Link from "next/link"
import { ArrowRight, BookOpen, Calendar, FileText, Flame, MessageSquare, Trophy } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/logo"

const features = [
  {
    icon: BookOpen,
    title: "Practice problems",
    body: "Curated problems by topic and difficulty, with instant feedback and worked explanations.",
  },
  {
    icon: FileText,
    title: "Exam library",
    body: "Past exams, lecture notes and study guides as PDFs you can read right in the browser.",
  },
  {
    icon: Calendar,
    title: "Shared calendar",
    body: "Never miss a deadline — lectures, assignments and exams in one schedule.",
  },
  {
    icon: MessageSquare,
    title: "Community forum",
    body: "Stuck on a proof? Ask classmates, share approaches and upvote the best answers.",
  },
  {
    icon: Trophy,
    title: "Leaderboard",
    body: "Earn XP and coins for every solve and see how you stack up week to week.",
  },
  {
    icon: Flame,
    title: "Streaks & achievements",
    body: "Daily streaks and unlockable tiers that turn consistency into a habit.",
  },
]

function ProblemPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[2rem] bg-primary/20 blur-3xl" aria-hidden />
      <div className="relative rounded-2xl border bg-card/90 p-6 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between text-xs">
          <span className="rounded-full bg-warning/10 px-2.5 py-1 font-medium text-warning">Medium · Calculus</span>
          <span className="font-mono text-muted-foreground">+25 XP</span>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Evaluate the limit</p>
        <p className="mt-2 font-mono text-2xl tracking-tight">
          lim<sub className="text-sm">x→0</sub> <span className="text-primary">sin(3x)</span> / x
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2 font-mono text-sm">
          {["0", "1", "3", "∞"].map((c) => (
            <div
              key={c}
              className={`rounded-lg border px-4 py-3 ${
                c === "3" ? "border-success/50 bg-success/10 text-success" : "text-muted-foreground"
              }`}
            >
              {c}
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-primary" /> 12 day streak
          </span>
          <span className="text-success">Correct ✓</span>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-x-0 top-0 h-[900px]" aria-hidden />
      <div className="glow pointer-events-none absolute inset-x-0 top-0 h-[700px]" aria-hidden />

      <header className="relative z-10">
        <div className="container flex h-20 items-center justify-between">
          <Logo />
          <nav className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button asChild>
                <Link href="/dashboard">
                  Dashboard <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost">
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">Get started</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        <section className="container grid items-center gap-16 pb-24 pt-12 md:pt-20 lg:grid-cols-2">
          <div className="animate-fadeInUp">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-success" /> Built for UPTP math students
            </span>
            <h1 className="mt-6 text-balance font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Unleash your <span className="text-gradient">math power.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              Practice problems, study past exams, keep your schedule and climb the leaderboard — all in one
              place, one small step (Δ) at a time.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link href={isAuthenticated ? "/dashboard" : "/register"}>
                  {isAuthenticated ? "Open dashboard" : "Start practicing"} <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              {!isAuthenticated && (
                <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                  <Link href="/login">I already have an account</Link>
                </Button>
              )}
            </div>
          </div>
          <div className="animate-fadeInUp [animation-delay:150ms]">
            <ProblemPreview />
          </div>
        </section>

        <section className="border-t bg-card/30">
          <div className="container py-24">
            <div className="max-w-2xl">
              <p className="font-mono text-sm text-primary">∑ features</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Everything you need to get better at math
              </h2>
            </div>
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="group bg-background p-8 transition-colors hover:bg-card">
                  <div className="grid h-10 w-10 place-items-center rounded-lg border bg-card text-primary transition-transform group-hover:-translate-y-0.5">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container py-24 text-center">
          <h2 className="mx-auto max-w-2xl text-balance font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Ready for your next problem?
          </h2>
          <Button asChild size="lg" className="mt-8 h-12 px-8 text-base">
            <Link href={isAuthenticated ? "/problems" : "/register"}>
              {isAuthenticated ? "Go to problems" : "Create a free account"}
            </Link>
          </Button>
        </section>
      </main>

      <footer className="relative z-10 border-t">
        <div className="container flex flex-col items-center justify-between gap-2 py-8 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} DELTA</span>
          <span>Object-Oriented Programming · UPTP</span>
        </div>
      </footer>
    </div>
  )
}

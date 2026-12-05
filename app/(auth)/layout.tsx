import type React from "react"
import { Logo } from "@/components/logo"
import { CheckCircle2 } from "lucide-react"

const highlights = [
  "Hundreds of problems from algebra to calculus",
  "Exam papers, notes and study guides in one place",
  "Streaks, XP and a leaderboard to keep you going",
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden border-r bg-card lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="bg-grid bg-grid-fade absolute inset-0" aria-hidden />
        <div className="glow absolute inset-0" aria-hidden />
        <div className="relative">
          <Logo />
        </div>

        <div className="relative max-w-md">
          <p className="font-mono text-sm text-primary">Δx → 0</p>
          <h2 className="mt-4 font-display text-4xl font-semibold leading-tight tracking-tight">
            Small steps, every day,
            <br />
            add up to mastery.
          </h2>
          <ul className="mt-8 space-y-3">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-muted-foreground">UPTP · Object-Oriented Programming final project</p>
      </aside>

      {/* Form panel */}
      <main className="relative flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="bg-grid bg-grid-fade absolute inset-0 lg:hidden" aria-hidden />
        <div className="relative w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}

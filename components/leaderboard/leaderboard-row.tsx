import type { LeaderboardEntry } from "@/lib/types"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { initials } from "@/components/user-nav"
import { cn } from "@/lib/utils"
import { Coins, Flame, Target } from "lucide-react"

export type Period = "daily" | "weekly" | "monthly" | "all-time"

export function pointsFor(entry: LeaderboardEntry, period: Period) {
  if (period === "weekly" || period === "daily") return entry.weeklyPoints ?? entry.totalPoints ?? 0
  if (period === "monthly") return entry.monthlyPoints ?? entry.totalPoints ?? 0
  return entry.totalPoints ?? 0
}

const medal: Record<number, string> = {
  1: "bg-amber-400/15 text-amber-300 ring-amber-400/40",
  2: "bg-zinc-300/10 text-zinc-200 ring-zinc-300/30",
  3: "bg-orange-500/15 text-orange-300 ring-orange-500/30",
}

export function RankBadge({ rank, className }: { rank: number; className?: string }) {
  return (
    <span
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-full font-display text-sm font-semibold tabular ring-1",
        medal[rank] ?? "bg-muted text-muted-foreground ring-border",
        className,
      )}
    >
      {rank}
    </span>
  )
}

/** Compact ranked row used by the leaderboard table and the dashboard widget. */
export function LeaderboardRow({
  entry,
  period = "all-time",
  compact = false,
}: {
  entry: LeaderboardEntry
  period?: Period
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/60",
        entry.isCurrentUser && "bg-primary/10 ring-1 ring-primary/30 hover:bg-primary/15",
      )}
    >
      <RankBadge rank={entry.rank} />
      <Avatar className="h-9 w-9">
        <AvatarFallback className="bg-secondary text-xs font-semibold">{initials(entry.username)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{entry.username}</span>
          {entry.isCurrentUser && (
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none text-primary-foreground">
              You
            </span>
          )}
        </div>
        <div className="text-xs text-muted-foreground">Level {entry.level ?? 1}</div>
      </div>
      {!compact && (
        <div className="hidden items-center gap-6 text-sm text-muted-foreground tabular md:flex">
          <span className="flex w-16 items-center gap-1.5" title="Problems solved">
            <Target className="h-3.5 w-3.5" /> {entry.problemsSolved ?? 0}
          </span>
          <span className="flex w-14 items-center gap-1.5" title="Streak">
            <Flame className="h-3.5 w-3.5 text-primary" /> {entry.streak ?? 0}
          </span>
          <span className="flex w-16 items-center gap-1.5" title="Coins">
            <Coins className="h-3.5 w-3.5 text-warning" /> {entry.coins ?? 0}
          </span>
        </div>
      )}
      <div className="w-20 text-right">
        <div className="font-display font-semibold tabular">{pointsFor(entry, period).toLocaleString()}</div>
        <div className="text-[11px] uppercase tracking-wide text-muted-foreground">pts</div>
      </div>
    </div>
  )
}

"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { LeaderboardEntry, LeaderboardResponse } from "@/lib/types"
import { leaderboardAPI } from "@/lib/realApi"
import { useToast } from "@/components/ui/use-toast"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { EmptyState, PageHeader, StatCard } from "@/components/page-header"
import { LeaderboardRow, pointsFor, type Period } from "@/components/leaderboard/leaderboard-row"
import { initials } from "@/components/user-nav"
import { cn } from "@/lib/utils"
import { Crown, RefreshCw, Search, TrendingUp, Trophy, Users } from "lucide-react"

const periods: { value: Period; label: string }[] = [
  { value: "weekly", label: "This week" },
  { value: "monthly", label: "This month" },
  { value: "all-time", label: "All time" },
]

const podiumStyle: Record<number, { ring: string; height: string; label: string }> = {
  1: { ring: "ring-amber-400/60", height: "sm:h-44", label: "text-amber-300" },
  2: { ring: "ring-zinc-300/40", height: "sm:h-36", label: "text-zinc-200" },
  3: { ring: "ring-orange-500/50", height: "sm:h-28", label: "text-orange-300" },
}

function Podium({ top, period }: { top: LeaderboardEntry[]; period: Period }) {
  // Visual order: 2nd, 1st, 3rd
  const order = [top[1], top[0], top[2]].filter(Boolean)
  return (
    <div className="grid grid-cols-3 items-end gap-3 sm:gap-6">
      {order.map((entry) => {
        const s = podiumStyle[entry.rank] ?? podiumStyle[3]
        return (
          <div key={entry.id} className="flex flex-col items-center text-center">
            <div className="relative">
              {entry.rank === 1 && <Crown className="absolute -top-6 left-1/2 h-5 w-5 -translate-x-1/2 text-amber-300" />}
              <Avatar className={cn("h-14 w-14 ring-2 sm:h-16 sm:w-16", s.ring)}>
                <AvatarFallback className="bg-secondary font-display font-semibold">{initials(entry.username)}</AvatarFallback>
              </Avatar>
            </div>
            <div className="mt-3 max-w-full truncate text-sm font-medium">{entry.username}</div>
            <div className="text-xs text-muted-foreground tabular">{pointsFor(entry, period).toLocaleString()} pts</div>
            <div
              className={cn(
                "mt-3 flex h-16 w-full items-start justify-center rounded-t-xl border border-b-0 bg-gradient-to-b from-muted to-transparent pt-3",
                s.height,
              )}
            >
              <span className={cn("font-display text-3xl font-bold", s.label)}>{entry.rank}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function LeaderboardPage() {
  const [data, setData] = useState<LeaderboardResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [period, setPeriod] = useState<Period>("all-time")
  const [limit, setLimit] = useState(50)
  const { toast } = useToast()

  const fetchLeaderboard = useCallback(async () => {
    setIsLoading(true)
    try {
      setData(await leaderboardAPI.getLeaderboard(limit, period))
    } catch (error) {
      console.error("Failed to fetch leaderboard:", error)
      setData(null)
      toast({
        variant: "destructive",
        title: "Couldn't load the leaderboard",
        description: "Check your connection and try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }, [limit, period, toast])

  useEffect(() => {
    fetchLeaderboard()
  }, [fetchLeaderboard])

  const users = useMemo(() => data?.users ?? [], [data])
  const filtered = useMemo(
    () => (searchTerm ? users.filter((u) => u.username.toLowerCase().includes(searchTerm.toLowerCase())) : users),
    [users, searchTerm],
  )
  const currentUser = users.find((u) => u.isCurrentUser)
  const showPodium = !searchTerm && filtered.length >= 3

  return (
    <div className="space-y-8">
      <PageHeader
        title="Leaderboard"
        description="See how you rank among your peers and discover top performers."
        actions={
          <div className="inline-flex rounded-lg border bg-card p-1">
            {periods.map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  period === p.value ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Learners" value={data?.stats?.totalUsers?.toLocaleString() ?? "—"} icon={Users} tone="info" />
        <StatCard
          label="Your rank"
          value={data?.currentUserRank ?? currentUser?.rank ? `#${data?.currentUserRank ?? currentUser?.rank}` : "—"}
          icon={Trophy}
          tone="primary"
        />
        <StatCard
          label="Top performer"
          value={<span className="text-2xl">{data?.stats?.topPerformer?.username ?? "—"}</span>}
          hint={data?.stats?.topPerformer ? `${data.stats.topPerformer.points.toLocaleString()} pts` : undefined}
          icon={Crown}
          tone="warning"
        />
        <StatCard
          label="Average points"
          value={data?.stats?.averagePoints != null ? Math.round(data.stats.averagePoints).toLocaleString() : "—"}
          hint={data?.stats?.weeklyGrowth != null ? `${data.stats.weeklyGrowth > 0 ? "+" : ""}${data.stats.weeklyGrowth}% this week` : undefined}
          icon={TrendingUp}
          tone="success"
        />
      </div>

      {showPodium && (
        <section className="rounded-2xl border bg-card px-4 pt-10 sm:px-10">
          <Podium top={filtered.slice(0, 3)} period={period} />
        </section>
      )}

      <section className="rounded-2xl border bg-card">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by username…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            {[10, 25, 50, 100].map((l) => (
              <Button
                key={l}
                size="sm"
                variant={limit === l ? "secondary" : "ghost"}
                onClick={() => setLimit(l)}
                className="tabular"
              >
                Top {l}
              </Button>
            ))}
          </div>
        </div>

        <div className="p-2 sm:p-3">
          {isLoading ? (
            <div className="space-y-2 p-1">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="space-y-1">
              {filtered.map((entry) => (
                <LeaderboardRow key={entry.id} entry={entry} period={period} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title={searchTerm ? "No matching learners" : data ? "No rankings yet" : "Leaderboard unavailable"}
              description={
                searchTerm
                  ? `Nobody matches “${searchTerm}”.`
                  : data
                    ? "Solve a problem to get on the board."
                    : "We couldn't reach the server."
              }
              action={
                !data && (
                  <Button variant="outline" onClick={fetchLeaderboard}>
                    <RefreshCw className="mr-2 h-4 w-4" /> Try again
                  </Button>
                )
              }
              className="m-2 border-0"
            />
          )}
        </div>
      </section>
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { format, isToday, isTomorrow } from "date-fns"
import { ArrowRight, CalendarDays, Trophy } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { CalendarEvent, DashboardStats, LeaderboardEntry } from "@/lib/types"
import { calendarAPI, dashboardAPI, leaderboardAPI } from "@/lib/realApi"
import { PersonalizedWelcomePanel } from "@/components/dashboard/personalized-welcome-panel"
import { WeeklyOverview } from "@/components/dashboard/weekly-overview"
import { PerformanceHeatmap } from "@/components/dashboard/performance-heatmap"
import { TodaysFocus } from "@/components/dashboard/todays-focus"
import { AchievementShowcase } from "@/components/dashboard/AchievementComponents"
import { LeaderboardRow } from "@/components/leaderboard/leaderboard-row"

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-primary"
    >
      {children} <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  )
}

function eventDay(date: Date) {
  if (isToday(date)) return "Today"
  if (isTomorrow(date)) return "Tomorrow"
  return format(date, "EEE d")
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarEvent[]>([])
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  const [topUsers, setTopUsers] = useState<LeaderboardEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true)
      const now = new Date()
      const nextWeek = new Date()
      nextWeek.setDate(now.getDate() + 7)

      const [eventsData, statsData, leaderboardResponse] = await Promise.all([
        calendarAPI.getEvents(now.toISOString(), nextWeek.toISOString()).catch(() => []),
        dashboardAPI.getStats().catch(() => null),
        leaderboardAPI.getLeaderboard(10, "weekly").catch(() => null),
      ])

      setUpcomingEvents(Array.isArray(eventsData) ? (eventsData as CalendarEvent[]) : [])
      setDashboardStats(statsData)
      setTopUsers(leaderboardResponse?.users ?? [])
      setIsLoading(false)
    }

    fetchDashboardData()
  }, [])

  if (!user) return null

  return (
    <div className="space-y-6">
      <PersonalizedWelcomePanel user={user} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upcoming events */}
        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4 text-info" /> This week
            </CardTitle>
            <CardLink href="/calendar">Calendar</CardLink>
          </CardHeader>
          <CardContent className="flex-1">
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : upcomingEvents.length > 0 ? (
              <ul className="space-y-2">
                {upcomingEvents.slice(0, 4).map((event) => {
                  const start = new Date(event.startTime)
                  return (
                    <li key={event.id} className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
                      <div className="w-14 shrink-0 text-center">
                        <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{eventDay(start)}</div>
                        <div className="font-mono text-xs">{format(start, "HH:mm")}</div>
                      </div>
                      <div className="min-w-0 flex-1 border-l pl-3">
                        <div className="truncate text-sm font-medium">{event.title}</div>
                        <div className="text-xs capitalize text-muted-foreground">{event.eventType.replace("_", " ")}</div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                <CalendarDays className="h-8 w-8 text-muted-foreground/50" />
                <p className="mt-3 text-sm text-muted-foreground">Nothing scheduled this week.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <AchievementShowcase user={user} />

        {/* Leaderboard */}
        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-warning" /> Top this week
            </CardTitle>
            <CardLink href="/leaderboard">Full board</CardLink>
          </CardHeader>
          <CardContent className="flex-1 px-3">
            {isLoading ? (
              <div className="space-y-2 px-3">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : topUsers.length > 0 ? (
              <div className="space-y-1">
                {topUsers.slice(0, 5).map((entry) => (
                  <LeaderboardRow key={entry.id} entry={entry} period="weekly" compact />
                ))}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                <Trophy className="h-8 w-8 text-muted-foreground/50" />
                <p className="mt-3 text-sm text-muted-foreground">No rankings yet this week.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {dashboardStats && (
        <>
          <TodaysFocus
            upcomingDeadlines={upcomingEvents}
            recommendedProblems={dashboardStats.todaysFocus?.recommendedProblems ?? []}
            activeGoals={dashboardStats.todaysFocus?.activeGoals ?? []}
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <WeeklyOverview weeklyProgress={dashboardStats.weeklyProgress} />
            <PerformanceHeatmap
              dates={dashboardStats.performanceHeatmap.dates}
              activities={dashboardStats.performanceHeatmap.activities}
            />
          </div>
        </>
      )}
    </div>
  )
}

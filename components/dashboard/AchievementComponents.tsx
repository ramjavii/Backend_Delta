"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Trophy, Target, Crown } from "lucide-react"
import { achievementsAPI } from "@/lib/realApi"
import type { Achievement, UserAchievementsResponse, User } from "@/lib/types"

// Achievement Component for Dashboard
interface AchievementShowcaseProps {
  user: User | null
}

export const AchievementShowcase: React.FC<AchievementShowcaseProps> = ({ user }) => {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [userTier, setUserTier] = useState<string>("Iron")
  const [tierColor, setTierColor] = useState<string>("#8b8b8b")
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    const fetchAchievements = async () => {
      if (!user?.id) {
        console.log("No user ID available for achievements")
        return
      }
      
      try {
        setLoading(true)
        console.log("Fetching achievements for user:", user.id)
        
        // Use the achievementsAPI instead of direct fetch
        const data = await achievementsAPI.getUserAchievements(user.id) as UserAchievementsResponse
        console.log("Received achievements data:", data)
        setAchievements(data.achievements || [])
        setUserTier(data.tier || "Iron")
        setTierColor(data.tierColor || "#8b8b8b")
      } catch (error) {
        console.error("Failed to fetch achievements:", error)
        console.log("Using fallback demo data for user:", user)
        // Fallback to demo data that matches Achievement type, using actual user stats
        const userLevel = user?.level || 1
        const userStreak = user?.streak || 0
        const userProblems = user?.totalProblemsCompleted || user?.problemsSolved || 0
        
        setAchievements([
          {
            id: "first_step",
            name: "👶 First Step",
            description: "Solve your first problem",
            icon: "👶",
            tier: "Common",
            tierColor: "#6b7280",
            requiredValue: 1,
            currentValue: userProblems,
            unlocked: userProblems >= 1,
            progress: userProblems >= 1 ? 100 : 0
          },
          {
            id: "bronze",
            name: "🥉 Bronze",
            description: "Reach level 5",
            icon: "🥉",
            tier: "Common",
            tierColor: "#cd7f32",
            requiredValue: 5,
            currentValue: userLevel,
            unlocked: userLevel >= 5,
            progress: Math.min(100, (userLevel / 5) * 100)
          },
          {
            id: "silver",
            name: "🥈 Silver",
            description: "Reach level 10",
            icon: "🥈",
            tier: "Uncommon",
            tierColor: "#c0c0c0",
            requiredValue: 10,
            currentValue: userLevel,
            unlocked: userLevel >= 10,
            progress: Math.min(100, (userLevel / 10) * 100)
          },
          {
            id: "gold",
            name: "🥇 Gold",
            description: "Reach level 15",
            icon: "🥇",
            tier: "Rare",
            tierColor: "#ffd700",
            requiredValue: 15,
            currentValue: userLevel,
            unlocked: userLevel >= 15,
            progress: Math.min(100, (userLevel / 15) * 100)
          },
          {
            id: "platinum",
            name: "🏆 Platinum",
            description: "Reach level 20",
            icon: "🏆",
            tier: "Epic",
            tierColor: "#00d4aa",
            requiredValue: 20,
            currentValue: userLevel,
            unlocked: userLevel >= 20,
            progress: Math.min(100, (userLevel / 20) * 100)
          },
          {
            id: "diamond",
            name: "💎 Diamond",
            description: "Reach level 30",
            icon: "💎",
            tier: "Epic",
            tierColor: "#b19cd9",
            requiredValue: 30,
            currentValue: userLevel,
            unlocked: userLevel >= 30,
            progress: Math.min(100, (userLevel / 30) * 100)
          },
          {
            id: "grandmaster",
            name: "👑 Grandmaster",
            description: "Reach level 50",
            icon: "👑",
            tier: "Legendary",
            tierColor: "#ff6b6b",
            requiredValue: 50,
            currentValue: userLevel,
            unlocked: userLevel >= 50,
            progress: Math.min(100, (userLevel / 50) * 100)
          },
          {
            id: "week_warrior",
            name: "📅 Week Warrior",
            description: "7 day streak",
            icon: "📅",
            tier: "Common",
            tierColor: "#6b7280",
            requiredValue: 7,
            currentValue: userStreak,
            unlocked: userStreak >= 7,
            progress: Math.min(100, (userStreak / 7) * 100)
          }
        ])
        
        // Set user tier based on level
        if (userLevel >= 50) {
          setUserTier("Grandmaster")
          setTierColor("#ff6b6b")
        } else if (userLevel >= 30) {
          setUserTier("Diamond")
          setTierColor("#b19cd9")
        } else if (userLevel >= 20) {
          setUserTier("Platinum")
          setTierColor("#00d4aa")
        } else if (userLevel >= 15) {
          setUserTier("Gold")
          setTierColor("#ffd700")
        } else if (userLevel >= 10) {
          setUserTier("Silver")
          setTierColor("#c0c0c0")
        } else if (userLevel >= 5) {
          setUserTier("Bronze")
          setTierColor("#cd7f32")
        } else {
          setUserTier("Iron")
          setTierColor("#8b8b8b")
        }
      } finally {
        setLoading(false)
      }
    }

    fetchAchievements()
  }, [user])

  const recentAchievements = achievements.filter((a) => a.unlocked).slice(0, 3)
  const nextToUnlock = achievements
    .filter((a) => !a.unlocked && a.progress > 0)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 2)

  // Older payloads put the emoji at the start of the name ("👶 First Step"); newer ones use `icon`
  const startsWithEmoji = (name: string) => name.charCodeAt(0) >= 0x2190 // symbols / emoji range
  const emoji = (a: Achievement) => a.icon || (startsWithEmoji(a.name) ? a.name.split(" ")[0] : "🏅")
  const label = (a: Achievement) => (startsWithEmoji(a.name) ? a.name.split(" ").slice(1).join(" ") : a.name)

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="relative border-b p-5">
        <div className="absolute inset-0 opacity-[0.12]" style={{ background: `linear-gradient(120deg, ${tierColor}, transparent 70%)` }} />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Current tier</p>
            <p className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold">
              <Crown className="h-5 w-5" style={{ color: tierColor }} />
              {userTier}
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground tabular">
            <div>Level {user?.level || 1}</div>
            <div>{user?.xpPoints || 0} XP</div>
          </div>
        </div>
      </div>

      <CardContent className="flex-1 space-y-5 p-5">
        {loading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : (
          <>
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-medium">
                <Trophy className="h-4 w-4 text-warning" /> Recent achievements
              </h3>
              {recentAchievements.length > 0 ? (
                <ul className="space-y-2">
                  {recentAchievements.map((achievement) => (
                    <li key={achievement.id} className="flex items-center gap-3 rounded-lg border bg-muted/40 p-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-warning/10 text-lg">
                        {emoji(achievement)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{label(achievement)}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {achievement.tier} · {achievement.description}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Solve problems to unlock your first achievement.</p>
              )}
            </div>

            {nextToUnlock.length > 0 && (
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <Target className="h-4 w-4 text-info" /> Almost there
                </h3>
                <ul className="space-y-3">
                  {nextToUnlock.map((achievement) => (
                    <li key={achievement.id}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <span>{emoji(achievement)}</span>
                          <span>{label(achievement)}</span>
                        </span>
                        <span className="text-xs text-muted-foreground tabular">{Math.round(achievement.progress)}%</span>
                      </div>
                      <Progress value={achievement.progress} className="h-1.5" />
                      <p className="mt-1 text-xs text-muted-foreground">{achievement.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

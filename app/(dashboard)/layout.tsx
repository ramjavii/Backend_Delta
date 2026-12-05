"use client"

import type React from "react"

import { useAuth } from "@/contexts/auth-context"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { MainNav } from "@/components/main-nav"
import { UserNav } from "@/components/user-nav"
import { MobileNav } from "@/components/mobile-nav"
import { Logo } from "@/components/logo"
import { Progress } from "@/components/ui/progress"
import { levelProgress } from "@/lib/utils"

function SidebarProgress() {
  const { user } = useAuth()
  if (!user) return null
  const { level, current, needed, percent } = levelProgress(user)
  return (
    <div className="rounded-xl border border-sidebar-border bg-card/60 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">Level</span>
        <span className="font-display text-xl font-semibold tabular">{level}</span>
      </div>
      <Progress value={percent} className="mt-3 h-1.5" />
      <p className="mt-2 text-xs text-muted-foreground tabular">
        {current} / {needed} XP · {user.streak ?? 0} day streak
      </p>
    </div>
  )
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isLoading, isAuthenticated, router])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 lg:flex">
        <div className="px-1 pb-8">
          <Logo href="/dashboard" />
        </div>
        <MainNav />
        <div className="mt-auto">
          <SidebarProgress />
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <MobileNav />
          <div className="lg:hidden">
            <Logo href="/dashboard" />
          </div>
          <div className="ml-auto">
            <UserNav />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
    </div>
  )
}

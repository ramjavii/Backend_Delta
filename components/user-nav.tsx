"use client"

import { useAuth } from "@/contexts/auth-context"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Coins, LogOut, Zap } from "lucide-react"

export function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase()
}

export function CoinBadge({ amount }: { amount: number }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-3 py-1 text-sm font-medium text-warning tabular">
      <Coins className="h-3.5 w-3.5" />
      <span>{amount.toLocaleString()}</span>
    </div>
  )
}

export function UserNav() {
  const { user, logout } = useAuth()

  if (!user) return null

  return (
    <div className="flex items-center gap-3">
      <div className="hidden sm:block">
        <CoinBadge amount={user.coinBalance ?? 0} />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0" aria-label="Account menu">
            <Avatar className="h-9 w-9 ring-1 ring-border">
              <AvatarFallback className="bg-secondary font-display text-xs font-semibold text-foreground">
                {initials(user.username)}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-60" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.username}</p>
              <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="flex items-center justify-between px-2 py-1.5 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Zap className="h-4 w-4 text-primary" /> Level {user.level ?? 1}
            </span>
            <span className="flex items-center gap-1.5 text-warning tabular">
              <Coins className="h-4 w-4" /> {user.coinBalance ?? 0}
            </span>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

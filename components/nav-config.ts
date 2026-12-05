import { BookOpen, Calendar, FileText, LayoutDashboard, MessageSquare, Trophy, type LucideIcon } from "lucide-react"

export interface NavItem {
  name: string
  href: string
  icon: LucideIcon
}

/** Single source of truth for the app navigation (desktop sidebar + mobile drawer). */
export const navItems: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Problems", href: "/problems", icon: BookOpen },
  { name: "Documents", href: "/exams", icon: FileText },
  { name: "Calendar", href: "/calendar", icon: Calendar },
  { name: "Forum", href: "/forum", icon: MessageSquare },
  { name: "Leaderboard", href: "/leaderboard", icon: Trophy },
]

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

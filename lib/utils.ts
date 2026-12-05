import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
// Format date to display in a readable format
export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

// Format time to display in a readable format
export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

// Format duration between two dates
export function formatDuration(start: Date, end: Date): string {
  const diffMs = end.getTime() - start.getTime()
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60))
  const diffMins = Math.round((diffMs % (1000 * 60 * 60)) / (1000 * 60))

  if (diffHrs === 0) {
    return `${diffMins} min`
  } else if (diffMins === 0) {
    return `${diffHrs} hr`
  } else {
    return `${diffHrs} hr ${diffMins} min`
  }
}
/**
 * Level progress shared by the sidebar and dashboard.
 * Each level n requires n * 100 XP; XP accumulated before the current level is subtracted.
 */
export function levelProgress(user: { level?: number; xpPoints?: number; xp?: number }) {
  const level = user.level || 1
  const xp = user.xpPoints || user.xp || 0
  const needed = level * 100
  const current = Math.min(needed, Math.max(0, xp - (level - 1) * 100))
  return { level, xp, current, needed, remaining: needed - current, percent: (current / needed) * 100 }
}

/**
 * Shared colour tokens for status / difficulty / category badges.
 * Tuned for the dark theme: translucent fills, light text, soft borders.
 */
export const tone = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  yellow: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  red: "border-red-500/30 bg-red-500/10 text-red-300",
  blue: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  purple: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  orange: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  pink: "border-pink-500/30 bg-pink-500/10 text-pink-300",
  gray: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
} as const

export function difficultyTone(difficulty?: string) {
  switch (difficulty?.toLowerCase()) {
    case "easy":
      return tone.green
    case "medium":
      return tone.yellow
    case "hard":
      return tone.red
    case "expert":
      return tone.purple
    default:
      return tone.gray
  }
}

export function categoryTone(category?: string) {
  switch (category) {
    case "exam":
      return tone.red
    case "assignment":
      return tone.blue
    case "lecture-notes":
      return tone.green
    case "study-guide":
      return tone.purple
    case "practice":
      return tone.orange
    default:
      return tone.gray
  }
}

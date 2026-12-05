import Link from "next/link"
import { cn } from "@/lib/utils"

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="DELTA home">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary font-display text-lg font-bold leading-none text-primary-foreground shadow-[0_0_24px_-4px_hsl(var(--primary)/0.7)] transition-transform group-hover:-rotate-6">
        Δ
      </span>
      <span className="font-display text-lg font-semibold tracking-[0.18em]">DELTA</span>
    </Link>
  )
}

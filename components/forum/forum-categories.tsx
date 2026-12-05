"use client"

import type { ForumCategory } from "@/lib/types"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { Layers } from "lucide-react"

interface ForumCategoriesProps {
  categories: ForumCategory[]
  selectedCategory?: number | null
  onCategorySelect?: (categoryId: number | null) => void
  isLoading?: boolean
}

/** Compact, sidebar-friendly category navigation. */
export default function ForumCategories({ categories, selectedCategory, onCategorySelect, isLoading }: ForumCategoriesProps) {
  const total = categories.reduce((sum, c) => sum + (c.postCount ?? 0), 0)

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }

  const item = (active: boolean) =>
    cn(
      "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
      active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
    )

  return (
    <nav aria-label="Forum categories" className="space-y-1">
      <button className={item(selectedCategory == null)} onClick={() => onCategorySelect?.(null)}>
        <span className="grid h-6 w-6 place-items-center rounded-md bg-muted">
          <Layers className="h-3.5 w-3.5" />
        </span>
        <span className="flex-1">All discussions</span>
        <span className="text-xs tabular">{total}</span>
      </button>
      {categories.map((category) => (
        <button
          key={category.id}
          className={item(selectedCategory === category.id)}
          onClick={() => onCategorySelect?.(category.id)}
          title={category.description}
        >
          <span
            className="grid h-6 w-6 place-items-center rounded-md text-sm"
            style={{ backgroundColor: `${category.color}26` }}
          >
            {category.icon}
          </span>
          <span className="flex-1 truncate">{category.name}</span>
          <span className="text-xs tabular">{category.postCount}</span>
        </button>
      ))}
    </nav>
  )
}

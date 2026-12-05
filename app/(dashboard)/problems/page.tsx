"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { problemsAPI } from "@/lib/realApi"
import { useAuth } from "@/contexts/auth-context"
import type { Problem } from "@/lib/types"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CreateProblemForm } from "@/components/problems/create-problem-form"
import { EmptyState, PageHeader } from "@/components/page-header"
import { difficultyTone } from "@/lib/tones"
import { cn } from "@/lib/utils"
import { BookOpen, ChevronRight, Clock, Plus, Search, X } from "lucide-react"

const difficulties = ["all", "easy", "medium", "hard", "expert"] as const

export default function ProblemsPage() {
  const [problems, setProblems] = useState<Problem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [difficulty, setDifficulty] = useState<(typeof difficulties)[number]>("all")
  const [topic, setTopic] = useState("all")
  const [createOpen, setCreateOpen] = useState(false)
  const { user } = useAuth()
  // Problem creation is restricted to teachers by the API
  const canCreate = user?.role === "teacher" || user?.role === "admin"

  const fetchProblems = async () => {
    setIsLoading(true)
    setLoadFailed(false)
    try {
      const data = await problemsAPI.getProblems()
      setProblems(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error("Failed to fetch problems:", error)
      setLoadFailed(true)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchProblems()
  }, [])

  const topics = useMemo(() => Array.from(new Set(problems.map((p) => p.topic))).sort(), [problems])

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase()
    return problems.filter(
      (p) =>
        (!q || p.title.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)) &&
        (difficulty === "all" || p.difficulty === difficulty) &&
        (topic === "all" || p.topic === topic),
    )
  }, [problems, searchTerm, difficulty, topic])

  const hasFilters = searchTerm || difficulty !== "all" || topic !== "all"

  return (
    <div className="space-y-8">
      <PageHeader
        title="Problems"
        description="Sharpen your skills one problem at a time. Earn XP and coins for every problem you solve."
        actions={
          canCreate && (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New problem
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create a problem</DialogTitle>
                  <DialogDescription>Fill in the form to add a new math problem to the bank.</DialogDescription>
                </DialogHeader>
                <CreateProblemForm
                  onSuccess={() => {
                    setCreateOpen(false)
                    fetchProblems()
                  }}
                />
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="rounded-2xl border bg-card">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search problems…"
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border bg-background p-1">
              {difficulties.map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={cn(
                    "rounded-md px-3 py-1 text-sm capitalize transition-colors",
                    difficulty === d ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
            <Select value={topic} onValueChange={setTopic}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Topic" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All topics</SelectItem>
                {topics.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm("")
                  setDifficulty("all")
                  setTopic("all")
                }}
              >
                <X className="mr-1 h-4 w-4" /> Clear
              </Button>
            )}
          </div>
        </div>

        <div className="px-4 py-2 text-xs text-muted-foreground tabular">
          {isLoading ? "Loading…" : `${filtered.length} of ${problems.length} problems`}
        </div>

        <div className="px-2 pb-2">
          {isLoading ? (
            <div className="space-y-2 p-2">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <ul className="divide-y">
              {filtered.map((problem) => (
                <li key={problem.id}>
                  <Link
                    href={`/problems/${problem.id}`}
                    className="group flex items-center gap-4 rounded-lg px-3 py-3.5 transition-colors hover:bg-muted/50"
                  >
                    <span className="hidden w-10 font-mono text-xs text-muted-foreground sm:block">#{problem.id}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-medium transition-colors group-hover:text-primary">
                        {problem.title}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{problem.topic}</span>
                        {problem.estimatedTime ? (
                          <span className="hidden items-center gap-1 sm:flex">
                            · <Clock className="h-3 w-3" /> {problem.estimatedTime} min
                          </span>
                        ) : null}
                      </p>
                    </div>
                    <Badge variant="outline" className={cn("capitalize", difficultyTone(problem.difficulty))}>
                      {problem.difficulty}
                    </Badge>
                    <span className="w-16 text-right font-mono text-sm text-muted-foreground">
                      {problem.pointValue} pts
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={BookOpen}
              title={loadFailed ? "Couldn't load problems" : hasFilters ? "No matching problems" : "No problems yet"}
              description={
                loadFailed
                  ? "The server didn't respond. Check your connection and try again."
                  : hasFilters
                    ? "Try a different search or clear the filters."
                    : canCreate
                      ? "Create the first problem to get things started."
                      : "Your teachers haven't published any problems yet."
              }
              action={
                loadFailed ? (
                  <Button variant="outline" onClick={fetchProblems}>
                    Try again
                  </Button>
                ) : undefined
              }
              className="m-2 border-0"
            />
          )}
        </div>
      </div>
    </div>
  )
}

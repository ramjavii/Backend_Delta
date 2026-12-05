"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { problemsAPI } from "@/lib/realApi"
import type { Problem, SubmitAnswerResponse } from "@/lib/types"
import { useToast } from "@/components/ui/use-toast"
import { useAuth } from "@/contexts/auth-context"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/page-header"
import { difficultyTone } from "@/lib/tones"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, ArrowRight, BookOpen, Clock, CheckCircle, XCircle, Trophy, Coins, Zap } from "lucide-react"
import Link from "next/link"

export default function ProblemDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const problemId = Number(id)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedAnswer, setSelectedAnswer] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)
  const [submitResult, setSubmitResult] = useState<SubmitAnswerResponse | null>(null)
  const { toast } = useToast()
  const { refreshUser } = useAuth()

  const handleTimeUp = useCallback(() => {
    toast({
      variant: "destructive",
      title: "Time's Up!",
      description: "The time limit for this problem has been reached.",
    })
    setIsCompleted(true)
    setShowExplanation(true)
  }, [toast])

  // Timer effect
  useEffect(() => {
    if (timeRemaining !== null && timeRemaining > 0 && !isCompleted) {
      const timer = setTimeout(() => {
        setTimeRemaining(timeRemaining - 1)
      }, 1000)
      return () => clearTimeout(timer)
    } else if (timeRemaining === 0 && !isCompleted) {
      handleTimeUp()
    }
  }, [timeRemaining, isCompleted, handleTimeUp])

  // Fetch problem data
  useEffect(() => {
    const fetchProblem = async () => {
      setIsLoading(true)
      try {
        const foundProblem = await problemsAPI.getProblem(problemId)
        setProblem(foundProblem)
        
        // Initialize timer if the problem has a time limit
        // timeLimit is stored in minutes; the countdown runs in seconds
        if (foundProblem.timeLimit) {
          setTimeRemaining(foundProblem.timeLimit * 60)
        }
      } catch (error) {
        console.error("Failed to fetch problem:", error)
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load the problem. Please try again.",
        })
        router.push('/problems')
      } finally {
        setIsLoading(false)
      }
    }

    if (problemId) {
      fetchProblem()
    }
  }, [problemId, toast, router])

  const handleSubmitAnswer = async () => {
    if (!selectedAnswer.trim()) {
      toast({
        variant: "destructive",
        title: "No Answer Selected",
        description: "Please select an answer before submitting.",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const response = await problemsAPI.submitAnswer(problemId, selectedAnswer)
      setSubmitResult(response)
      setIsCompleted(true)
      setShowExplanation(true)

      // Refresh user data to update coin balance and XP
      await refreshUser()

      if (response.correct) {
        toast({
          title: "Correct! 🎉",
          description: response.alreadySolved
            ? "You've already solved this one, so no extra rewards this time."
            : `Great job! You earned ${response.xpEarned || 0} XP and ${response.coinsEarned || 0} coins.`,
        })
      } else {
        toast({
          variant: "destructive",
          title: "Incorrect",
          description: response.explanation || "That's not the correct answer. Try reviewing the explanation!",
        })
      }
    } catch (error) {
      console.error("Failed to submit answer:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to submit your answer. Please try again.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const choices =
    problem?.type === "true_false" && !problem.choices?.length ? ["True", "False"] : (problem?.choices ?? [])
  const isChoice = choices.length > 0

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-96" />
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }

  if (!problem) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Problem not found"
        description="The problem you're looking for doesn't exist or couldn't be loaded."
        action={
          <Button asChild>
            <Link href="/problems">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to problems
            </Link>
          </Button>
        }
      />
    )
  }

  const totalSeconds = (problem.timeLimit ?? 0) * 60
  const lowTime = timeRemaining !== null && timeRemaining <= 60

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link href="/problems">
          <ArrowLeft className="mr-2 h-4 w-4" />
          All problems
        </Link>
      </Button>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main column */}
        <div className="space-y-6">
          <section className="rounded-2xl border bg-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={cn("capitalize", difficultyTone(problem.difficulty))}>
                {problem.difficulty}
              </Badge>
              <Badge variant="secondary" className="font-normal capitalize">
                {problem.topic}
              </Badge>
              <span className="ml-auto font-mono text-xs text-muted-foreground">#{problem.id}</span>
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{problem.title}</h1>
            <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-foreground/85">{problem.description}</p>
          </section>

          <section className="rounded-2xl border bg-card p-6 sm:p-8">
            {!isCompleted ? (
              <div className="space-y-5">
                <h2 className="font-display text-lg font-semibold">Your answer</h2>
                {isChoice ? (
                  <RadioGroup value={selectedAnswer} onValueChange={setSelectedAnswer} className="grid gap-2 sm:grid-cols-2">
                    {choices.map((choice, index) => (
                      <Label
                        key={index}
                        htmlFor={`choice-${index}`}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-lg border p-4 font-normal transition-colors hover:border-foreground/30",
                          selectedAnswer === choice && "border-primary bg-primary/10",
                        )}
                      >
                        <RadioGroupItem value={choice} id={`choice-${index}`} />
                        <span className="font-mono text-xs text-muted-foreground">{String.fromCharCode(65 + index)}</span>
                        <span className="flex-1">{choice}</span>
                      </Label>
                    ))}
                  </RadioGroup>
                ) : (
                  <Textarea
                    id="answer"
                    placeholder="Type your answer…"
                    value={selectedAnswer}
                    onChange={(e) => setSelectedAnswer(e.target.value)}
                    className="min-h-28 font-mono"
                  />
                )}
                <Button
                  onClick={handleSubmitAnswer}
                  disabled={isSubmitting || !selectedAnswer.trim()}
                  className="w-full sm:w-auto"
                  size="lg"
                >
                  {isSubmitting ? "Submitting…" : "Submit answer"}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {submitResult ? (
                  <div
                    className={cn(
                      "flex items-center gap-4 rounded-xl border p-5",
                      submitResult.correct ? "border-success/30 bg-success/10" : "border-destructive/30 bg-destructive/10",
                    )}
                  >
                    {submitResult.correct ? (
                      <CheckCircle className="h-8 w-8 shrink-0 text-success" />
                    ) : (
                      <XCircle className="h-8 w-8 shrink-0 text-destructive" />
                    )}
                    <div className="flex-1">
                      <div className="font-display text-lg font-semibold">
                        {submitResult.correct ? "Correct!" : "Not quite"}
                      </div>
                      <div className="text-sm text-muted-foreground">{submitResult.message}</div>
                    </div>
                    {submitResult.correct && (
                      <div className="flex items-center gap-1.5 text-sm font-medium text-warning">
                        <Coins className="h-4 w-4" />+{submitResult.coinsEarned || 0}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 p-5">
                    <Clock className="h-6 w-6 text-warning" />
                    <div className="font-medium">Time&apos;s up for this one.</div>
                  </div>
                )}

                {problem.correctAnswer && (
                  <div className="rounded-xl border bg-muted/40 p-5">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">Correct answer</div>
                    <div className="mt-1 font-mono text-lg">{problem.correctAnswer}</div>
                  </div>
                )}

                {showExplanation && problem.explanation && (
                  <div className="rounded-xl border bg-muted/40 p-5">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">Explanation</div>
                    <p className="mt-2 leading-relaxed">{problem.explanation}</p>
                  </div>
                )}

                <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                  <Button asChild variant="outline" className="flex-1">
                    <Link href="/problems">Back to problems</Link>
                  </Button>
                  <Button onClick={() => router.push(`/problems/${problemId + 1}`)} className="flex-1">
                    Next problem <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          {timeRemaining !== null && !isCompleted && (
            <div
              className={cn(
                "rounded-2xl border p-5",
                lowTime ? "border-destructive/40 bg-destructive/10" : "bg-card",
              )}
            >
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Time remaining
                </span>
              </div>
              <div className={cn("mt-2 font-mono text-4xl font-semibold tabular", lowTime && "text-destructive")}>
                {formatTime(timeRemaining)}
              </div>
              {totalSeconds > 0 && <Progress value={(timeRemaining / totalSeconds) * 100} className="mt-4 h-1.5" />}
            </div>
          )}

          <div className="rounded-2xl border bg-card p-5">
            <h3 className="text-sm font-medium">Rewards</h3>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Points</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-display text-xl font-semibold tabular">
                  <Trophy className="h-4 w-4 text-warning" /> {problem.pointValue}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">XP</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-display text-xl font-semibold tabular">
                  <Zap className="h-4 w-4 text-primary" /> {problem.xpValue ?? "—"}
                </dd>
              </div>
              {problem.estimatedTime ? (
                <div>
                  <dt className="text-muted-foreground">Est. time</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold tabular">{problem.estimatedTime} min</dd>
                </div>
              ) : null}
              {problem.timeLimit ? (
                <div>
                  <dt className="text-muted-foreground">Time limit</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold tabular">{problem.timeLimit} min</dd>
                </div>
              ) : null}
            </dl>
          </div>

          {(problem.concepts?.length || problem.tags?.length) ? (
            <div className="rounded-2xl border bg-card p-5">
              <h3 className="text-sm font-medium">Concepts</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[...(problem.concepts ?? []), ...(problem.tags ?? [])].map((c) => (
                  <Badge key={c} variant="secondary" className="font-normal">
                    {c}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  )
}

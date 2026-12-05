"use client"

import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { format, formatDistanceToNow, parseISO } from "date-fns"
import { forumAPI } from "@/lib/realApi"
import type { Comment, ForumPost } from "@/lib/types"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import { EmptyState } from "@/components/page-header"
import { initials } from "@/components/user-nav"
import { tone } from "@/lib/tones"
import { cn } from "@/lib/utils"
import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle, Eye, Lock, MessageSquare, Send } from "lucide-react"

const safeDate = (iso: string, fmt?: string) => {
  try {
    const d = parseISO(iso)
    return fmt ? format(d, fmt) : formatDistanceToNow(d, { addSuffix: true })
  } catch {
    return ""
  }
}

function BackLink() {
  return (
    <Link
      href="/forum"
      className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" />
      Back to forum
    </Link>
  )
}

export default function PostDetailPage() {
  const { id } = useParams()
  const postId = Number(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const [post, setPost] = useState<ForumPost | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!postId) return
    const load = async () => {
      setIsLoading(true)
      try {
        const [postData, commentsData] = await Promise.all([forumAPI.getPost(postId), forumAPI.getComments(postId)])
        setPost(postData)
        setComments(Array.isArray(commentsData) ? commentsData : [])
      } catch (error) {
        console.error("Failed to fetch post data:", error)
        setPost(null)
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [postId])

  const vote = async (voteType: "up" | "down") => {
    if (!post) return
    try {
      const result = await forumAPI.votePost(post.id, voteType)
      setPost({
        ...post,
        votesUp: result.newVoteCount.up,
        votesDown: result.newVoteCount.down,
        userVote: result.userVote !== undefined ? result.userVote : post.userVote === voteType ? null : voteType,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Couldn't register your vote",
        description: error instanceof Error ? error.message : "Please try again.",
      })
    }
  }

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setIsSubmitting(true)
    try {
      await forumAPI.createComment(postId, newComment.trim())
      setComments(await forumAPI.getComments(postId))
      setNewComment("")
      toast({ title: "Reply posted" })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Couldn't post your reply",
        description: error instanceof Error ? error.message : "Please try again.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <BackLink />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <BackLink />
        <EmptyState
          icon={MessageSquare}
          title="Post not found"
          description="It may have been removed, or the link is wrong."
          action={
            <Button asChild variant="outline">
              <Link href="/forum">Browse discussions</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const score = post.votesUp - post.votesDown

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <BackLink />

      <article className="flex gap-4 rounded-2xl border bg-card p-5 sm:gap-6 sm:p-7">
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => vote("up")}
            aria-label="Upvote"
            aria-pressed={post.userVote === "up"}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              post.userVote === "up" && "bg-success/10 text-success",
            )}
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <span className="font-display text-lg font-semibold tabular">{score}</span>
          <button
            onClick={() => vote("down")}
            aria-label="Downvote"
            aria-pressed={post.userVote === "down"}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              post.userVote === "down" && "bg-destructive/10 text-destructive",
            )}
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {post.categoryName && (
              <span
                className="rounded-full px-2 py-0.5 font-medium"
                style={{ backgroundColor: `${post.categoryColor}26`, color: post.categoryColor }}
              >
                {post.categoryName}
              </span>
            )}
            {post.isAnswered && (
              <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5", tone.green)}>
                <CheckCircle className="h-3 w-3" /> Answered
              </span>
            )}
            {post.isLocked && (
              <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5", tone.red)}>
                <Lock className="h-3 w-3" /> Locked
              </span>
            )}
          </div>

          <h1 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
            {post.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-secondary text-[10px] font-semibold text-foreground">
                {initials(post.authorName)}
              </span>
              <span className="text-foreground">{post.authorName}</span>
            </span>
            <span title={safeDate(post.createdAt, "PPpp")}>{safeDate(post.createdAt)}</span>
            <span className="flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5" /> {post.views}
            </span>
          </div>

          <div className="mt-6 whitespace-pre-wrap text-[15px] leading-7 text-foreground/90">{post.content}</div>

          {post.tags?.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span key={tag} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <MessageSquare className="h-5 w-5 text-muted-foreground" />
          {comments.length} {comments.length === 1 ? "reply" : "replies"}
        </h2>

        {comments.length > 0 ? (
          <ol className="space-y-3">
            {comments.map((comment) => {
              const isStaff = comment.authorRole === "teacher" || comment.authorRole === "admin"
              const isAuthor = comment.authorId === post.authorId
              return (
                <li
                  key={comment.id}
                  className={cn(
                    "flex gap-4 rounded-xl border bg-card p-4 sm:p-5",
                    comment.isAcceptedAnswer && "border-success/40",
                  )}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold">
                    {initials(comment.authorName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{comment.authorName}</span>
                      {isStaff && (
                        <span className={cn("rounded-full border px-1.5 py-px text-[10px] font-medium uppercase", tone.blue)}>
                          Teacher
                        </span>
                      )}
                      {isAuthor && (
                        <span className="rounded-full border px-1.5 py-px text-[10px] font-medium uppercase text-muted-foreground">
                          Author
                        </span>
                      )}
                      {comment.isAcceptedAnswer && (
                        <span className={cn("inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[10px]", tone.green)}>
                          <CheckCircle className="h-3 w-3" /> Accepted
                        </span>
                      )}
                      <span
                        className="ml-auto text-xs text-muted-foreground"
                        title={safeDate(comment.createdAt, "PPpp")}
                      >
                        {safeDate(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-foreground/90">{comment.content}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <EmptyState
            icon={MessageSquare}
            title="No replies yet"
            description="Be the first to help out."
            className="py-10"
          />
        )}

        {post.isLocked ? (
          <p className="rounded-xl border bg-card p-4 text-center text-sm text-muted-foreground">
            This discussion is locked. New replies are disabled.
          </p>
        ) : (
          <form onSubmit={handleSubmitComment} className="rounded-xl border bg-card p-4">
            <div className="flex gap-4">
              <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary sm:grid">
                {initials(user?.username ?? "You")}
              </span>
              <div className="flex-1 space-y-3">
                <Textarea
                  placeholder="Write a reply…"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[110px] resize-y bg-background"
                  disabled={isSubmitting}
                />
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">Be kind and explain your reasoning.</p>
                  <Button type="submit" disabled={isSubmitting || !newComment.trim()}>
                    <Send className="mr-2 h-4 w-4" />
                    {isSubmitting ? "Posting…" : "Reply"}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { forumAPI } from "@/lib/realApi"
import type { ForumPost } from "@/lib/types"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/page-header"
import { tone } from "@/lib/tones"
import { cn } from "@/lib/utils"
import { ArrowUp, ArrowDown, MessageSquare, Eye, CheckCircle, Pin, Lock, Clock, User } from "lucide-react"
import Link from "next/link"
import { parseISO, formatDistanceToNow } from "date-fns"
import { useToast } from "@/components/ui/use-toast"

interface ForumPostListProps {
  categoryId?: number
  searchQuery?: string
}

type SortOption = 'recent' | 'popular' | 'answered' | 'unanswered'

export default function ForumPostList({ categoryId, searchQuery }: ForumPostListProps) {
  const [posts, setPosts] = useState<ForumPost[]>([])
  const [filteredPosts, setFilteredPosts] = useState<ForumPost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const { toast } = useToast()

  useEffect(() => {
    const fetchPosts = async () => {
      setIsLoading(true)
      try {
        const data = await forumAPI.getPosts({ 
          categoryId, 
          sortBy,
          limit: 50 
        })
        setPosts(data?.posts ?? [])
      } catch (error) {
        console.error("Failed to fetch posts:", error)
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load posts. Please try again.",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchPosts()
  }, [categoryId, sortBy, toast])

  useEffect(() => {
    // Filter posts based on search query
    let filtered = posts
    
    if (searchQuery && searchQuery.trim()) {
      filtered = posts.filter(post =>
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    }

    setFilteredPosts(filtered)
  }, [posts, searchQuery])

  const handleVote = async (postId: number, voteType: "up" | "down") => {
    try {
      // Voting the same way again removes the vote; the server handles the toggle
      const result = await forumAPI.votePost(postId, voteType)
      if (result.success) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  votesUp: result.newVoteCount.up,
                  votesDown: result.newVoteCount.down,
                  userVote: result.userVote !== undefined ? result.userVote : p.userVote === voteType ? null : voteType,
                }
              : p,
          ),
        )
      }
    } catch (error) {
      console.error("Failed to vote:", error)
      toast({
        variant: "destructive",
        title: "Couldn't register your vote",
        description: error instanceof Error ? error.message : "Please try again.",
      })
    }
  }

  const getPostStatus = (post: ForumPost) => {
    const badges = []
    
    if (post.isSticky) {
      badges.push(
        <Badge key="sticky" variant="outline" className={tone.yellow}>
          <Pin className="h-3 w-3 mr-1" />
          Pinned
        </Badge>
      )
    }
    
    if (post.isLocked) {
      badges.push(
        <Badge key="locked" variant="outline" className={tone.red}>
          <Lock className="h-3 w-3 mr-1" />
          Locked
        </Badge>
      )
    }
    
    if (post.isAnswered) {
      badges.push(
        <Badge key="answered" variant="outline" className={tone.green}>
          <CheckCircle className="h-3 w-3 mr-1" />
          Answered
        </Badge>
      )
    }
    
    return badges
  }

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: "recent", label: "Recent" },
    { value: "popular", label: "Popular" },
    { value: "answered", label: "Answered" },
    { value: "unanswered", label: "Unanswered" },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {isLoading ? "Loading…" : `${filteredPosts.length} post${filteredPosts.length !== 1 ? "s" : ""}`}
          {searchQuery && !isLoading && ` matching “${searchQuery}”`}
        </p>
        <div className="inline-flex rounded-lg border bg-card p-1">
          {sortOptions.map((o) => (
            <button
              key={o.value}
              onClick={() => setSortBy(o.value)}
              className={cn(
                "rounded-md px-3 py-1 text-sm transition-colors",
                sortBy === o.value ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No posts found"
          description={searchQuery ? `Nothing matches “${searchQuery}”.` : "Be the first to start a discussion here."}
        />
      ) : (
        <ul className="space-y-3">
          {filteredPosts.map((post) => (
            <li key={post.id} className="flex gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/20 sm:p-5">
              {/* Votes */}
              <div className="flex flex-col items-center gap-0.5">
                <button
                  onClick={() => handleVote(post.id, "up")}
                  aria-label="Upvote"
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    post.userVote === "up" && "bg-success/10 text-success",
                  )}
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <span className="font-display text-sm font-semibold tabular">{post.votesUp - post.votesDown}</span>
                <button
                  onClick={() => handleVote(post.id, "down")}
                  aria-label="Downvote"
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    post.userVote === "down" && "bg-destructive/10 text-destructive",
                  )}
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className="rounded-full px-2 py-0.5 font-medium"
                    style={{ backgroundColor: `${post.categoryColor}26`, color: post.categoryColor }}
                  >
                    {post.categoryName}
                  </span>
                  {getPostStatus(post)}
                </div>
                <Link href={`/forum/${post.id}`} className="group">
                  <h3 className="mt-2 font-display text-lg font-semibold leading-snug transition-colors group-hover:text-primary">
                    {post.title}
                  </h3>
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.content}</p>

                {post.tags?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {post.tags.map((tag) => (
                      <span key={tag} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    {post.authorName}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDistanceToNow(parseISO(post.createdAt), { addSuffix: true })}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                    {post.commentCount}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" />
                    {post.views}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

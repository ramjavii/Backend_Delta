"use client"

import { useEffect, useState } from "react"
import { forumAPI } from "@/lib/realApi"
import type { ForumCategory, ForumStats } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import ForumCategories from "@/components/forum/forum-categories"
import ForumPostList from "@/components/forum/forum-post-list"
import CreatePostForm from "@/components/forum/create-post-form"
import { PageHeader } from "@/components/page-header"
import { MessageSquare, MessagesSquare, Plus, Search, Users } from "lucide-react"

export default function ForumPage() {
  const [categories, setCategories] = useState<ForumCategory[]>([])
  const [stats, setStats] = useState<ForumStats | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  // Bumped after a new post so the list re-fetches
  const [refreshKey, setRefreshKey] = useState(0)
  const { toast } = useToast()

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true)
      const [categoriesData, statsData] = await Promise.all([
        forumAPI.getCategories().catch(() => null),
        forumAPI.getForumStats().catch(() => null),
      ])
      setCategories(Array.isArray(categoriesData) ? categoriesData : [])
      setStats((statsData as ForumStats) ?? null)
      setIsLoading(false)
    }
    loadInitialData()
  }, [])

  const handlePostCreated = () => {
    setIsCreateDialogOpen(false)
    setRefreshKey((k) => k + 1)
    toast({ title: "Post published", description: "Your post is now live in the forum." })
  }

  const selectedCategoryData = categories.find((cat) => cat.id === selectedCategory)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Forum"
        description="Ask questions, share approaches and help each other learn."
        actions={
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New post
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
              <DialogHeader>
                <DialogTitle>Start a discussion</DialogTitle>
              </DialogHeader>
              <CreatePostForm onPostCreated={handlePostCreated} defaultCategoryId={selectedCategory || undefined} />
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search posts…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div>
            <h2 className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">Categories</h2>
            <ForumCategories
              categories={categories}
              selectedCategory={selectedCategory}
              onCategorySelect={setSelectedCategory}
              isLoading={isLoading}
            />
          </div>

          {stats && (
            <div className="grid grid-cols-3 gap-2 rounded-xl border bg-card p-3 text-center lg:grid-cols-1 lg:text-left">
              {[
                { label: "Posts", value: stats.totalPosts, icon: MessageSquare },
                { label: "Replies", value: stats.totalComments, icon: MessagesSquare },
                { label: "Active members", value: stats.activeUsers, icon: Users },
              ].map((s) => (
                <div key={s.label} className="flex flex-col items-center gap-1 rounded-lg p-2 lg:flex-row lg:gap-3">
                  <s.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground lg:flex-1">{s.label}</span>
                  <span className="font-display font-semibold tabular">{s.value ?? 0}</span>
                </div>
              ))}
            </div>
          )}
        </aside>

        <section className="min-w-0 space-y-4">
          {selectedCategoryData && (
            <div className="flex items-center gap-3 rounded-xl border bg-card p-4">
              <span
                className="grid h-10 w-10 place-items-center rounded-lg text-xl"
                style={{ backgroundColor: `${selectedCategoryData.color}26` }}
              >
                {selectedCategoryData.icon}
              </span>
              <div className="flex-1">
                <div className="font-display font-semibold">{selectedCategoryData.name}</div>
                <div className="text-sm text-muted-foreground">{selectedCategoryData.description}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedCategory(null)}>
                Clear
              </Button>
            </div>
          )}

          <ForumPostList key={refreshKey} categoryId={selectedCategory || undefined} searchQuery={searchQuery} />
        </section>
      </div>
    </div>
  )
}

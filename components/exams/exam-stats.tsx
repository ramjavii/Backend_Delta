"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { PDFDocumentStats } from "@/lib/types"
import { Download, Eye, Star } from "lucide-react"

export function ExamStatsComponent({ stats }: { stats: PDFDocumentStats }) {
  const categories = stats.categoryBreakdown ?? []
  const subjects = stats.subjectBreakdown ?? []
  const top = stats.topDocuments ?? []
  const maxCategory = Math.max(1, ...categories.map((c) => c.documentsCount))

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">By category</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {categories.length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
          {categories.map((c) => (
            <div key={c.category}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="capitalize">{c.category.replace("-", " ")}</span>
                <span className="text-muted-foreground tabular">{c.documentsCount} docs</span>
              </div>
              <Progress value={(c.documentsCount / maxCategory) * 100} className="h-1.5" />
              <div className="mt-1 flex gap-4 text-xs text-muted-foreground tabular">
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {c.totalViews}
                </span>
                <span className="flex items-center gap-1">
                  <Download className="h-3 w-3" /> {c.totalDownloads}
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">By subject</CardTitle>
        </CardHeader>
        <CardContent>
          {subjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <ul className="divide-y">
              {subjects.map((s) => (
                <li key={s.subject} className="flex items-center justify-between py-3 text-sm">
                  <span className="font-medium">{s.subject}</span>
                  <span className="flex items-center gap-4 text-muted-foreground tabular">
                    <span>{s.documentsCount} docs</span>
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {s.totalViews}
                    </span>
                    <span className="flex items-center gap-1 text-warning">
                      <Star className="h-3.5 w-3.5 fill-current" /> {s.averageRating.toFixed(1)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Most popular</CardTitle>
        </CardHeader>
        <CardContent>
          {top.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <ol className="divide-y">
              {top.map((d, i) => (
                <li key={d.id} className="flex items-center gap-4 py-3 text-sm">
                  <span className="w-6 font-display text-lg font-semibold text-muted-foreground tabular">{i + 1}</span>
                  <span className="flex-1 truncate font-medium">{d.title}</span>
                  <span className="hidden items-center gap-4 text-muted-foreground tabular sm:flex">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {d.views}
                    </span>
                    <span className="flex items-center gap-1">
                      <Download className="h-3.5 w-3.5" /> {d.downloads}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-warning tabular">
                    <Star className="h-3.5 w-3.5 fill-current" /> {d.rating.toFixed(1)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

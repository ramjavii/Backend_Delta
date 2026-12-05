"use client"

import { useEffect, useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { mockExamAPI } from "@/lib/realApi"
import type { PDFDocument, PDFDocumentStats } from "@/lib/types"
import { ExamGrid } from "@/components/exams/exam-grid"
import { ExamStatsComponent } from "@/components/exams/exam-stats"
import { UploadDocumentForm } from "@/components/exams/upload-document-form"
import { PageHeader, StatCard } from "@/components/page-header"
import { cn } from "@/lib/utils"
import { BookOpen, Download, Eye, Search, Star } from "lucide-react"

const tabs = [
  { value: "all", label: "All" },
  { value: "exam", label: "Exams" },
  { value: "assignment", label: "Assignments" },
  { value: "lecture-notes", label: "Lecture notes" },
  { value: "study-guide", label: "Study guides" },
  { value: "reference", label: "Reference" },
  { value: "practice", label: "Practice" },
  { value: "stats", label: "Statistics" },
]

export default function ExamsPage() {
  const [documents, setDocuments] = useState<PDFDocument[]>([])
  const [stats, setStats] = useState<PDFDocumentStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  const loadStats = async () => {
    try {
      setStats(await mockExamAPI.getStats())
    } catch (error) {
      console.error("Failed to load stats:", error)
    }
  }

  useEffect(() => {
    const loadDocuments = async () => {
      try {
        setLoading(true)
        const data = await mockExamAPI.getExams()
        setDocuments(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error("Failed to load documents:", error)
      } finally {
        setLoading(false)
      }
    }
    loadDocuments()
    loadStats()
  }, [])

  const handleDocumentUploaded = (newDocument: PDFDocument) => {
    setDocuments((prev) => [newDocument, ...prev])
    loadStats()
  }

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.toLowerCase()
    return documents.filter((doc) => {
      const matchesSearch =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.subject?.toLowerCase().includes(q) ||
        doc.description?.toLowerCase().includes(q) ||
        doc.topics?.some((t) => t.toLowerCase().includes(q))
      const matchesTab = activeTab === "all" || doc.category === activeTab
      return matchesSearch && matchesTab
    })
  }, [documents, searchQuery, activeTab])

  const countFor = (tab: string) => (tab === "all" ? documents.length : documents.filter((d) => d.category === tab).length)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Documents"
        description="Past exams, assignments, lecture notes and study material — read online or download."
        actions={<UploadDocumentForm onDocumentUploaded={handleDocumentUploaded} />}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Documents" value={stats?.totalDocuments ?? documents.length} icon={BookOpen} tone="info" />
        <StatCard label="Views" value={(stats?.totalViews ?? 0).toLocaleString()} icon={Eye} tone="primary" />
        <StatCard label="Downloads" value={(stats?.totalDownloads ?? 0).toLocaleString()} icon={Download} tone="success" />
        <StatCard
          label="Avg. rating"
          value={stats?.averageRating ? stats.averageRating.toFixed(1) : "—"}
          icon={Star}
          tone="warning"
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-col-reverse gap-3">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {tabs.map((t) => (
              <button
                key={t.value}
                onClick={() => setActiveTab(t.value)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                  activeTab === t.value
                    ? "border-foreground/20 bg-secondary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
                {t.value !== "stats" && (
                  <span className="text-xs text-muted-foreground tabular">{countFor(t.value)}</span>
                )}
              </button>
            ))}
          </div>
          {activeTab !== "stats" && (
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search title, subject or topic…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          )}
        </div>

        {activeTab === "stats" ? (
          stats ? (
            <ExamStatsComponent stats={stats} />
          ) : (
            <p className="text-sm text-muted-foreground">Statistics are unavailable right now.</p>
          )
        ) : (
          <ExamGrid exams={filteredDocuments} loading={loading} />
        )}
      </div>
    </div>
  )
}

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { PDFDocument } from "@/lib/types"
import { difficultyTone, categoryTone } from "@/lib/tones"
import { EmptyState } from "@/components/page-header"
import { FileText, Download, Eye, AlertCircle, CheckCircle2, Target, Star, BookOpen, File } from "lucide-react"

interface ExamGridProps {
  exams: PDFDocument[]
  loading: boolean
}

export function ExamGrid({ exams, loading }: ExamGridProps) {
  const router = useRouter()
  const [downloadingDoc, setDownloadingDoc] = useState<number | null>(null)

  const handleDownloadPDF = async (document: PDFDocument) => {
    setDownloadingDoc(document.id)
    try {
      // Convert base64 to blob and download
      const byteCharacters = atob(document.pdfContent)
      const byteNumbers = new Array(byteCharacters.length)
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      const byteArray = new Uint8Array(byteNumbers)
      const blob = new Blob([byteArray], { type: "application/pdf" })

      const url = window.URL.createObjectURL(blob)
      const link = window.document.createElement("a")
      link.href = url
      link.download = document.fileName
      window.document.body.appendChild(link)
      link.click()
      window.document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Failed to download PDF:", error)
    } finally {
      setDownloadingDoc(null)
    }
  }

  const handleViewDocument = (documentId: number) => {
    router.push(`/exams/${documentId}/view`)
  }

  const getDifficultyColor = difficultyTone

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "exam":
        return <Target className="h-4 w-4" />
      case "assignment":
        return <FileText className="h-4 w-4" />
      case "lecture-notes":
        return <BookOpen className="h-4 w-4" />
      case "study-guide":
        return <CheckCircle2 className="h-4 w-4" />
      case "reference":
        return <File className="h-4 w-4" />
      case "practice":
        return <Target className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getCategoryColor = categoryTone

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="h-80">
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-6 w-20" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <div className="flex gap-2 pt-4">
                <Skeleton className="h-9 flex-1" />
                <Skeleton className="h-9 flex-1" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (exams.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No documents found"
        description="Try a different category or search term, or upload the first one."
      />
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {exams.map((document) => (
        <Card
          key={document.id}
          className="group flex flex-col transition-colors hover:border-foreground/20"
        >
          <CardHeader className="space-y-3 pb-3">
            <div className="flex items-start gap-3">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border ${getCategoryColor(document.category)}`}>
                {getCategoryIcon(document.category)}
              </span>
              <div className="min-w-0 flex-1">
                <CardTitle
                  className="line-clamp-2 cursor-pointer text-base leading-snug transition-colors group-hover:text-primary"
                  onClick={() => handleViewDocument(document.id)}
                >
                  {document.title}
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">{document.subject}</p>
              </div>
              {!document.isActive && <AlertCircle className="h-4 w-4 shrink-0 text-warning" aria-label="Inactive" />}
            </div>
            {document.description && (
              <CardDescription className="line-clamp-2">{document.description}</CardDescription>
            )}
          </CardHeader>

          <CardContent className="mt-auto space-y-4">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className={`${getDifficultyColor(document.difficulty)} capitalize`}>
                {document.difficulty}
              </Badge>
              <Badge variant="outline" className={`${getCategoryColor(document.category)} capitalize`}>
                {document.category.replace("-", " ")}
              </Badge>
              {document.topics?.slice(0, 2).map((topic) => (
                <Badge key={topic} variant="secondary" className="font-normal">
                  {topic}
                </Badge>
              ))}
              {(document.topics?.length ?? 0) > 2 && (
                <Badge variant="secondary" className="font-normal">
                  +{document.topics.length - 2}
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground tabular">
              <span className="flex items-center gap-1">
                <FileText className="h-3.5 w-3.5" /> {document.pageCount} pp · {formatFileSize(document.fileSize)}
              </span>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> {document.totalViews}
                </span>
                <span className="flex items-center gap-1">
                  <Download className="h-3.5 w-3.5" /> {document.totalDownloads}
                </span>
                {document.ratingCount > 0 && (
                  <span className="flex items-center gap-1 text-warning">
                    <Star className="h-3.5 w-3.5 fill-current" /> {document.averageRating.toFixed(1)}
                  </span>
                )}
              </span>
            </div>

            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => handleViewDocument(document.id)} className="flex-1">
                <Eye className="mr-1.5 h-4 w-4" />
                Open
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadPDF(document)}
                disabled={!document.isActive || !document.pdfContent || downloadingDoc === document.id}
                className="flex-1"
              >
                <Download className="mr-1.5 h-4 w-4" />
                {downloadingDoc === document.id ? "Downloading…" : "Download"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

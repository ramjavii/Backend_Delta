"use client"

import { difficultyTone, categoryTone } from "@/lib/tones"
import { useState, useEffect } from "react"
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  ArrowLeft,
  FileText,
  Maximize2,
  Minimize2,
  Star,
  Eye,
  Calendar,
  User,
  BookOpen,
  Tag,
} from "lucide-react"
import type { PDFDocument } from "@/lib/types"

interface PDFViewerProps {
  document: PDFDocument
  onClose: () => void
}

export function PDFViewer({ document, onClose }: PDFViewerProps) {
  const [zoom, setZoom] = useState(100)
  const [rotation, setRotation] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [pdfUrl, setPdfUrl] = useState<string>("")

  useEffect(() => {
    // Convert base64 to blob URL
    try {
      const byteCharacters = atob(document.pdfContent)
      const byteNumbers = new Array(byteCharacters.length)
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      const byteArray = new Uint8Array(byteNumbers)
      const blob = new Blob([byteArray], { type: "application/pdf" })
      const url = URL.createObjectURL(blob)
      setPdfUrl(url)

      return () => {
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error("Error creating PDF URL:", error)
    }
  }, [document.pdfContent])

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 25, 200))
  }

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 25, 50))
  }

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360)
  }

  const handleDownload = () => {
    if (pdfUrl) {
      const link = window.document.createElement("a")
      link.href = pdfUrl
      link.download = document.fileName
      window.document.body.appendChild(link)
      link.click()
      window.document.body.removeChild(link)
    }
  }

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen)
  }

  const getDifficultyColor = difficultyTone
  const getCategoryColor = categoryTone

  return (
    <div className={`${isFullscreen ? "fixed inset-0 z-50" : "min-h-screen"} flex flex-col bg-background text-white`}>
      {/* Header */}
      <div className="border-b border-border bg-background">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={onClose} className="gap-2 text-foreground hover:bg-accent">
                <ArrowLeft className="h-4 w-4" />
                Back to documents
              </Button>
              <Separator orientation="vertical" className="h-6 bg-border" />
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <h1 className="text-lg font-semibold text-foreground">{document.title}</h1>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant="outline"
                      className={`${getDifficultyColor(document.difficulty)} text-xs font-medium`}
                    >
                      {document.difficulty}
                    </Badge>
                    <Badge variant="outline" className={`${getCategoryColor(document.category)} text-xs font-medium`}>
                      {document.category.replace("-", " ")}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{document.pageCount} pages</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleZoomOut}
                disabled={zoom <= 50}
                className="border-input text-foreground hover:bg-accent"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <div className="px-3 py-1 text-sm font-medium min-w-[60px] text-center text-foreground">{zoom}%</div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleZoomIn}
                disabled={zoom >= 200}
                className="border-input text-foreground hover:bg-accent"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Separator orientation="vertical" className="h-6 mx-2 bg-border" />
              <Button
                variant="outline"
                size="sm"
                onClick={handleRotate}
                className="border-input text-foreground hover:bg-accent"
              >
                <RotateCw className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleFullscreen}
                className="border-input text-foreground hover:bg-accent"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
              <Button onClick={handleDownload} className="ml-2 gap-2">
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar with document info */}
        {!isFullscreen && (
          <div className="w-80 border-r border-border bg-background">
            <ScrollArea className="h-full">
              <div className="p-6 space-y-6">
                {/* Document Info */}
                <div className="rounded-xl border bg-card">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2 text-foreground">
                      <BookOpen className="h-4 w-4" style={{ color: "var(--accent-blue)" }} />
                      Document Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Subject</p>
                      <p className="text-sm text-foreground font-medium">{document.subject}</p>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Description</p>
                      <p className="text-sm text-foreground/80 leading-relaxed">{document.description}</p>
                    </div>

                    {document.topics.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Topics</p>
                        <div className="flex flex-wrap gap-1">
                          {document.topics.map((topic) => (
                            <Badge
                              key={topic}
                              variant="secondary"
                              className="text-xs bg-blue-900/30 text-blue-300 hover:bg-blue-900/50 border-blue-700"
                            >
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {document.tags.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Tags</p>
                        <div className="flex flex-wrap gap-1">
                          {document.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs border-input text-foreground/80">
                              <Tag className="h-3 w-3 mr-1" />
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {document.prerequisites.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Prerequisites</p>
                        <ul className="text-sm text-foreground/80 space-y-1">
                          {document.prerequisites.map((prereq) => (
                            <li key={prereq} className="flex items-start gap-2">
                              <span className="text-muted-foreground mt-1">•</span>
                              <span>{prereq}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </div>

                {/* Statistics */}
                <div className="rounded-xl border bg-card">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2 text-foreground">
                      <Eye className="h-4 w-4" style={{ color: "var(--accent-red)" }} />
                      Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center py-1">
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Views</span>
                      </div>
                      <span className="text-sm font-semibold text-foreground">{document.totalViews.toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between items-center py-1">
                      <div className="flex items-center gap-2">
                        <Download className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Downloads</span>
                      </div>
                      <span className="text-sm font-semibold text-foreground">
                        {document.totalDownloads.toLocaleString()}
                      </span>
                    </div>

                    {document.ratingCount > 0 && (
                      <div className="flex justify-between items-center py-1">
                        <div className="flex items-center gap-2">
                          <Star className="h-4 w-4 text-yellow-500" />
                          <span className="text-sm text-muted-foreground">Rating</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-semibold text-foreground">{document.averageRating.toFixed(1)}</span>
                          <span className="text-xs text-muted-foreground">({document.ratingCount})</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </div>

                {/* Details */}
                <div className="rounded-xl border bg-card">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base flex items-center gap-2 text-foreground">
                      <FileText className="h-4 w-4 text-purple-400" />
                      Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center py-1">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Created by</span>
                      </div>
                      <span className="text-sm font-medium text-foreground">{document.createdByName}</span>
                    </div>

                    <div className="flex justify-between items-center py-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Created</span>
                      </div>
                      <span className="text-sm font-medium text-foreground">
                        {new Date(document.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">File size</span>
                      </div>
                      <span className="text-sm font-medium text-foreground">
                        {(document.fileSize / 1024 / 1024).toFixed(1)} MB
                      </span>
                    </div>
                  </CardContent>
                </div>
              </div>
            </ScrollArea>
          </div>
        )}

        {/* PDF Viewer */}
        <div className="flex-1 bg-background">
          {pdfUrl ? (
            <div className="h-full w-full overflow-auto">
              <div 
                className="flex justify-center items-start p-4"
                style={{
                  minHeight: "100%",
                  minWidth: "100%",
                }}
              >
                <div
                  style={{
                    transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                    transformOrigin: "center top",
                    transition: "transform 0.2s ease-in-out",
                  }}
                >
                  <iframe
                    src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=1&view=FitH&zoom=page-width`}
                    className="border-0 bg-white shadow-lg rounded-lg"
                    title={document.title}
                    style={{ 
                      width: "100%",
                      height: "1200px",
                      minWidth: "800px"
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center space-y-4">
                <div
                  className="animate-spin rounded-full h-8 w-8 border-b-2 mx-auto"
                  style={{ borderColor: "var(--accent-blue)" }}
                ></div>
                <p className="text-muted-foreground">Loading PDF...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
"use client"

import type React from "react"
import type { Problem } from "@/lib/types"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Plus, X, Save, Eye, AlertCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { problemsAPI } from "@/lib/realApi"
import { useToast } from "@/components/ui/use-toast"

interface CreateProblemFormProps {
  onSuccess?: () => void
}

export function CreateProblemForm({ onSuccess }: CreateProblemFormProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    topic: "",
    difficulty: "",
    type: "",
    pointValue: 10,
    xpValue: 5,
    estimatedTime: 5,
    timeLimit: 30,
    correctAnswer: "",
    explanation: "",
    concepts: [] as string[],
    tags: [] as string[],
  })

  // Input states for adding arrays
  const [newConcept, setNewConcept] = useState("")
  const [newTag, setNewTag] = useState("")

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const addToArray = (field: "concepts" | "tags", value: string) => {
    if (value.trim() && !formData[field].includes(value.trim())) {
      setFormData((prev) => ({
        ...prev,
        [field]: [...prev[field], value.trim()],
      }))
    }
  }

  const removeFromArray = (field: "concepts" | "tags", index: number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate required fields
    if (
      !formData.title ||
      !formData.description ||
      !formData.topic ||
      !formData.difficulty ||
      !formData.type ||
      !formData.correctAnswer
    ) {
      toast({
        title: "Error",
        description: "Please fill in all required fields (*).",
        variant: "destructive",
      })
      return
    }

    // Validate numeric ranges
    if (formData.pointValue < 1 || formData.pointValue > 1000) {
      toast({
        title: "Error",
        description: "Points must be between 1 and 1000.",
        variant: "destructive",
      })
      return
    }

    if (formData.xpValue < 1 || formData.xpValue > 500) {
      toast({
        title: "Error",
        description: "XP must be between 1 and 500.",
        variant: "destructive",
      })
      return
    }

    if (formData.estimatedTime < 1 || formData.estimatedTime > 180) {
      toast({
        title: "Error",
        description: "Estimated time must be between 1 and 180 minutes.",
        variant: "destructive",
      })
      return
    }

    if (formData.timeLimit < 1 || formData.timeLimit > 300) {
      toast({
        title: "Error",
        description: "Time limit must be between 1 and 300 minutes.",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      await problemsAPI.createProblem({
        title: formData.title,
        description: formData.description,
        difficulty: formData.difficulty as Problem["difficulty"],
        topic: formData.topic,
        type: formData.type as Problem["type"],
        pointValue: formData.pointValue,
        xpValue: formData.xpValue,
        estimatedTime: formData.estimatedTime,
        timeLimit: formData.timeLimit,
        correctAnswer: formData.correctAnswer,
        explanation: formData.explanation,
        tags: formData.tags,
        concepts: formData.concepts,
      })

      toast({
        title: "Problem created",
        description: "The problem was added to the bank.",
      })

      // Reset form
      setFormData({
        title: "",
        description: "",
        topic: "",
        difficulty: "",
        type: "",
        pointValue: 10,
        xpValue: 5,
        estimatedTime: 5,
        timeLimit: 30,
        correctAnswer: "",
        explanation: "",
        concepts: [],
        tags: [],
      })

      onSuccess?.()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Couldn't create the problem. Please try again.",
        variant: "destructive",
      })
      console.error("Error creating problem:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const topics = [
    "algebra",
    "calculus",
    "geometry",
    "statistics",
    "trigonometry",
    "linear-algebra",
    "differential-equations",
    "discrete-math",
    "number-theory",
    "physics",
    "chemistry",
    "programming",
  ]

  const difficulties = [
    { value: "easy", label: "Easy" },
    { value: "medium", label: "Medium" },
    { value: "hard", label: "Hard" },
    { value: "expert", label: "Expert" },
  ]

  const problemTypes = [
    { value: "multiple_choice", label: "Multiple choice" },
    { value: "short_answer", label: "Short answer" },
    { value: "essay", label: "Essay" },
    { value: "code", label: "Code" },
    { value: "true_false", label: "True / false" },
  ]

  return (
    <div className="space-y-6">
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Note:</strong> only teachers and administrators can create problems.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            New problem
            <Dialog open={showPreview} onOpenChange={setShowPreview}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Problem preview</DialogTitle>
                  <DialogDescription>This is how students will see the problem.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      className={
                        formData.difficulty === "easy"
                          ? "bg-green-500/10 text-green-300"
                          : formData.difficulty === "medium"
                            ? "bg-yellow-500/10 text-yellow-300"
                            : formData.difficulty === "hard"
                              ? "bg-red-500/10 text-red-300"
                              : "bg-purple-500/10 text-purple-300"
                      }
                    >
                      {difficulties.find((d) => d.value === formData.difficulty)?.label || formData.difficulty}
                    </Badge>
                    <Badge variant="outline">{formData.topic}</Badge>
                    <Badge variant="secondary">
                      {problemTypes.find((t) => t.value === formData.type)?.label || formData.type}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {formData.pointValue} pts • {formData.xpValue} XP • ~{formData.estimatedTime}min • Limit:{" "}
                      {formData.timeLimit}min
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{formData.title || "Problem title"}</h3>
                    <p className="text-muted-foreground mt-2">{formData.description || "Problem description"}</p>
                  </div>
                  {formData.concepts.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium">Concepts:</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {formData.concepts.map((concept, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {concept}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {formData.tags.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium">Tags:</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {formData.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </CardTitle>
          <CardDescription>
            Fields marked with (*) are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic information */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="e.g. Solve a quadratic equation"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="topic">Topic *</Label>
                <Select value={formData.topic} onValueChange={(value) => handleInputChange("topic", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a topic" />
                  </SelectTrigger>
                  <SelectContent>
                    {topics.map((topic) => (
                      <SelectItem key={topic} value={topic}>
                        {topic.charAt(0).toUpperCase() + topic.slice(1).replace("-", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Problem statement *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Describe the problem clearly and completely…"
                className="min-h-[120px]"
                required
              />
            </div>

            {/* Problem settings */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty *</Label>
                <Select value={formData.difficulty} onValueChange={(value) => handleInputChange("difficulty", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {difficulties.map((difficulty) => (
                      <SelectItem key={difficulty.value} value={difficulty.value}>
                        {difficulty.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Problem type *</Label>
                <Select value={formData.type} onValueChange={(value) => handleInputChange("type", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {problemTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pointValue">Points (1–1000)</Label>
                <Input
                  id="pointValue"
                  type="number"
                  value={formData.pointValue}
                  onChange={(e) => handleInputChange("pointValue", Number.parseInt(e.target.value) || 0)}
                  min="1"
                  max="1000"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="xpValue">XP (1–500)</Label>
                <Input
                  id="xpValue"
                  type="number"
                  value={formData.xpValue}
                  onChange={(e) => handleInputChange("xpValue", Number.parseInt(e.target.value) || 0)}
                  min="1"
                  max="500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="estimatedTime">Estimated time (1–180 min)</Label>
                <Input
                  id="estimatedTime"
                  type="number"
                  value={formData.estimatedTime}
                  onChange={(e) => handleInputChange("estimatedTime", Number.parseInt(e.target.value) || 0)}
                  min="1"
                  max="180"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timeLimit">Time limit (1–300 min)</Label>
                <Input
                  id="timeLimit"
                  type="number"
                  value={formData.timeLimit}
                  onChange={(e) => handleInputChange("timeLimit", Number.parseInt(e.target.value) || 0)}
                  min="1"
                  max="300"
                />
              </div>
            </div>

            <Separator />

            {/* Answer and explanation */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="correctAnswer">Correct answer *</Label>
                <Textarea
                  id="correctAnswer"
                  value={formData.correctAnswer}
                  onChange={(e) => handleInputChange("correctAnswer", e.target.value)}
                  placeholder="Enter the correct answer…"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="explanation">Explanation (optional)</Label>
                <Textarea
                  id="explanation"
                  value={formData.explanation}
                  onChange={(e) => handleInputChange("explanation", e.target.value)}
                  placeholder="Explain how to solve the problem…"
                />
              </div>
            </div>

            <Separator />

            {/* Conceptos */}
            <div className="space-y-3">
              <Label>Key concepts</Label>
              <div className="flex gap-2">
                <Input
                  value={newConcept}
                  onChange={(e) => setNewConcept(e.target.value)}
                  placeholder="e.g. quadratic equations"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      addToArray("concepts", newConcept)
                      setNewConcept("")
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addToArray("concepts", newConcept)
                    setNewConcept("")
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.concepts.map((concept, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    {concept}
                    <button
                      type="button"
                      onClick={() => removeFromArray("concepts", index)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-3">
              <Label>Tags</Label>
              <div className="flex gap-2">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="e.g. exam, practice"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      addToArray("tags", newTag)
                      setNewTag("")
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    addToArray("tags", newTag)
                    setNewTag("")
                  }}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag, index) => (
                  <Badge key={index} variant="outline" className="flex items-center gap-1">
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeFromArray("tags", index)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <Separator />

            {/* Submit Button */}
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setShowPreview(true)}>
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                <Save className="h-4 w-4 mr-2" />
                {isSubmitting ? "Creating…" : "Create problem"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

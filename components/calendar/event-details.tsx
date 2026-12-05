"use client"

import type { CalendarEvent } from "@/lib/types"
import { formatDate, formatTime } from "@/lib/utils"
import { Clock, Users, Tag, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface EventDetailsProps {
  event: CalendarEvent
  onEdit: (event: CalendarEvent) => void
  onDelete: (eventId: number) => void
  onClose?: () => void
  canEdit?: boolean
}

export function EventDetails({ event, onEdit, onDelete, canEdit = true }: EventDetailsProps) {
  // Format dates for display
  const startDate = new Date(event.startTime)
  const endDate = new Date(event.endTime)

  const formattedDate = formatDate(startDate)
  const formattedTime = `${formatTime(startDate)} - ${formatTime(endDate)}`

  // Get priority color
  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case "urgent":
        return "var(--accent-red)"
      case "high":
        return "hsl(var(--warning))"
      case "medium":
        return "var(--accent-blue)"
      case "low":
        return "hsl(var(--success))"
      default:
        return "var(--accent-blue)"
    }
  }

  // Get priority label
  const getPriorityLabel = (priority: string): string => {
    return priority.charAt(0).toUpperCase() + priority.slice(1)
  }

  return (
    <div className="space-y-6">
      {/* Event header with title and priority */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold">{event.title}</h2>
          <div className="flex items-center mt-2">
            <span
              className="inline-block w-3 h-3 rounded-full mr-2"
              style={{ backgroundColor: getPriorityColor(event.priority) }}
            ></span>
            <span className="text-sm text-muted-foreground">{getPriorityLabel(event.priority)} Priority</span>
          </div>
        </div>
      </div>

      {/* Event details */}
      <div className="space-y-4 bg-muted p-4 rounded-xl">
        {/* Date and time */}
        <div className="flex items-start">
          <Clock className="h-5 w-5 mr-3 text-muted-foreground mt-0.5" />
          <div>
            <div className="font-medium">{formattedDate}</div>
            <div className="text-sm text-muted-foreground">{formattedTime}</div>
            {event.isAllDay && <div className="text-sm text-muted-foreground">All day</div>}
          </div>
        </div>

        {/* Attendees if available */}
        {event.attendees && event.attendees.length > 0 && (
          <div className="flex items-start">
            <Users className="h-5 w-5 mr-3 text-muted-foreground mt-0.5" />
            <div>
              <div className="font-medium">Attendees</div>
              <div className="text-sm text-muted-foreground">{event.attendees.join(", ")}</div>
            </div>
          </div>
        )}

        {/* Tags if available */}
        {event.tags && event.tags.length > 0 && (
          <div className="flex items-start">
            <Tag className="h-5 w-5 mr-3 text-muted-foreground mt-0.5" />
            <div className="flex flex-wrap gap-2">
              {event.tags.map((tag: string, index: number) => (
                <span key={index} className="px-2 py-1 text-xs bg-border rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Description if available */}
      {event.description && (
        <div>
          <h3 className="text-lg font-medium mb-2">Description</h3>
          <div className="text-muted-foreground whitespace-pre-wrap bg-muted p-4 rounded-xl">{event.description}</div>
        </div>
      )}

      {/* Action buttons */}
      {canEdit && (
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button variant="ghost" onClick={() => onDelete(event.id)} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
          <Button onClick={() => onEdit(event)}>
            <Edit className="mr-2 h-4 w-4" />
            Edit
          </Button>
        </div>
      )}
    </div>
  )
}

"use client"

import { useState, useEffect, useCallback } from "react"
import { CalendarView } from "@/components/calendar/calendar-view"
import { EventDetails } from "@/components/calendar/event-details"
import { EventForm } from "@/components/calendar/event-form"
import { MobileEventForm } from "@/components/calendar/mobile-event-form"
import { MinimalistCalendarFilters } from "@/components/calendar/minimalist-calendar-filters"
import { calendarAPI } from "@/lib/realApi"
import type { CalendarEvent } from "@/lib/types"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/page-header"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/auth-context"

export default function CalendarPage() {
  // State management
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [showEventForm, setShowEventForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>([])
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>([])
  const [defaultDate, setDefaultDate] = useState<Date | undefined>()

  // Hooks
  const isMobile = useIsMobile()
  const { toast } = useToast()
  const { user } = useAuth()
  const isTeacher = user?.role === "teacher" || user?.role === "admin"

  // Load all events without filters
  const loadEvents = useCallback(async () => {
    try {
      setLoading(true)
      const now = new Date()
      const threeMonthsLater = new Date()
      threeMonthsLater.setMonth(now.getMonth() + 3)

      // Load all events without filters - let frontend handle filtering
      const fetchedEvents = await calendarAPI.getEvents(now.toISOString(), threeMonthsLater.toISOString())
      setEvents(Array.isArray(fetchedEvents) ? (fetchedEvents as CalendarEvent[]) : [])
    } catch (error) {
      console.error("Failed to load events:", error)
      toast({
        title: "Error",
        description: "Failed to load calendar events",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [toast]) // Remove filters dependency

  // Filter events locally
  const filterEvents = useCallback(
    (events: CalendarEvent[]) => {
      return events.filter((event) => {
        // Filter by event types
        if (selectedEventTypes.length > 0 && !selectedEventTypes.includes(event.eventType)) {
          return false
        }

        // Filter by priorities
        if (selectedPriorities.length > 0 && !selectedPriorities.includes(event.priority)) {
          return false
        }

        return true
      })
    },
    [selectedEventTypes, selectedPriorities],
  )

  // Get filtered events
  const filteredEvents = filterEvents(events)

  // Initial data loading
  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  // Event handlers
  const handleCreateEvent = () => {
    setEditingEvent(null)
    setDefaultDate(undefined)
    setShowEventForm(true)
  }

  const handleEditEvent = (event: CalendarEvent) => {
    if (!isTeacher) {
      toast({
        title: "Access Denied",
        description: "Only teachers can edit events",
        variant: "destructive",
      })
      return
    }
    setEditingEvent(event)
    setShowEventForm(true)
    setSelectedEvent(null)
  }

  const handleDeleteEvent = async (eventId: number) => {
    if (!isTeacher) {
      toast({
        title: "Access Denied",
        description: "Only teachers can delete events",
        variant: "destructive",
      })
      return
    }
    try {
      await calendarAPI.deleteEvent(eventId)
      setEvents(events.filter((e) => e.id !== eventId))
      setSelectedEvent(null)
      toast({
        title: "Success",
        description: "Event deleted successfully",
      })
    } catch (error) {
      console.error("Failed to delete event:", error)
      toast({
        title: "Error",
        description: "Failed to delete event",
        variant: "destructive",
      })
    }
  }

  const handleSaveEvent = async (eventData: Partial<CalendarEvent>) => {
    try {
      let savedEvent: CalendarEvent

      if (editingEvent) {
        // Update existing event
        savedEvent = await calendarAPI.updateEvent(editingEvent.id, eventData)
        setEvents(events.map((e) => (e.id === editingEvent.id ? savedEvent : e)))
        toast({
          title: "Success",
          description: "Event updated successfully",
        })
      } else {
        // Create new event with defaults
        const completeEventData = {
          title: eventData.title || "New Event",
          description: eventData.description || "",
          eventType: eventData.eventType || "personal",
          startTime: eventData.startTime || new Date().toISOString(),
          endTime: eventData.endTime || new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          attendees: eventData.attendees || [],
          priority: eventData.priority || "medium",
          color: eventData.color || "var(--accent-blue)",
          googleCalendarId: eventData.googleCalendarId,
          createdBy: 1, // Default user ID
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...eventData,
        } as Omit<CalendarEvent, "id">

        savedEvent = await calendarAPI.createEvent(completeEventData)
        setEvents((prevEvents) => [...prevEvents, savedEvent])
        toast({
          title: "Success",
          description: "Event created successfully",
        })
      }

      setShowEventForm(false)
      setEditingEvent(null)
    } catch (error) {
      console.error("Failed to save event:", error)
      toast({
        title: "Error",
        description: "Failed to save event",
        variant: "destructive",
      })
    }
  }

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event)
  }

  // Update filter handlers - remove setFilters calls
  const handleEventTypesChange = (types: string[]) => {
    setSelectedEventTypes(types)
  }

  const handlePrioritiesChange = (priorities: string[]) => {
    setSelectedPriorities(priorities)
  }

  const handleClearFilters = () => {
    setSelectedEventTypes([])
    setSelectedPriorities([])
  }

  const handleDateClick = (date: Date) => {
    // Students just browse; teachers get a pre-filled "new event" form for that day.
    if (!isTeacher) return
    setEditingEvent(null)
    setDefaultDate(date)
    setShowEventForm(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        description="Lectures, assignments, exams and study sessions at a glance."
        actions={
          isTeacher ? (
            <Button onClick={handleCreateEvent}>
              <Plus className="mr-2 h-4 w-4" />
              New event
            </Button>
          ) : (
            <span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">View only · teachers manage events</span>
          )
        }
      />

      <div className="rounded-2xl border bg-card p-4">
        <MinimalistCalendarFilters
          selectedEventTypes={selectedEventTypes}
          selectedPriorities={selectedPriorities}
          onEventTypesChange={handleEventTypesChange}
          onPrioritiesChange={handlePrioritiesChange}
          onClearFilters={handleClearFilters}
          compact={isMobile}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card">
        {loading ? (
          <div className="space-y-4 p-6">
            <Skeleton className="h-8 w-48" />
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          </div>
        ) : (
          <CalendarView events={filteredEvents} onEventClick={handleEventClick} onDateClick={handleDateClick} />
        )}
      </div>

      {/* Event Details Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="bg-card border-border rounded-2xl max-w-2xl">
          <DialogHeader>
            <DialogTitle className="sr-only">Event details</DialogTitle>
          </DialogHeader>
          {selectedEvent && (
            <EventDetails
              event={selectedEvent}
              onEdit={handleEditEvent}
              onDelete={handleDeleteEvent}
              onClose={() => setSelectedEvent(null)}
              canEdit={isTeacher}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Event Form Dialog */}
      <Dialog
        open={showEventForm}
        onOpenChange={(open) => {
          if (!open) {
            setShowEventForm(false)
            setEditingEvent(null)
          }
        }}
      >
        <DialogContent
          className={cn("bg-card border-border rounded-2xl max-w-2xl", isMobile && "h-[90vh] p-0 max-w-[95vw]")}
        >
          <DialogHeader className={cn(isMobile && "hidden")}>
            <DialogTitle className="text-xl">{editingEvent ? "Edit Event" : "Create New Event"}</DialogTitle>
          </DialogHeader>
          {isMobile ? (
            <MobileEventForm
              event={editingEvent || undefined}
              defaultDate={defaultDate}
              onSave={handleSaveEvent}
              onCancel={() => {
                setShowEventForm(false)
                setEditingEvent(null)
              }}
              isLoading={loading}
            />
          ) : (
            <EventForm
              event={editingEvent || undefined}
              defaultDate={defaultDate}
              onSave={handleSaveEvent}
              onCancel={() => {
                setShowEventForm(false)
                setEditingEvent(null)
              }}
              isLoading={loading}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

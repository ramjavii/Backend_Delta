import { redirect } from "next/navigation"

// Documents are opened in the viewer; keep /exams/:id working as a shortcut.
export default function ExamRedirect({ params }: { params: { id: string } }) {
  redirect(`/exams/${params.id}/view`)
}

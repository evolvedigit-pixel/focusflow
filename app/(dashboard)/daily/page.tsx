import { redirect } from "next/navigation"

// « Tâches du jour » fait maintenant partie de la page Tâches (onglet Routine)
export default function DailyRedirect() {
  redirect("/tasks?vue=routine")
}

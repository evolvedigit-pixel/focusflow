"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Play, Plus, Trash2, Pencil, Check, X, ClipboardPaste, Loader2, Search } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { createClient } from "@/lib/supabase/client"
import {
  addCard, addCards, deleteCard, deleteDeck, getCards, intervalLabel, parseBulk, renameDeck, updateCard,
  type Card, type Deck,
} from "@/lib/flashcards"
import { localDay } from "@/lib/xp"

const field = "w-full rounded-xl border border-line bg-panel px-3 py-2.5 text-sm text-white placeholder:text-white/55 focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--brand)_40%,transparent)]"

export default function DeckPage() {
  const { deck: deckId } = useParams<{ deck: string }>()
  const router = useRouter()
  const [deck, setDeck] = useState<Deck | null>(null)
  const [cards, setCards] = useState<Card[] | null>(null)
  const [front, setFront] = useState("")
  const [back, setBack] = useState("")
  const [mode, setMode] = useState<"one" | "bulk">("one")
  const [bulk, setBulk] = useState("")
  const [editing, setEditing] = useState<string | null>(null)
  const [ef, setEf] = useState(""); const [eb, setEb] = useState("")
  const [renaming, setRenaming] = useState(false); const [newName, setNewName] = useState("")
  const [query, setQuery] = useState("")
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.from("decks").select("id, name, subject, created_at").eq("id", deckId).maybeSingle()
      .then(({ data }) => { if (!data) setNotFound(true); else { setDeck(data as Deck); setNewName(data.name) } })
    getCards(deckId).then(setCards)
  }, [deckId])

  const parsed = useMemo(() => parseBulk(bulk), [bulk])
  const today = localDay()
  const due = (cards ?? []).filter(c => c.due <= today).length
  const shown = (cards ?? []).filter(c => !query || (c.front + " " + c.back).toLowerCase().includes(query.toLowerCase()))

  async function add() {
    if (!front.trim() || !back.trim()) return
    const c = await addCard(deckId, front, back)
    if (c) { setCards(p => [...(p ?? []), c]); setFront(""); setBack("") ; document.getElementById("recto")?.focus() }
  }
  async function importBulk() {
    if (!parsed.length) return
    await addCards(deckId, parsed)
    setBulk(""); setMode("one")
    getCards(deckId).then(setCards)
  }
  async function saveEdit(id: string) {
    if (!ef.trim() || !eb.trim()) return
    await updateCard(id, ef, eb)
    setCards(p => (p ?? []).map(c => c.id === id ? { ...c, front: ef.trim(), back: eb.trim() } : c))
    setEditing(null)
  }
  async function remove(id: string) {
    setCards(p => (p ?? []).filter(c => c.id !== id))
    await deleteCard(id)
  }
  async function removeDeck() {
    if (!confirm(`Supprimer le paquet « ${deck?.name} » et ses ${cards?.length ?? 0} fiches ?`)) return
    await deleteDeck(deckId)
    router.push("/reviser")
  }
  async function saveName() {
    if (!newName.trim() || !deck) return
    await renameDeck(deckId, newName, deck.subject)
    setDeck({ ...deck, name: newName.trim() }); setRenaming(false)
  }

  if (notFound) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <p className="text-white/70">Ce paquet n'existe pas ou a été supprimé.</p>
      <Link href="/reviser" className="text-brand hover:underline">Retour à mes paquets</Link>
    </div>
  )
  if (!deck || !cards) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/reviser" className="inline-flex items-center gap-1.5 text-sm text-white/65 hover:text-white"><ArrowLeft className="h-4 w-4" /> Mes paquets</Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {renaming ? (
            <div className="flex items-center gap-2">
              <input autoFocus value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === "Enter" && saveName()} maxLength={60} className={field + " text-lg font-bold"} />
              <button onClick={saveName} aria-label="Enregistrer" className="rounded-lg p-2 text-green-400 hover:bg-white/5"><Check className="h-5 w-5" /></button>
            </div>
          ) : (
            <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
              <span className="truncate">{deck.name}</span>
              <button onClick={() => setRenaming(true)} aria-label="Renommer" className="text-white/45 hover:text-white"><Pencil className="h-4 w-4" /></button>
            </h1>
          )}
          <p className="mt-1 text-sm text-white/65">{deck.subject ?? "Sans matière"} · {cards.length} fiche{cards.length > 1 ? "s" : ""} · {due} à revoir</p>
        </div>
        {cards.length > 0 && (
          <Link href={`/reviser/session?deck=${deckId}${due === 0 ? "&tout=1" : ""}`}
            className="flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand hover:bg-brand-hover">
            <Play className="h-4 w-4 fill-current" /> {due > 0 ? `Réviser (${due})` : "Tout revoir"}
          </Link>
        )}
      </div>

      {/* Ajout de fiches */}
      <GlassCard className="p-5" hover={false}>
        <div className="mb-4 flex gap-1 rounded-xl bg-white/[0.04] p-1 text-sm">
          <button onClick={() => setMode("one")} className={`flex-1 rounded-lg px-3 py-2 font-medium ${mode === "one" ? "bg-panel text-white shadow" : "text-white/65"}`}>
            <Plus className="mr-1 inline h-4 w-4" /> Une fiche
          </button>
          <button onClick={() => setMode("bulk")} className={`flex-1 rounded-lg px-3 py-2 font-medium ${mode === "bulk" ? "bg-panel text-white shadow" : "text-white/65"}`}>
            <ClipboardPaste className="mr-1 inline h-4 w-4" /> Coller une liste
          </button>
        </div>
        {mode === "one" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="recto" className="mb-1 block text-xs font-medium text-white/70">Recto · la question</label>
              <textarea id="recto" value={front} onChange={e => setFront(e.target.value)} rows={3} maxLength={500} placeholder="Ex. : Date de la prise de la Bastille ?" className={field} />
            </div>
            <div>
              <label htmlFor="verso" className="mb-1 block text-xs font-medium text-white/70">Verso · la réponse</label>
              <textarea id="verso" value={back} onChange={e => setBack(e.target.value)} rows={3} maxLength={1000} placeholder="14 juillet 1789"
                onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add() }} className={field} />
            </div>
            <div className="flex items-center justify-between sm:col-span-2">
              <span className="hidden text-xs text-white/55 sm:inline">Ctrl + Entrée pour ajouter</span>
              <button onClick={add} disabled={!front.trim() || !back.trim()}
                className="ml-auto rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-50">
                Ajouter la fiche
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-white/70">Une fiche par ligne, la question et la réponse séparées par <b>;</b> ou <b>-</b> ou <b>:</b></p>
            <textarea value={bulk} onChange={e => setBulk(e.target.value)} rows={7}
              placeholder={"Capitale de l'Australie ; Canberra\nH2O - Eau\nTo achieve : réussir, accomplir"} className={field + " font-mono"} />
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/65">{parsed.length} fiche{parsed.length > 1 ? "s" : ""} reconnue{parsed.length > 1 ? "s" : ""}</span>
              <button onClick={importBulk} disabled={!parsed.length}
                className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-50">
                Ajouter {parsed.length || ""} fiche{parsed.length > 1 ? "s" : ""}
              </button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Liste */}
      {cards.length > 0 && (
        <div className="space-y-2">
          {cards.length > 6 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Chercher une fiche…" className={field + " pl-9"} />
            </div>
          )}
          {shown.map(c => (
            <div key={c.id} className="rounded-xl border border-line bg-panel p-4 backdrop-blur-xl">
              {editing === c.id ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <textarea value={ef} onChange={e => setEf(e.target.value)} rows={2} className={field} aria-label="Recto" />
                  <textarea value={eb} onChange={e => setEb(e.target.value)} rows={2} className={field} aria-label="Verso" />
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <button onClick={() => setEditing(null)} className="rounded-lg px-3 py-1.5 text-sm text-white/70 hover:text-white">Annuler</button>
                    <button onClick={() => saveEdit(c.id)} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-on-brand">Enregistrer</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <div className="grid min-w-0 flex-1 gap-1 sm:grid-cols-2 sm:gap-4">
                    <p className="whitespace-pre-wrap break-words font-medium">{c.front}</p>
                    <p className="whitespace-pre-wrap break-words text-white/75">{c.back}</p>
                  </div>
                  <span className="hidden flex-shrink-0 text-xs text-white/55 sm:inline">{c.due <= today ? "à revoir" : intervalLabel(Math.round((new Date(c.due).getTime() - new Date(today).getTime()) / 86400000))}</span>
                  <button onClick={() => { setEditing(c.id); setEf(c.front); setEb(c.back) }} aria-label="Modifier" className="text-white/50 hover:text-white"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(c.id)} aria-label="Supprimer" className="text-white/50 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="pt-4 text-center">
        <button onClick={removeDeck} className="inline-flex items-center gap-1.5 text-sm text-white/55 hover:text-red-400">
          <X className="h-4 w-4" /> Supprimer ce paquet
        </button>
      </div>
    </div>
  )
}

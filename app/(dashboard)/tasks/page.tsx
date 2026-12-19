"use client"

import { DailyRoutine } from "@/components/daily-routine"
import { PageHero, Em } from "@/components/app-motion"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Plus, CheckCircle2, Circle, Trash2, Edit3, Clock,
  X, Loader2, Zap, Target, Flag, Tag, Sparkles, Search, GripVertical, ListChecks,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  getTodos, createTodo, updateTodo, deleteTodo,
  taskCategories, priorities, type Todo,
} from "@/lib/db"
import { cn } from "@/lib/utils"
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates,
  useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

const TASK_SUGGESTIONS = [
  { title:"Réviser les cours du jour",   category:"study",    priority:"high"   as const, emoji:"📚" },
  { title:"Faire 30 min de sport",       category:"fitness",  priority:"medium" as const, emoji:"🏃" },
  { title:"Lire 10 pages d'un livre",    category:"personal", priority:"low"    as const, emoji:"📖" },
  { title:"Méditer 10 minutes",          category:"personal", priority:"low"    as const, emoji:"🧘" },
  { title:"Boire 2L d'eau",             category:"personal", priority:"medium" as const, emoji:"💧" },
  { title:"Préparer le cours de demain", category:"study",    priority:"high"   as const, emoji:"✏️" },
]

function getCategoryColor(id: string) {
  return taskCategories.find(c => c.id===id)?.color ?? "#1f7a52"
}
function getPriorityColor(id: string) {
  return priorities.find(p => p.id===id)?.color ?? "#f59e0b"
}

// ── Ligne tâche draggable avec auto-disparition ───────────────────────────────
function SortableTodoRow({
  todo, onToggle, onEdit, onDelete, disappearing,
}: {
  todo: Todo
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
  disappearing?: boolean
}) {
  const {
    attributes, listeners, setNodeRef,
    transform, transition, isDragging: isThisDragging,
  } = useSortable({ id: todo.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isThisDragging ? 50 : undefined,
    opacity: isThisDragging ? 0.85 : 1,
  }

  const catColor = getCategoryColor(todo.category)
  const priColor = getPriorityColor(todo.priority)

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity:1, height:"auto", scaleY:1 }}
      animate={disappearing ? {
        opacity: [1, 1, 0],
        height: [undefined, undefined, 0],
        scaleY: [1, 1, 0],
        x: [0, 12, -120],
        backgroundColor: ["color-mix(in srgb, var(--color-white) 0%, transparent)", "rgba(34,197,94,0.08)", "rgba(34,197,94,0)"],
      } : { opacity:1, height:"auto", scaleY:1, x:0 }}
      transition={disappearing ? {
        duration: 0.9,
        times: [0, 0.4, 1],
        ease: "easeInOut",
      } : { duration:0.2 }}
      className={cn(
        "flex items-center gap-3 px-5 py-4 group border-b border-white/[0.04] last:border-b-0 overflow-hidden",
        isThisDragging ? "bg-white/[0.06] rounded-xl shadow-2xl" : "hover:bg-white/[0.02]",
      )}>

      {/* Poignée drag */}
      <button {...attributes} {...listeners} aria-label="Déplacer la tâche"
        className="flex-shrink-0 cursor-grab active:cursor-grabbing text-white/55 hover:text-white/50 transition-colors touch-none">
        <GripVertical className="h-4 w-4"/>
      </button>

      {/* Checkbox */}
      <button onClick={onToggle} aria-label={todo.completed ? `Rouvrir : ${todo.title}` : `Terminer : ${todo.title}`} className="flex-shrink-0 transition-transform hover:scale-110">
        {todo.completed
          ? <motion.div initial={{ scale:0.5 }} animate={{ scale:1 }} transition={{ type:"spring", stiffness:500 }}>
              <CheckCircle2 style={{ width:20, height:20 }} className="text-green-400"/>
            </motion.div>
          : <Circle style={{ width:20, height:20 }} className="text-white/55 hover:text-white/50"/>
        }
      </button>

      {/* Barre couleur */}
      <div className="w-1 h-10 rounded-full flex-shrink-0" style={{ backgroundColor:catColor }}/>

      {/* Contenu */}
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-medium truncate transition-all duration-300",
          todo.completed ? "line-through text-white/55" : "text-white/90")}>
          {todo.title}
        </p>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs rounded-full px-2 py-0.5 font-medium"
            style={{ backgroundColor:catColor+"1f", color:"var(--ink)" }}>
            <Tag className="h-2.5 w-2.5" style={{ color:catColor }}/>
            {taskCategories.find(c => c.id===todo.category)?.name ?? todo.category}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-2">
            <Flag className="h-2.5 w-2.5" style={{ color:priColor }}/>
            {priorities.find(p => p.id===todo.priority)?.name ?? todo.priority}
          </span>
          {todo.due_date && (
            <span className="inline-flex items-center gap-1 text-xs text-white/55">
              <Clock className="h-2.5 w-2.5"/>
              {new Date(todo.due_date).toLocaleDateString("fr-FR",{month:"short",day:"numeric"})}
            </span>
          )}
        </div>
      </div>

      {/* XP + badge "archivé" quand complété */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {todo.completed && disappearing && (
          <motion.span
            initial={{ opacity:0, scale:0.5, x:10 }}
            animate={{ opacity:1, scale:1, x:0 }}
            className="text-xs font-bold text-green-400">
            ✓ Archivé
          </motion.span>
        )}
        <span className={cn("text-xs text-yellow-400/80 flex items-center gap-0.5 font-medium transition-opacity",
          todo.completed ? "opacity-100" : "opacity-0 group-hover:opacity-100")}>
          <Zap className="h-3 w-3"/>+{todo.xp_reward}
        </span>
        <div className={cn("flex items-center gap-1 transition-opacity",
          todo.completed ? "opacity-0" : "opacity-0 group-hover:opacity-100")}>
          <button onClick={onEdit} aria-label="Modifier"
            className="w-7 h-7 flex items-center justify-center rounded-lg text-white/55 hover:text-white/80 hover:bg-white/[0.08] transition-all">
            <Edit3 className="h-3.5 w-3.5"/>
          </button>
          <button onClick={onDelete} aria-label="Supprimer"
            className="w-7 h-7 flex items-center justify-center rounded-lg text-white/55 hover:text-red-400 hover:bg-red-500/10 transition-all">
            <Trash2 className="h-3.5 w-3.5"/>
          </button>
        </div>
      </div>
    </motion.div>
  )
}

// ── Page principale ───────────────────────────────────────────────────────────
function OneOffTasks() {
  const [todos, setTodos]                   = useState<Todo[]>([])
  const [loading, setLoading]               = useState(true)
  const [showAdd, setShowAdd]               = useState(false)
  const [editingTodo, setEditingTodo]       = useState<Todo|null>(null)
  const [search, setSearch]                 = useState("")
  const [filterStatus, setFilterStatus]     = useState<"tous"|"actifs"|"termines">("tous")
  const [filterPriority, setFilterPriority] = useState<string>("tous")
  const [filterCategory, setFilterCategory] = useState<string>("tous")
  const [disappearingIds, setDisappearingIds] = useState<Set<string>>(new Set())
  const [newTodo, setNewTodo] = useState({
    title:"", category:"work", priority:"medium" as const,
    due_date: new Date().toISOString().split("T")[0],
  })

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint:{ distance:6 } }),
    useSensor(KeyboardSensor, { coordinateGetter:sortableKeyboardCoordinates }),
  )

  useEffect(() => {
    getTodos().then(data => { setTodos(data); setLoading(false) })
  }, [])

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setTodos(prev => {
      const oldIdx = prev.findIndex(t => t.id===active.id)
      const newIdx = prev.findIndex(t => t.id===over.id)
      return arrayMove(prev, oldIdx, newIdx)
    })
  }

  const handleAdd = useCallback(async (override?: Partial<typeof newTodo>) => {
    const payload = { ...newTodo, ...override }
    if (!payload.title.trim()) return
    const todo = await createTodo({ ...payload, completed:false, xp_reward:25 })
    if (todo) setTodos(prev => [todo,...prev])
    setNewTodo({ title:"", category:"work", priority:"medium", due_date:new Date().toISOString().split("T")[0] })
    setShowAdd(false)
  }, [newTodo])

  const handleUpdate = useCallback(async () => {
    if (!editingTodo) return
    await updateTodo(editingTodo.id, editingTodo)
    setTodos(prev => prev.map(t => t.id===editingTodo.id ? editingTodo : t))
    setEditingTodo(null)
  }, [editingTodo])

  // ── Toggle avec auto-disparition ─────────────────────────────────────────
  const handleToggle = useCallback(async (todo: Todo) => {
    const nowCompleted = !todo.completed
    const updated = { ...todo, completed: nowCompleted }
    await updateTodo(todo.id, { completed: nowCompleted })
    setTodos(prev => prev.map(t => t.id===todo.id ? updated : t))

    if (nowCompleted) {
      // Attendre 2s, animer 0.9s, puis retirer de la liste
      setTimeout(() => {
        setDisappearingIds(prev => new Set(prev).add(todo.id))
        setTimeout(() => {
          setTodos(prev => prev.filter(t => t.id !== todo.id))
          setDisappearingIds(prev => { const s = new Set(prev); s.delete(todo.id); return s })
        }, 900)
      }, 1800)
    }
  }, [])

  const handleDelete = useCallback(async (id: string) => {
    await deleteTodo(id)
    setTodos(prev => prev.filter(t => t.id!==id))
  }, [])

  const filtered = todos.filter(t => {
    const matchSearch   = t.title.toLowerCase().includes(search.toLowerCase())
    const matchStatus   = filterStatus==="tous" ? true : filterStatus==="actifs" ? !t.completed : t.completed
    const matchPriority = filterPriority==="tous" ? true : t.priority===filterPriority
    const matchCategory = filterCategory==="tous" ? true : t.category===filterCategory
    return matchSearch && matchStatus && matchPriority && matchCategory
  })

  const completedCount = todos.filter(t => t.completed).length
  const progressPct    = todos.length > 0 ? Math.round((completedCount/todos.length)*100) : 0

  const getProgressMsg = () => {
    if (todos.length===0) return null
    if (progressPct===100) return { msg:"Toutes les tâches terminées ! Tu es incroyable.", color:"#4ade80" }
    if (progressPct>=75)   return { msg:"Presque fini — encore un effort !", color:"var(--brand)" }
    if (progressPct>=50)   return { msg:"À mi-chemin — continue sur ta lancée !", color:"var(--gold)" }
    if (progressPct>=25)   return { msg:"Bon début — chaque tâche compte.", color:"color-mix(in srgb, var(--color-white) 70%, transparent)" }
    return                        { msg:"Lance-toi — la première tâche est la plus difficile.", color:"color-mix(in srgb, var(--color-white) 60%, transparent)" }
  }
  const progressMsg = getProgressMsg()
  const filtersActive = search || filterStatus!=="tous" || filterPriority!=="tous" || filterCategory!=="tous"

  return (
    <div className="flex flex-col gap-5">

      {/* EN-TÊTE */}
      <motion.div initial={{ opacity:0, y:-12 }} animate={{ opacity:1, y:0 }}
        className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-sm text-white/50">Tes tâches ponctuelles, classées par priorité.</p>
        <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-on-brand bg-brand hover:bg-brand-hover shadow-lg transition-all">
          <Plus className="h-4 w-4"/> Nouvelle tâche
        </motion.button>
      </motion.div>

      {loading && todos.length===0 && (
        <div className="flex h-40 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-brand"/></div>
      )}

      {/* ÉTAT VIDE */}
      {!loading && todos.length===0 && (
        <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}
          className="rounded-2xl p-8 text-center"
          style={{ background:"color-mix(in srgb, var(--color-white) 2%, transparent)", border:"1px dashed color-mix(in srgb, var(--color-white) 8%, transparent)" }}>
          <motion.div animate={{ y:[0,-8,0] }} transition={{ duration:3, repeat:Infinity }}>
            <Target className="mx-auto h-12 w-12 text-brand" />
          </motion.div>
          <h3 className="mt-4 text-lg font-bold text-white">Aucune tâche pour l'instant</h3>
          <p className="mt-2 text-sm text-white/65 max-w-sm mx-auto">
            Ajoute tes intentions du jour. Chaque tâche complétée te rapporte des XP et renforce ta discipline.
          </p>
          <div className="mt-6">
            <p className="text-xs font-semibold text-white/55 uppercase tracking-wider mb-3">Suggestions pour aujourd'hui</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {TASK_SUGGESTIONS.map((s,i) => (
                <motion.button key={i}
                  initial={{ opacity:0, scale:0.8 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.15+i*0.05 }}
                  whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }}
                  onClick={() => handleAdd({ title:s.title, category:s.category, priority:s.priority })}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all"
                  style={{ background:"color-mix(in srgb, var(--brand) 10%, transparent)", border:"1px solid color-mix(in srgb, var(--brand) 20%, transparent)", color:"color-mix(in srgb, var(--color-white) 70%, transparent)" }}>
                  <Plus className="h-3.5 w-3.5" /> {s.title}
                </motion.button>
              ))}
            </div>
          </div>
          <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
            onClick={() => setShowAdd(true)}
            className="mt-6 flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-on-brand mx-auto bg-brand hover:bg-brand-hover shadow-lg">
            <Plus className="h-4 w-4"/> Créer une tâche personnalisée
          </motion.button>
        </motion.div>
      )}

      {/* BARRE PROGRESSION */}
      {todos.length > 0 && (
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.05 }}
          className="rounded-2xl border border-white/[0.07] bg-white/[0.02] backdrop-blur-md px-5 py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-white/70">{completedCount} / {todos.length} tâches terminées</span>
            <span className="ss-seal-text font-display text-lg font-bold">{progressPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
            <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#ffd400,#ff8a2a,#e0380d)]"
              initial={{ width:0 }} animate={{ width:`${progressPct}%` }} transition={{ duration:0.8, ease:"easeOut" }}/>
          </div>
          {progressMsg && <p className="mt-2 text-xs font-medium" style={{ color:progressMsg.color }}>{progressMsg.msg}</p>}
        </motion.div>
      )}

      {/* FILTRES */}
      {todos.length > 0 && (
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}
          className="rounded-2xl border border-white/[0.07] bg-white/[0.02] backdrop-blur-md px-5 py-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/55"/>
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher une tâche…"
              className="pl-9 bg-white/[0.04] border-white/[0.08] focus:border-brand/50 rounded-xl"/>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5">
              {(["tous","actifs","termines"] as const).map(f => (
                <button key={f} onClick={() => setFilterStatus(f)}
                  className={cn("px-3 py-1 rounded-md text-xs font-medium transition-all",
                    filterStatus===f ? "bg-white/[0.12] text-white" : "text-white/65 hover:text-white/70")}>
                  {f==="tous"?"Tous":f==="actifs"?"Actifs":"Terminés"}
                </button>
              ))}
            </div>
            <div className="flex rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5">
              <button onClick={() => setFilterPriority("tous")}
                className={cn("px-3 py-1 rounded-md text-xs font-medium transition-all",
                  filterPriority==="tous" ? "bg-white/[0.12] text-white" : "text-white/65 hover:text-white/70")}>
                Priorité
              </button>
              {priorities.map(p => (
                <button key={p.id} onClick={() => setFilterPriority(filterPriority===p.id?"tous":p.id)}
                  className={cn("px-3 py-1 rounded-md text-xs font-medium transition-all",
                    filterPriority===p.id ? "bg-white/[0.12] text-white" : "text-white/65 hover:text-white/70")}
                  style={{ color:filterPriority===p.id ? p.color : undefined }}>
                  {p.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5">
              <button onClick={() => setFilterCategory("tous")}
                className={cn("px-3 py-1 rounded-md text-xs font-medium transition-all",
                  filterCategory==="tous" ? "bg-white/[0.12] text-white" : "text-white/65 hover:text-white/70")}>
                Catégorie
              </button>
              {taskCategories.map(c => (
                <button key={c.id} onClick={() => setFilterCategory(filterCategory===c.id?"tous":c.id)}
                  className={cn("px-3 py-1 rounded-md text-xs font-medium transition-all",
                    filterCategory===c.id ? "bg-white/[0.12] text-white" : "text-white/65 hover:text-white/70")}
                  style={{ color:filterCategory===c.id ? c.color : undefined }}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          {filtersActive && (
            <div className="text-xs text-white/55 flex items-center gap-1">
              <GripVertical className="h-3 w-3"/>
              Le drag & drop est désactivé pendant une recherche ou un filtre
            </div>
          )}
        </motion.div>
      )}

      {/* LISTE */}
      {todos.length > 0 && (
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.15 }}
          className="rounded-2xl border border-white/[0.07] bg-white/[0.02] backdrop-blur-md overflow-hidden">

          {!filtersActive && todos.length > 1 && (
            <div className="px-5 py-2 border-b border-white/[0.04] flex items-center gap-1.5">
              <GripVertical className="h-3 w-3 text-white/55"/>
              <span className="text-xs text-white/55">Glisse les tâches pour les réordonner</span>
            </div>
          )}

          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-brand"/>
            </div>
          ) : filtered.length===0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-white/55 gap-2">
              <Sparkles className="h-6 w-6 opacity-40"/>
              <p className="text-xs">Aucune tâche trouvée</p>
            </div>
          ) : filtersActive ? (
            <div className="divide-y divide-white/[0.04]">
              <AnimatePresence>
                {filtered.map(todo => {
                  const catColor = getCategoryColor(todo.category)
                  const priColor = getPriorityColor(todo.priority)
                  const isDisappearing = disappearingIds.has(todo.id)
                  return (
                    <motion.div key={todo.id}
                      layout
                      initial={{ opacity:1 }}
                      animate={isDisappearing ? { opacity:0, x:-100, height:0 } : { opacity:1, x:0 }}
                      transition={{ duration:0.9 }}
                      className={cn("flex items-center gap-3 px-5 py-4 group transition-colors hover:bg-white/[0.02]")}>
                      <div className="w-4 flex-shrink-0"/>
                      <button onClick={() => handleToggle(todo)} aria-label={todo.completed ? `Rouvrir : ${todo.title}` : `Terminer : ${todo.title}`} className="flex-shrink-0 transition-transform hover:scale-110">
                        {todo.completed
                          ? <CheckCircle2 style={{ width:20, height:20 }} className="text-green-400"/>
                          : <Circle style={{ width:20, height:20 }} className="text-white/55 hover:text-white/50"/>}
                      </button>
                      <div className="w-1 h-10 rounded-full flex-shrink-0" style={{ backgroundColor:catColor }}/>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-medium text-white/90 truncate transition-all duration-300",
                          todo.completed && "line-through text-white/55")}>{todo.title}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-xs rounded-full px-2 py-0.5 font-medium"
                            style={{ backgroundColor:catColor+"1f", color:"var(--ink)" }}>
                            <Tag className="h-2.5 w-2.5" style={{ color:catColor }}/>{taskCategories.find(c => c.id===todo.category)?.name}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-2">
                            <Flag className="h-2.5 w-2.5" style={{ color:priColor }}/>{priorities.find(p => p.id===todo.priority)?.name}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setEditingTodo(todo)} aria-label="Modifier"
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-white/55 hover:text-white/80 hover:bg-white/[0.08] transition-all">
                          <Edit3 className="h-3.5 w-3.5"/>
                        </button>
                        <button onClick={() => handleDelete(todo.id)} aria-label="Supprimer"
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-white/55 hover:text-red-400 hover:bg-red-500/10 transition-all">
                          <Trash2 className="h-3.5 w-3.5"/>
                        </button>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={todos.map(t => t.id)} strategy={verticalListSortingStrategy}>
                <AnimatePresence>
                  {todos.map(todo => (
                    <SortableTodoRow key={todo.id} todo={todo}
                      onToggle={() => handleToggle(todo)}
                      onEdit={() => setEditingTodo(todo)}
                      onDelete={() => handleDelete(todo.id)}
                      disappearing={disappearingIds.has(todo.id)}
                    />
                  ))}
                </AnimatePresence>
              </SortableContext>
            </DndContext>
          )}
        </motion.div>
      )}

      {/* MODALS */}
      <AnimatePresence>
        {showAdd && (
          <Modal title="Nouvelle tâche" onClose={() => setShowAdd(false)}>
            <TodoForm values={newTodo} onChange={setNewTodo}
              onSubmit={() => handleAdd()} onCancel={() => setShowAdd(false)} label="Créer la tâche"/>
          </Modal>
        )}
        {editingTodo && (
          <Modal title="Modifier la tâche" onClose={() => setEditingTodo(null)}>
            <TodoForm values={editingTodo} onChange={v => setEditingTodo({...editingTodo,...v})}
              onSubmit={handleUpdate} onCancel={() => setEditingTodo(null)} label="Enregistrer"/>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}

function Modal({ title, children, onClose }: { title:string; children:React.ReactNode; onClose:()=>void }) {
  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor:"rgba(0,0,0,0.7)", backdropFilter:"blur(8px)" }}
      onClick={e => { if (e.target===e.currentTarget) onClose() }}>
      <motion.div initial={{ scale:0.94, y:16, opacity:0 }} animate={{ scale:1, y:0, opacity:1 }}
        exit={{ scale:0.94, y:8, opacity:0 }} transition={{ type:"spring", stiffness:400, damping:30 }}
        className="w-full max-w-md rounded-2xl border border-white/[0.1] overflow-hidden"
        style={{ background:"var(--surface)", backdropFilter:"blur(24px)", boxShadow:"0 24px 80px rgba(0,0,0,0.6)" }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.07]">
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <motion.button aria-label="Fermer" whileHover={{ scale:1.1, rotate:90 }} whileTap={{ scale:0.9 }} onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-white/65 hover:text-white hover:bg-white/[0.08] transition-colors">
            <X className="h-4 w-4" aria-hidden="true"/>
          </motion.button>
        </div>
        <div className="p-6">{children}</div>
      </motion.div>
    </motion.div>
  )
}

function TodoForm({ values, onChange, onSubmit, onCancel, label }: {
  values: { title:string; category:string; priority:string; due_date:string }
  onChange: (v: typeof values) => void
  onSubmit: () => void
  onCancel: () => void
  label: string
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-white/65 uppercase tracking-wider">Titre de la tâche</label>
        <Input value={values.title} onChange={e => onChange({...values,title:e.target.value})}
          placeholder="Qu'est-ce qui doit être fait ?"
          className="bg-white/[0.04] border-white/[0.08] focus:border-brand/50 rounded-xl"
          autoFocus onKeyDown={e => e.key==="Enter" && onSubmit()}/>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/65 uppercase tracking-wider">Catégorie</label>
          <select value={values.category} onChange={e => onChange({...values,category:e.target.value})}
            className="w-full rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-brand/50 appearance-none cursor-pointer">
            {taskCategories.map(c => <option key={c.id} value={c.id} className="bg-zinc-900">{c.name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/65 uppercase tracking-wider">Priorité</label>
          <select value={values.priority} onChange={e => onChange({...values,priority:e.target.value})}
            className="w-full rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-brand/50 appearance-none cursor-pointer">
            {priorities.map(p => <option key={p.id} value={p.id} className="bg-zinc-900">{p.name}</option>)}
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-white/65 uppercase tracking-wider">Date d'échéance</label>
        <Input type="date" value={values.due_date} onChange={e => onChange({...values,due_date:e.target.value})}
          className="bg-white/[0.04] border-white/[0.08] focus:border-brand/50 rounded-xl"/>
      </div>
      <div className="flex gap-3 pt-2">
        <motion.button whileHover={{ scale:1.02 }} whileTap={{ scale:0.98 }} onClick={onSubmit}
          className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-on-brand bg-brand hover:bg-brand-hover shadow-lg transition-all">
          {label}
        </motion.button>
        <motion.button whileHover={{ scale:1.02 }} whileTap={{ scale:0.98 }} onClick={onCancel}
          className="px-5 py-2.5 rounded-xl text-sm font-medium text-white/50 bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] hover:text-white/80 transition-all">
          Annuler
        </motion.button>
      </div>
    </div>
  )
}


// ── Page : tâches ponctuelles + routine quotidienne ─────────────────────────
export default function TasksPage() {
  const [tab, setTab] = useState<"taches" | "routine">("taches")
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("vue") === "routine") setTab("routine")
  }, [])
  function choose(t: "taches" | "routine") {
    setTab(t)
    const url = t === "routine" ? "/tasks?vue=routine" : "/tasks"
    window.history.replaceState(null, "", url)
  }
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHero kicker="Organiser · Tâches" icon={ListChecks}
        title={tab === "taches" ? <>Ce qui reste à faire, <Em>sans rien oublier.</Em></> : <>Ta routine, <Em>chaque jour la même.</Em></>}
        sub={tab === "taches" ? "Devoirs, exposés, fiches à rendre : note-les ici, classe-les par priorité, coche-les une fois faits." : "Les petites habitudes qui tiennent une journée de révision debout. Elles se remettent à zéro chaque matin."}
        actions={
          <div className="flex rounded-full bg-[rgba(255,255,255,.1)] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,.16)]" role="tablist" aria-label="Vue">
            {([["taches","À faire"],["routine","Routine quotidienne"]] as const).map(([id,label]) => (
              <button key={id} role="tab" aria-selected={tab===id} onClick={() => choose(id)}
                className={cn("relative rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  tab===id ? "text-[#121110]" : "text-[rgba(255,255,255,.78)] hover:text-[#fff]")}>
                {tab===id && <motion.span layoutId="tasks-tab" className="absolute inset-0 rounded-full bg-[#fff]" transition={{ type:"spring", stiffness:420, damping:34 }} />}
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
        } />
      {tab === "taches" ? <OneOffTasks/> : <DailyRoutine/>}
    </div>
  )
}

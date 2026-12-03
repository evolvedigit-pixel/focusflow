"use client"

// Salle d'étude : timer partagé entre amis, rejoint par un lien.
// L'état du timer vit dans la table study_rooms (diffusée en temps réel) ;
// la présence (qui est là, sur quoi il travaille) passe par Supabase Realtime.

import { createClient } from "@/lib/supabase/client"

export type Room = {
  id: string; code: string; name: string; host_id: string; focus_min: number
  status: "idle" | "running" | "paused"; phase: "focus" | "break"
  ends_at: string | null; remaining_sec: number | null; cycle: number; updated_at: string
}
export type Person = { user_id: string; name: string; avatar_url: string | null; level: number; streak: number; joined_at: string }
export type Presence = { user_id: string; name: string; avatar_url: string | null; level: number; subject: string; online_at: string }
export type RoomAction = "start" | "pause" | "reset" | "duration" | "advance"

export const REACTIONS = ["🔥", "💪", "👏", "☕"] as const

const ROOM_COLS = "id, code, name, host_id, focus_min, status, phase, ends_at, remaining_sec, cycle, updated_at"

export function inviteUrl(code: string) {
  return `${typeof window !== "undefined" ? window.location.origin : ""}/rejoindre/${code}`
}

export async function createRoom(name: string, minutes: number): Promise<{ id: string; code: string } | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("create_room", { p_name: name, p_minutes: minutes })
  if (error) { console.error(error); return null }
  return data as { id: string; code: string }
}

export async function joinRoom(code: string): Promise<{ id?: string; code?: string; error?: string }> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("join_room", { p_code: code })
  if (error) { console.error(error); return { error: "reseau" } }
  return data as { id?: string; code?: string; error?: string }
}

export async function leaveRoom(id: string) {
  const supabase = createClient()
  await supabase.rpc("leave_room", { p_room: id })
}

export async function getRoom(id: string): Promise<Room | null> {
  const supabase = createClient()
  const { data } = await supabase.from("study_rooms").select(ROOM_COLS).eq("id", id).maybeSingle()
  return (data as Room) ?? null
}

export async function getMyRooms(): Promise<Room[]> {
  const supabase = createClient()
  const { data } = await supabase.from("study_rooms").select(ROOM_COLS).order("updated_at", { ascending: false }).limit(20)
  return (data ?? []) as Room[]
}

export async function getPeople(roomId: string): Promise<Person[]> {
  const supabase = createClient()
  const { data } = await supabase.rpc("room_people", { p_room: roomId })
  return (data ?? []) as Person[]
}

export async function roomControl(roomId: string, action: RoomAction, opts: { minutes?: number; expected?: string | null } = {}): Promise<Room | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("room_control", {
    p_room: roomId, p_action: action, p_minutes: opts.minutes ?? null, p_expected: opts.expected ?? null,
  })
  if (error) { console.error(error); return null }
  return data as Room
}

/** Secondes restantes, en tenant compte du décalage d'horloge avec le serveur */
export function secondsLeft(room: Room, now: number, skewMs: number) {
  if (room.status === "running" && room.ends_at) return Math.max(0, Math.ceil((Date.parse(room.ends_at) - (now + skewMs)) / 1000))
  if (room.status === "paused") return room.remaining_sec ?? room.focus_min * 60
  return room.focus_min * 60
}

/** Durée totale de la phase en cours, en secondes (pour la barre de progression) */
export function phaseLength(room: Room) {
  if (room.phase === "break") return (room.cycle % 4 === 0 ? 15 : 5) * 60
  return room.focus_min * 60
}

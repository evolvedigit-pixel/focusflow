"use client"

// Sons de fin de session, synthétisés (aucun fichier à télécharger).
import type { EndSound } from "@/lib/prefs"

export const END_SOUNDS: { id: EndSound; label: string }[] = [
  { id: "carillon", label: "Carillon" },
  { id: "cloche", label: "Cloche de temple" },
  { id: "doux", label: "Doux" },
  { id: "aucun", label: "Aucun" },
]

function tone(ctx: AudioContext, out: AudioNode, freq: number, start: number, dur: number, peak: number, type: OscillatorType = "sine") {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(peak, start + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0008, start + dur)
  osc.connect(gain); gain.connect(out)
  osc.start(start); osc.stop(start + dur + 0.05)
}

export function playEndSound(kind: EndSound, volume = 0.7) {
  if (kind === "aucun" || volume <= 0) return
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const master = ctx.createGain()
    master.gain.value = Math.min(1, Math.max(0, volume)) * 1.3
    master.connect(ctx.destination)
    const t = ctx.currentTime + 0.02
    if (kind === "carillon") {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ctx, master, f, t + i * 0.18, 0.7, 0.22))
      tone(ctx, master, 1318.5, t + 1.1, 1.1, 0.28)
    } else if (kind === "cloche") {
      // Grosse cloche : fondamentale grave + partiels inharmoniques qui résonnent longtemps
      ;[[196, 0.34, 4.2], [392.8, 0.16, 3.2], [523, 0.1, 2.6], [781, 0.06, 1.8], [1046, 0.04, 1.2]].forEach(([f, p, d]) =>
        tone(ctx, master, f, t, d, p))
      ;[[196, 0.22, 3.6], [392.8, 0.1, 2.8], [523, 0.07, 2.2]].forEach(([f, p, d]) => tone(ctx, master, f, t + 2.4, d, p))
    } else {
      // Doux : deux notes de flûte, montantes
      tone(ctx, master, 587.33, t, 1.2, 0.16, "triangle")
      tone(ctx, master, 880, t + 0.45, 1.6, 0.14, "triangle")
    }
    setTimeout(() => ctx.close().catch(() => {}), 7000)
  } catch {}
}

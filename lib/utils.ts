import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Typographie française : espace fine insécable avant ? ! : ; » et après «, pour qu'aucun signe ne se retrouve seul en début de ligne */
export function fr(s: string) {
  return s.replace(/ ([?!:;»])/g, "\u202F$1").replace(/« /g, "«\u202F")
}

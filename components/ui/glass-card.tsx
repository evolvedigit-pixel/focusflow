"use client"

import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  hover?: boolean
  glow?: "purple" | "cyan" | "none"
}

export function GlassCard({
  children,
  className,
  hover = true,
  glow = "none",
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={hover ? { y: -3, transition: { type: "spring", stiffness: 380, damping: 26 } } : undefined}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "rounded-[1.5rem] border border-line bg-surface shadow-[var(--shadow)]",
        hover && "transition-[box-shadow,border-color] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] hover:border-line-strong hover:shadow-[0_24px_48px_-28px_rgba(0,0,0,.35)]",
        glow === "purple" && "shadow-[0_0_60px_var(--glow)]",
        glow === "cyan" && "shadow-[0_0_60px_var(--glow)]",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  )
}

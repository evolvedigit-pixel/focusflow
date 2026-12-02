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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "rounded-2xl border border-line bg-panel backdrop-blur-xl shadow-[0_18px_40px_rgba(120,50,90,0.08)]",
        "transition-all duration-300",
        hover && "hover:border-[color-mix(in_srgb,var(--brand)_30%,transparent)]",
        glow === "purple" && "shadow-[0_0_60px_color-mix(in_srgb,var(--brand)_18%,transparent)]",
        glow === "cyan" && "shadow-[0_0_60px_rgba(34,211,238,0.15)]",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  )
}

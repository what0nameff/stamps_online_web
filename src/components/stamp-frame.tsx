import type { CSSProperties, ReactNode } from "react"
import { cn } from "@/lib/cn"

type Ground = "card" | "ink" | "vermilion" | "paper"

const groundClass: Record<Ground, string> = {
  card: "bg-card text-ink",
  paper: "bg-paper text-ink",
  ink: "bg-ink text-paper",
  vermilion: "bg-vermilion text-on-vermilion",
}

export function StampFrame({
  children,
  className,
  faceClassName,
  ground = "card",
  perforated = true,
  style,
}: {
  children: ReactNode
  className?: string
  faceClassName?: string
  ground?: Ground
  perforated?: boolean
  /** Optional paper colour for the outer perforation margin and the face padding (studio proof). */
  style?: CSSProperties
}) {
  return (
    <div className={cn(perforated && "stamp-perf", groundClass[ground], className)} style={style}>
      <div className={cn("h-full", groundClass[ground], faceClassName)} style={style}>{children}</div>
    </div>
  )
}

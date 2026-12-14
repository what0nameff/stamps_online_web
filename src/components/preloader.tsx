import { useEffect, useRef, useState } from "react"
import { tx, useLang } from "@/lib/lang"

const PLATES = [
  { en: "Copenhagen", zh: "哥本哈根", line: "30.12.2025", motif: "horn" },
  { en: "Hong Kong", zh: "香港", line: "2.20", motif: "harbour" },
  { en: "Sweden", zh: "瑞典", line: "11", motif: "pine" },
] as const

type Motif = (typeof PLATES)[number]["motif"]

export function Preloader() {
  const { lang } = useLang()
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<"in" | "out" | "done">("in")
  const timers = useRef<number[]>([])

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const spin = window.setInterval(() => {
      setIndex((current) => (current + 1) % PLATES.length)
    }, reduce ? 1100 : 900)
    const hold = reduce ? 900 : 4200
    timers.current = [
      window.setTimeout(() => setPhase("out"), hold),
      window.setTimeout(() => setPhase("done"), hold + 680),
    ]
    return () => {
      window.clearInterval(spin)
      timers.current.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  function openLetter() {
    timers.current.forEach((id) => window.clearTimeout(id))
    setPhase("out")
    timers.current = [window.setTimeout(() => setPhase("done"), 680)]
  }

  if (phase === "done") return null

  const plate = PLATES[index]

  return (
    <div className={`preloader ${phase === "out" ? "preloader-out" : ""}`} role="status" aria-live="polite">
      <div className="paper-creases" />
      <div className="relative z-10 flex w-full max-w-lg flex-col items-center px-6">
        <p className="font-sans text-xs tracking-[0.22em] text-vermilion uppercase">
          {tx(lang, "Sorting the mail", "正在分揀信件")}
        </p>
        <MailScene motif={plate.motif} />
        <p className="font-display text-3xl">{tx(lang, plate.en, plate.zh)}</p>
        <p className="mt-1 font-sans text-xs tracking-[0.18em] text-muted uppercase tabular-nums">{plate.line}</p>
        <div className="mt-5 flex gap-2" aria-hidden="true">
          {PLATES.map((item, hole) => (
            <span
              key={item.en}
              className={`block h-3 w-3 rounded-full border border-ink ${hole === index ? "bg-vermilion" : "bg-paper"}`}
            />
          ))}
        </div>
        <button type="button" className="relative z-20 mt-8 h-11 border border-ink px-4 font-sans text-sm" onClick={openLetter}>
          {tx(lang, "Open the letter", "拆信")}
        </button>
      </div>
    </div>
  )
}

function MailScene({ motif }: { motif: Motif }) {
  return (
    <svg className="preload-svg" viewBox="0 0 480 280" role="img" aria-label="A letter is opened, stamped, and cancelled">
      <ellipse className="preload-shadow" cx="240" cy="248" rx="108" ry="10" />
      <g className="preload-letter">
        <rect x="168" y="46" width="144" height="168" fill="var(--color-card)" stroke="currentColor" strokeWidth="1.4" />
        <path className="ink-draw ink-draw-a" d="M186 78 H292" />
        <path className="ink-draw ink-draw-b" d="M186 96 H270" />
        <path className="ink-draw ink-draw-c" d="M186 114 H284" />
        <g transform="translate(0 -36)">
          <g className="stamp-drop">
            <rect x="248" y="132" width="52" height="66" fill="var(--color-paper)" stroke="currentColor" strokeWidth="1.2" />
            <Perforation x={248} y={132} w={52} h={66} />
            <Motif motif={motif} />
          </g>
          <g className="postmark-spin">
            <circle className="postmark-draw" cx="274" cy="164" r="22" />
            <path className="postmark-draw postmark-draw-late" d="M256 164 H292" />
            <text x="274" y="168" textAnchor="middle" fill="var(--color-vermilion)" fontSize="7" fontFamily="Outfit, sans-serif">
              30.12
            </text>
          </g>
        </g>
      </g>
      <g className="preload-envelope">
        <path d="M128 168 H352 V246 H128 Z" fill="var(--color-sand)" stroke="currentColor" strokeWidth="1.6" />
        <path className="flap-draw" d="M128 168 L240 214 L352 168" />
      </g>
    </svg>
  )
}

function Motif({ motif }: { motif: Motif }) {
  if (motif === "harbour") {
    return (
      <path
        className="motif-in"
        d="M258 176 H290 M262 176 V164 H272 V176 M276 176 V158 H286 V176 M260 160 C270 152 282 152 290 160"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      />
    )
  }
  if (motif === "pine") {
    return (
      <path
        className="motif-in"
        d="M274 154 L262 176 H270 L260 186 H288 L278 176 H286 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      />
    )
  }
  return (
    <g className="motif-in" fill="none" stroke="currentColor" strokeWidth="1.1">
      <circle cx="274" cy="168" r="12" />
      <circle cx="274" cy="168" r="7" />
      <path d="M262 168 H286" />
    </g>
  )
}

function Perforation({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const dots: Array<[number, number]> = []
  const nx = 6
  const ny = 8
  for (let i = 0; i < nx; i++) {
    const cx = x + (w * i) / (nx - 1)
    dots.push([cx, y], [cx, y + h])
  }
  for (let i = 1; i < ny - 1; i++) {
    const cy = y + (h * i) / (ny - 1)
    dots.push([x, cy], [x + w, cy])
  }
  return (
    <g className="perf-punch">
      {dots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="1.35" fill="var(--color-paper)" />
      ))}
    </g>
  )
}

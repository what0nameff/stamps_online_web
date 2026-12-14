export type Ground = "card" | "vermilion" | "ink"
export type Motif =
  | "harbour"
  | "petals"
  | "pen"
  | "envelope"
  | "rings"
  | "hummingbird"
  | "rose"
  | "ship"
  | "spires"
  | "kangaroo"
  | "moon"
  | "mountain"
  | "butterfly"
  | "leaf"
  | "sun"
export type Perf = "fine" | "none"

export type KeptStamp = {
  id: string
  to: string
  value: string
  place: string
  ground: Ground
  motif: Motif
  perf: Perf
  picture?: string
  finish?: string
  keptAt?: string
}

export const LOCAL_STAMPS = "postmark.designs.v1"
export const LOCAL_DIARY = "postmark.diary.v1"

const GROUNDS: Ground[] = ["card", "vermilion", "ink"]
const MOTIFS: Motif[] = ["harbour", "petals", "pen", "envelope", "rings", "hummingbird", "rose", "ship", "spires", "kangaroo", "moon", "mountain", "butterfly", "leaf", "sun"]
const PERFS: Perf[] = ["fine", "none"]

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.slice(0, max) : ""
}

export function asStamp(value: unknown): KeptStamp | null {
  if (!value || typeof value !== "object") return null
  const row = value as Partial<KeptStamp>
  if (!GROUNDS.includes(row.ground as Ground)) return null
  if (!MOTIFS.includes(row.motif as Motif)) return null
  if (!PERFS.includes(row.perf as Perf)) return null
  const id = typeof row.id === "string" && row.id.length > 0 && row.id.length < 80 ? row.id : ""
  const picture = clip(row.picture, 280000)
  const finish = tidyFinish(row.finish)
  return {
    id,
    to: clip(row.to, 42),
    value: clip(row.value, 12),
    place: clip(row.place, 24),
    ground: row.ground as Ground,
    motif: row.motif as Motif,
    perf: row.perf as Perf,
    ...(picture.startsWith("data:image/jpeg;base64,") || picture.startsWith("data:image/png;base64,") ? { picture } : {}),
    ...(finish ? { finish } : {}),
  }
}

const HEX = /^#[0-9a-fA-F]{6}$/
const FRAMES = ["double", "single", "dotted", "none", "ornate", "oval"]
const EDGES = ["classic", "fine", "scallop", "straight", "deckle", "burnt"]
const MATERIALS = ["cotton", "linen", "vellum", "kraft", "recycled", "gloss", "parchment", "watercolour"]
const FORMATS = ["portrait", "landscape", "square"]
const CANCELS = ["wave", "round", "date", "airmail", "star", "flower", "lines", "none"]

export type StampFinish = {
  bg: string
  ink: string
  line: string
  frame: string
  edge: string
  material: string
  format: string
  cancel: string
  cancelInk: string
  opacity: string
  markText: string
}

export function packFinish(row: Partial<StampFinish>) {
  const bg = HEX.test(row.bg ?? "") ? (row.bg as string).toLowerCase() : ""
  const ink = HEX.test(row.ink ?? "") ? (row.ink as string).toLowerCase() : ""
  const line = HEX.test(row.line ?? "") ? (row.line as string).toLowerCase() : ""
  if (!bg || !ink || !line) return ""
  const finish: StampFinish = {
    bg,
    ink,
    line,
    frame: FRAMES.includes(row.frame ?? "") ? (row.frame as string) : "double",
    edge: EDGES.includes(row.edge ?? "") ? (row.edge as string) : "classic",
    material: MATERIALS.includes(row.material ?? "") ? (row.material as string) : "cotton",
    format: FORMATS.includes(row.format ?? "") ? (row.format as string) : "portrait",
    cancel: CANCELS.includes(row.cancel ?? "") ? (row.cancel as string) : "none",
    cancelInk: HEX.test(row.cancelInk ?? "") ? (row.cancelInk as string).toLowerCase() : "#540b0e",
    opacity: String(Math.min(100, Math.max(15, Number(row.opacity) || 65))),
    markText: (row.markText ?? "").replace(/[<>]/g, "").slice(0, 22),
  }
  return JSON.stringify(finish)
}

function tidyFinish(value: unknown) {
  if (typeof value !== "string" || value.length > 500) return ""
  if (value.startsWith("{")) {
    try {
      return packFinish(JSON.parse(value) as Partial<StampFinish>)
    } catch {
      return ""
    }
  }
  const old = /^#[0-9a-fA-F]{6}\|#(?:[0-9a-fA-F]{6})\|#(?:[0-9a-fA-F]{6})\|(double|single|dotted|none)\|(classic|fine|scallop|straight|deckle)\|(cotton|linen|kraft|gloss)$/.exec(value)
  if (!old) return ""
  const [bg, ink, line, frame, edge, material] = value.split("|")
  return packFinish({ bg, ink, line, frame, edge, material, format: "portrait", cancel: "none", cancelInk: "#540b0e", opacity: "65", markText: "" })
}

export function readFinish(stamp: KeptStamp): StampFinish | null {
  if (!stamp.finish) return null
  try {
    return JSON.parse(stamp.finish) as StampFinish
  } catch {
    return null
  }
}

export function readLocalStamps(): KeptStamp[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_STAMPS) ?? "[]") as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.map(asStamp).filter((item): item is KeptStamp => item != null).slice(0, 8)
  } catch {
    return []
  }
}

export function readLocalDiary() {
  return (localStorage.getItem(LOCAL_DIARY) ?? "").slice(0, 600)
}

export function askSignIn() {
  window.dispatchEvent(new Event("postmark-open-account"))
}

export function keptWhen(iso: string | undefined, lang: "en" | "zh") {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(lang === "zh" ? "zh-HK" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function downloadStamp(stamp: KeptStamp, look?: { bg: string; ink: string; line: string }) {
  const svg = stampSvg(stamp, look)
  const blob = new Blob([svg], { type: "image/svg+xml" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${(stamp.to || "stamp").replace(/[^\w.-]+/g, "-").slice(0, 24) || "stamp"}.svg`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function stampSvg(stamp: KeptStamp, look?: { bg: string; ink: string; line: string }) {
  const ground = look?.bg ?? (stamp.ground === "ink" ? "#1c1612" : stamp.ground === "vermilion" ? "#c23a2e" : "#fbf7ef")
  const ink = look?.ink ?? (stamp.ground === "card" ? "#1c1612" : "#fff6f2")
  const safe = (value: string) =>
    value.replaceAll("&", "&").replaceAll("<", "<").replaceAll(">", ">")
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600" viewBox="0 0 480 600">
  <rect width="480" height="600" fill="${ground}"/>
  <rect x="28" y="28" width="424" height="544" fill="none" stroke="${ink}" stroke-width="2"/>
  <text x="48" y="92" fill="${ink}" font-family="Georgia, serif" font-size="42">${safe(stamp.value)}</text>
  <text x="432" y="80" fill="${ink}" font-family="Arial, sans-serif" font-size="14" text-anchor="end" letter-spacing="3">${safe(stamp.place)}</text>
  <text x="240" y="520" fill="${ink}" font-family="Georgia, serif" font-size="36" text-anchor="middle">${safe(stamp.to || "—")}</text>
  <text x="240" y="560" fill="${ink}" font-family="Arial, sans-serif" font-size="12" text-anchor="middle" letter-spacing="4">${safe(stamp.motif)}</text>
</svg>`
}

/** A typed account name. Not an email address, and nothing is sent to it. */
export function accountEmail(raw: string) {
  const value = raw.trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/.test(value)) return ""
  return `${value}@users.postmark.local`
}

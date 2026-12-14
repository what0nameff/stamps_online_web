/** Keep in sync with the @theme tokens in src/styles.css. */
export const PALETTE = {
  paper: "#f4efe4",
  card: "#fbf7ef",
  sand: "#e7dcc8",
  ink: "#1c1612",
  muted: "#6f655b",
  line: "#e0d3c0",
  vermilion: "#c23a2e",
  onVermilion: "#fff6f2",
} as const

export function mix(a: string, b: string, t: number): string {
  const pa = hex(a)
  const pb = hex(b)
  const u = Math.min(1, Math.max(0, t))
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * u))
  return `rgb(${c[0]} ${c[1]} ${c[2]})`
}

function hex(value: string): [number, number, number] {
  const n = value.replace("#", "")
  return [
    parseInt(n.slice(0, 2), 16),
    parseInt(n.slice(2, 4), 16),
    parseInt(n.slice(4, 6), 16),
  ]
}

import rawText from "@/data/postal.json?raw"
import { liveArray } from "@/lib/live"
import { COUNTRIES, COUNTRY, type Region } from "@/data/countries"

export type MeasureKey =
  | "lettersPerPerson"
  | "lettersThousands"
  | "uspLettersPerPerson"
  | "uspLettersThousands"
  | "parcelsPerPerson"
  | "parcelsThousands"
  | "outboundLettersThousands"
  | "inboundLettersThousands"
  | "uspStaff"
  | "offices"
  | "letterBoxes"

export type MetricKey =
  | "lettersPerPerson"
  | "parcelsPerPerson"
  | "letterBoxes"
  | "offices"
  | "uspLettersPerPerson"

export type PostalRow = {
  iso: string
  year: number
} & Partial<Record<MeasureKey, number>>

type FileShape = { source: string; rows: PostalRow[] }

const file = JSON.parse(rawText) as FileShape

let rows: PostalRow[] = file.rows

export function applyPostalRows(next: PostalRow[]) {
  rows = next
}

export const SOURCE = file.source
export const ROWS: PostalRow[] = liveArray(() => rows)
export const YEAR_MIN = 2012
export const YEAR_MAX = 2024
export const YEARS = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MIN + i)

export const METRICS: MetricKey[] = [
  "lettersPerPerson",
  "parcelsPerPerson",
  "uspLettersPerPerson",
  "letterBoxes",
  "offices",
]

export const MEASURES: MeasureKey[] = [
  "lettersPerPerson",
  "lettersThousands",
  "uspLettersPerPerson",
  "uspLettersThousands",
  "parcelsPerPerson",
  "parcelsThousands",
  "outboundLettersThousands",
  "inboundLettersThousands",
  "uspStaff",
  "offices",
  "letterBoxes",
]

const RATE = new Set<MeasureKey>([
  "lettersPerPerson",
  "uspLettersPerPerson",
  "parcelsPerPerson",
])

export function isRate(key: MeasureKey) {
  return RATE.has(key)
}

export function countryName(iso: string, lang: "en" | "zh") {
  const c = COUNTRY[iso]
  return c ? c[lang] : iso
}

export function inRegion(region: Region | "all") {
  if (region === "all") return COUNTRIES
  return COUNTRIES.filter((c) => c.region === region)
}

export function valueOf(row: PostalRow | undefined, key: MeasureKey): number | null {
  if (!row) return null
  const v = row[key]
  return typeof v === "number" ? v : null
}

export function rowAt(iso: string, year: number) {
  return ROWS.find((r) => r.iso === iso && r.year === year)
}

export type Point = { year: number; value: number }

export function series(iso: string, key: MeasureKey): Point[] {
  const points: Point[] = []
  for (const row of ROWS) {
    if (row.iso !== iso) continue
    const value = valueOf(row, key)
    if (value == null) continue
    points.push({ year: row.year, value })
  }
  points.sort((a, b) => a.year - b.year)
  return points
}

export function endpoints(points: Point[]) {
  if (points.length === 0) return null
  const from = points[0]
  const to = points[points.length - 1]
  if (!from || !to || from.year === to.year) return { from, to, pct: null as number | null }
  return { from, to, pct: ((to.value - from.value) / from.value) * 100 }
}

export function changeOver(iso: string, key: MeasureKey, y0: number, y1: number) {
  const lo = Math.min(y0, y1)
  const hi = Math.max(y0, y1)
  return endpoints(series(iso, key).filter((p) => p.year >= lo && p.year <= hi))
}

export function formatNum(n: number, digits: number) {
  return new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(n)
}

export function formatMetric(n: number, key: MeasureKey) {
  return formatNum(n, isRate(key) ? 1 : 0)
}

export function formatPct(n: number) {
  const r = Math.round(n * 10) / 10
  const sign = r > 0 ? "+" : ""
  return `${sign}${r.toFixed(1)}%`
}

export function lineFrame(isos: string[], key: MetricKey) {
  return YEARS.map((year) => {
    const row: Record<string, number | null> & { year: number } = { year }
    for (const iso of isos) {
      row[iso] = valueOf(rowAt(iso, year), key)
    }
    return row
  })
}

export function downloadCsv() {
  const headers = [
    "iso",
    "country_en",
    "country_zh",
    "region",
    "year",
    "letters_per_person",
    "letters_thousand_items",
    "usp_letters_per_person",
    "usp_letters_thousand_items",
    "parcels_per_person",
    "parcels_thousand_items",
    "outbound_letters_thousand_items",
    "inbound_letters_thousand_items",
    "usp_staff_headcount",
    "offices",
    "letter_boxes",
  ]
  const keys: MeasureKey[] = [
    "lettersPerPerson",
    "lettersThousands",
    "uspLettersPerPerson",
    "uspLettersThousands",
    "parcelsPerPerson",
    "parcelsThousands",
    "outboundLettersThousands",
    "inboundLettersThousands",
    "uspStaff",
    "offices",
    "letterBoxes",
  ]
  const lines = [headers.join(",")]
  for (const row of ROWS) {
    const c = COUNTRY[row.iso]
    const cells = [
      row.iso,
      csv(c?.en ?? ""),
      csv(c?.zh ?? ""),
      c?.region ?? "",
      String(row.year),
      ...keys.map((k) => (row[k] == null ? "" : String(row[k]))),
    ]
    lines.push(cells.join(","))
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "postmark-dg-grow-postal-2012-2024.csv"
  a.click()
  URL.revokeObjectURL(url)
}

function csv(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}

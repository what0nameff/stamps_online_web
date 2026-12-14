export type Plate = {
  id: string
  title: string
  region: string
  year: number
  era: string
  theme: string
  themes?: string[]
  commemorative?: string
  denomination?: string
  face_value_num?: number | null
  currency?: string
  series?: string
  issued_on?: string
  printing?: string
  paper?: string
  format?: string
  catalog?: string
  front_thumb_url?: string
  description?: string
  perforation?: string
  item_id?: string
  confidence?: string
}

export type FilterKey = "year" | "era" | "theme" | "region" | "commemorative" | "denomination"

export type CabinetFilters = Record<FilterKey, string>

export const EMPTY_FILTERS: CabinetFilters = {
  year: "All",
  era: "All",
  theme: "All",
  region: "All",
  commemorative: "All",
  denomination: "All",
}

/** LastDodo catalogue size, not a print run. Slug is the public area page. */
export const LASTDODO: Record<string, readonly [number, string]> = {
  Netherlands: [33376, "100293-netherlands"],
  Switzerland: [8223, "100963-switzerland"],
  India: [4418, "434603-india"],
  Singapore: [2386, "153047-singapore"],
  France: [36273, "100633-france"],
  "South Korea": [2737, "215483-south-korea"],
  Japan: [17197, "210857-japan"],
}

export function matchPlate(plate: Plate, filters: CabinetFilters, query: string, skip?: FilterKey) {
  if (query) {
    const hay = [
      plate.id,
      plate.item_id,
      plate.title,
      plate.region,
      plate.theme,
      plate.commemorative,
      plate.series,
      plate.catalog,
      ...(plate.themes ?? []),
    ]
      .join(" ")
      .toLowerCase()
    if (!hay.includes(query)) return false
  }
  const checks: Array<[FilterKey, string]> = [
    ["year", String(plate.year)],
    ["era", plate.era],
    ["theme", plate.theme],
    ["region", plate.region],
    ["commemorative", plate.commemorative ?? ""],
    ["denomination", plate.denomination ?? ""],
  ]
  return checks.every(([key, value]) => key === skip || filters[key] === "All" || filters[key] === value)
}

export function countBy(plates: Plate[], key: "region" | "theme" | "era" | "year" | "currency" | "denomination") {
  const map = new Map<string, number>()
  for (const plate of plates) {
    const value = key === "year" ? String(plate.year) : (plate[key] ?? "")
    if (!value) continue
    map.set(value, (map.get(value) ?? 0) + 1)
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

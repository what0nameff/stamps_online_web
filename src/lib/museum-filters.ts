import { EMPTY_FILTERS, type CabinetFilters, type FilterKey } from "@/lib/archive"

const KEY = "postmark-museum-filters"
export const MUSEUM_FILTERS_EVENT = "postmark-museum-filters"

export function readMuseumFilters(): CabinetFilters {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return { ...EMPTY_FILTERS }
    return { ...EMPTY_FILTERS, ...(JSON.parse(raw) as Partial<CabinetFilters>) }
  } catch {
    return { ...EMPTY_FILTERS }
  }
}

export function writeMuseumFilters(filters: CabinetFilters) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(filters))
  } catch {
    /* ignore quota / private mode */
  }
  window.dispatchEvent(new CustomEvent(MUSEUM_FILTERS_EVENT, { detail: filters }))
}

export function setMuseumFilter(key: FilterKey, value: string) {
  const next = { ...readMuseumFilters(), [key]: value }
  writeMuseumFilters(next)
  return next
}

export function toggleMuseumFilter(key: FilterKey, value: string) {
  const current = readMuseumFilters()
  return setMuseumFilter(key, current[key] === value ? "All" : value)
}

export function resetMuseumFilters() {
  const empty = { ...EMPTY_FILTERS }
  writeMuseumFilters(empty)
  return empty
}

export function chipLabel(key: string) {
  if (key === "year") return "Year"
  return key
}

export function shortRegion(name: string) {
  return name
    .replace("United Kingdom (Illegal / Unofficial)", "UK (Unofficial)")
    .replace("United Kingdom", "UK")
    .replace("United States", "US")
}

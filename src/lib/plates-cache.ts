import { loadCabinet, type CabinetLoad } from "@/lib/cabinet-fn"
import type { Plate } from "@/lib/archive"

export type PlatesBundle = { plates: Plate[]; source: "postgres" | "file" }

let cabinetInflight: Promise<CabinetLoad> | null = null
let fileInflight: Promise<Plate[]> | null = null
let fileCached: Plate[] | null = null
let bundleCached: PlatesBundle | null = null

/** One in-flight /serverFn for the whole session — Museum and Analytics share it. */
export function fetchCabinetOnce(): Promise<CabinetLoad> {
  if (!cabinetInflight) {
    cabinetInflight = loadCabinet().catch((error) => {
      cabinetInflight = null
      throw error
    })
  }
  return cabinetInflight
}

/** One parse of /static/stamp-archive.json for the whole session. */
export function fetchArchiveFileOnce(): Promise<Plate[]> {
  if (fileCached) return Promise.resolve(fileCached)
  if (!fileInflight) {
    fileInflight = fetch("/static/stamp-archive.json")
      .then(async (response) => {
        if (!response.ok) throw new Error("archive")
        const rows = (await response.json()) as Plate[]
        fileCached = rows
        return rows
      })
      .catch((error) => {
        fileInflight = null
        throw error
      })
  }
  return fileInflight
}

/**
 * Museum / Analytics path: prefer a full postgres cabinet (≥2000), else the site file.
 * Result is memoized so switching spreads does not re-download 4MB.
 */
export async function loadPlatesForCabinet(): Promise<PlatesBundle> {
  if (bundleCached) return bundleCached
  try {
    const loaded = await fetchCabinetOnce()
    if (loaded.source === "postgres" && loaded.plates.length >= 2000) {
      bundleCached = { plates: loaded.plates as Plate[], source: "postgres" }
      return bundleCached
    }
  } catch {
    /* fall through to the site file */
  }
  const plates = await fetchArchiveFileOnce()
  bundleCached = { plates, source: "file" }
  return bundleCached
}

/** Daily Picks / maps: any non-empty postgres set, else the site file. */
export async function loadPlatesPreferPostgres(): Promise<Plate[]> {
  try {
    const loaded = await fetchCabinetOnce()
    if (loaded.source === "postgres" && loaded.plates.length > 0) return loaded.plates as Plate[]
  } catch {
    /* fall through */
  }
  return fetchArchiveFileOnce()
}

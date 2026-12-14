import rawText from "@/data/global.json?raw"
import { liveArray, liveMap } from "@/lib/live"

export type IncomeBand = "high" | "middle" | "low"
export type Development = "developed" | "developing" | "unclassified"
export type MapLens = "letters" | "income" | "development" | "places"

export type CountryClass = {
  iso: string
  iso3: string
  mapId: string
  en: string
  zh: string
  incomeId: string
  incomeEn: string
  incomeZh: string
  band: IncomeBand
  bandZh: string
  wbRegion: string
  unRegion: string
  unSubregion: string
  development: Development
  developmentZh: string
  ldc: boolean
  postalIso: string
}

export type UpuRegion = {
  id: string
  en: string
  zh: string
  kind: "world" | "developing" | "industrialized"
  year: number
  domesticLetterBillion: number | null
  domesticLetterChangePct: number | null
  internationalLetterBillion: number | null
  revenueBillionSdr: number | null
  revenueChangePct: number | null
  homeDeliveryPct: number | null
  collectAtOfficePct: number | null
  noServicePct: number | null
  officesPer100k: number | null
  letterSharePct: number | null
  parcelSharePct: number | null
  expressSharePct: number | null
  staffMillion: number | null
}

export type VolumeIndex = {
  series: string
  zh: string
  year: number
  index: number
}

type RawCountry = {
  iso: string
  iso3: string
  map_id: string
  country_en: string
  country_zh: string
  wb_income_id: string
  wb_income_en: string
  wb_income_zh: string
  income_band: IncomeBand
  income_band_zh: string
  wb_region: string
  un_region: string
  un_subregion: string
  un_development: Development
  un_development_zh: string
  ldc: string
  postal_iso: string
}

type RawRegion = {
  group_id: string
  group_en: string
  group_zh: string
  group_kind: UpuRegion["kind"]
  year: number
  domestic_letter_billion: number | ""
  domestic_letter_change_2015_2024_pct: number | ""
  international_letter_billion: number | ""
  revenue_billion_sdr: number | ""
  revenue_change_2015_2024_pct: number | ""
  home_delivery_pct: number | ""
  collect_at_office_pct: number | ""
  no_service_pct: number | ""
  offices_per_100k: number | ""
  median_do_letter_share_pct: number | ""
  median_do_parcel_share_pct: number | ""
  median_do_express_share_pct: number | ""
  staff_million: number | ""
}

type RawIndex = { series: string; series_zh: string; year: number; index_2015: number }

type FileShape = { retrieved: string; countries: RawCountry[]; regions: RawRegion[]; index: RawIndex[] }

const file = JSON.parse(rawText) as FileShape

function num(value: number | "" | null | undefined): number | null {
  return value === "" || value == null ? null : value
}

function mapCountry(row: RawCountry): CountryClass {
  return {
    iso: row.iso,
    iso3: row.iso3,
    mapId: row.map_id,
    en: row.country_en,
    zh: row.country_zh,
    incomeId: row.wb_income_id,
    incomeEn: row.wb_income_en,
    incomeZh: row.wb_income_zh,
    band: row.income_band,
    bandZh: row.income_band_zh,
    wbRegion: row.wb_region,
    unRegion: row.un_region,
    unSubregion: row.un_subregion,
    development: row.un_development,
    developmentZh: row.un_development_zh,
    ldc: row.ldc === "true",
    postalIso: row.postal_iso,
  }
}

function mapRegion(row: RawRegion): UpuRegion {
  return {
    id: row.group_id,
    en: row.group_en,
    zh: row.group_zh,
    kind: row.group_kind,
    year: row.year,
    domesticLetterBillion: num(row.domestic_letter_billion),
    domesticLetterChangePct: num(row.domestic_letter_change_2015_2024_pct),
    internationalLetterBillion: num(row.international_letter_billion),
    revenueBillionSdr: num(row.revenue_billion_sdr),
    revenueChangePct: num(row.revenue_change_2015_2024_pct),
    homeDeliveryPct: num(row.home_delivery_pct),
    collectAtOfficePct: num(row.collect_at_office_pct),
    noServicePct: num(row.no_service_pct),
    officesPer100k: num(row.offices_per_100k),
    letterSharePct: num(row.median_do_letter_share_pct),
    parcelSharePct: num(row.median_do_parcel_share_pct),
    expressSharePct: num(row.median_do_express_share_pct),
    staffMillion: num(row.staff_million),
  }
}

function mapIndex(row: RawIndex): VolumeIndex {
  return {
    series: row.series,
    zh: row.series_zh,
    year: row.year,
    index: row.index_2015,
  }
}

export const CLASS_RETRIEVED = file.retrieved

function indexClasses(list: CountryClass[]) {
  const byIso = new Map(list.map((row) => [row.iso, row]))
  const byPostal = new Map(list.filter((row) => row.postalIso).map((row) => [row.postalIso, row]))
  const byMap = new Map<string, CountryClass>()
  for (const row of list) {
    if (!row.mapId) continue
    byMap.set(row.mapId, row)
    byMap.set(row.mapId.padStart(3, "0"), row)
  }
  return { byIso, byPostal, byMap }
}

let classes = file.countries.map(mapCountry)
let classIndex = indexClasses(classes)
let regions = file.regions.map(mapRegion)
let regionBars = regions.filter((row) => row.id !== "world")
let volumeIndex = file.index.map(mapIndex)

export function applyGlobalTables(next: { classes: CountryClass[]; regions: UpuRegion[]; index: VolumeIndex[] }) {
  if (next.classes === classes && next.regions === regions && next.index === volumeIndex) return
  classes = next.classes
  classIndex = indexClasses(classes)
  regions = next.regions
  regionBars = regions.filter((row) => row.id !== "world")
  volumeIndex = next.index
}

export const CLASSES: CountryClass[] = liveArray(() => classes)
export const CLASS_BY_ISO = liveMap(() => classIndex.byIso)
export const CLASS_BY_POSTAL = liveMap(() => classIndex.byPostal)
export const CLASS_BY_MAP = liveMap(() => classIndex.byMap)

export function findClass(iso: string) {
  return CLASS_BY_ISO.get(iso) ?? CLASS_BY_POSTAL.get(iso) ?? null
}

export const UPU_REGIONS: UpuRegion[] = liveArray(() => regions)
export const UPU_REGION_BARS: UpuRegion[] = liveArray(() => regionBars)
export const VOLUME_INDEX: VolumeIndex[] = liveArray(() => volumeIndex)

export function letterIndexFrame() {
  const years = [...new Set(VOLUME_INDEX.filter((row) => row.series.endsWith("letters")).map((row) => row.year))].sort(
    (a, b) => a - b,
  )
  return years.map((year) => {
    const domestic = VOLUME_INDEX.find((row) => row.series === "domestic_letters" && row.year === year)
    const international = VOLUME_INDEX.find((row) => row.series === "international_letters" && row.year === year)
    return {
      year,
      domestic: domestic?.index ?? null,
      international: international?.index ?? null,
    }
  })
}

import { Pool } from "pg"
import type { CountryClass, Development, IncomeBand, UpuRegion, VolumeIndex } from "@/lib/global"
import type { MeasureKey, PostalRow } from "@/lib/model"

const POSTAL_COLUMNS = [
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
] as const

const CLASS_COLUMNS = [
  "iso",
  "iso3",
  "map_id",
  "country_en",
  "country_zh",
  "wb_income_id",
  "wb_income_en",
  "wb_income_zh",
  "income_band",
  "income_band_zh",
  "wb_region",
  "un_region",
  "un_subregion",
  "un_development",
  "un_development_zh",
  "ldc",
  "postal_iso",
] as const

const REGION_COLUMNS = [
  "group_id",
  "group_en",
  "group_zh",
  "group_kind",
  "year",
  "domestic_letter_billion",
  "domestic_letter_change_2015_2024_pct",
  "international_letter_billion",
  "revenue_billion_sdr",
  "revenue_change_2015_2024_pct",
  "home_delivery_pct",
  "collect_at_office_pct",
  "no_service_pct",
  "offices_per_100k",
  "median_do_letter_share_pct",
  "median_do_parcel_share_pct",
  "median_do_express_share_pct",
  "staff_million",
  "source",
] as const

const INDEX_COLUMNS = ["series", "series_zh", "year", "index_2015", "source"] as const

const MEASURES: [string, MeasureKey][] = [
  ["letters_per_person", "lettersPerPerson"],
  ["letters_thousand_items", "lettersThousands"],
  ["usp_letters_per_person", "uspLettersPerPerson"],
  ["usp_letters_thousand_items", "uspLettersThousands"],
  ["parcels_per_person", "parcelsPerPerson"],
  ["parcels_thousand_items", "parcelsThousands"],
  ["outbound_letters_thousand_items", "outboundLettersThousands"],
  ["inbound_letters_thousand_items", "inboundLettersThousands"],
  ["usp_staff_headcount", "uspStaff"],
  ["offices", "offices"],
  ["letter_boxes", "letterBoxes"],
]

const TABLES = {
  postal_country_year: POSTAL_COLUMNS,
  country_class: CLASS_COLUMNS,
  upu_region_2024: REGION_COLUMNS,
  upu_volume_index: INDEX_COLUMNS,
} as const

export type PostalLoad =
  | { source: "file" }
  | {
      source: "postgres"
      rows: PostalRow[]
      classes: CountryClass[]
      regions: UpuRegion[]
      index: VolumeIndex[]
    }

type PgEnv = {
  host: string
  port: number
  user: string
  password: string
  database: string
}

function pgEnv(): PgEnv | null {
  const names = ["PGHOST", "PGUSER", "PGPASSWORD", "PGDATABASE"] as const
  const set = names.filter((name) => (process.env[name] ?? "") !== "")
  if (set.length === 0 && !(process.env.PGPORT ?? "").trim()) return null
  const missing = names.filter((name) => !(process.env[name] ?? "").trim() && name !== "PGPASSWORD")
  const passwordMissing = (process.env.PGPASSWORD ?? "") === ""
  if (missing.length > 0 || passwordMissing) {
    const absent = [...missing, ...(passwordMissing ? ["PGPASSWORD"] : [])]
    throw new Error(
      `Postgres env incomplete. Missing ${absent.join(", ")}. Use PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE.`,
    )
  }
  const port = Number((process.env.PGPORT ?? "").trim() || "5432")
  if (!Number.isInteger(port) || port <= 0) throw new Error("PGPORT must be an integer")
  return {
    host: process.env.PGHOST!.trim(),
    port,
    user: process.env.PGUSER!.trim(),
    password: process.env.PGPASSWORD ?? "",
    database: process.env.PGDATABASE!.trim(),
  }
}

const globalRef = globalThis as typeof globalThis & { __postmarkPool__?: Pool }

function poolFor(env: PgEnv) {
  globalRef.__postmarkPool__ ??= new Pool({
    host: env.host,
    port: env.port,
    user: env.user,
    password: env.password,
    database: env.database,
  })
  return globalRef.__postmarkPool__
}

function num(value: unknown): number | null {
  if (value == null || value === "") return null
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : null
}

function text(value: unknown) {
  return value == null ? "" : String(value).trim()
}

function band(value: unknown): IncomeBand {
  const v = text(value)
  if (v === "high" || v === "middle" || v === "low") return v
  throw new Error(`income_band must be high, middle, or low, got ${v}`)
}

function development(value: unknown): Development {
  const v = text(value)
  if (v === "developed" || v === "developing" || v === "unclassified") return v
  throw new Error(`un_development must be developed, developing, or unclassified, got ${v}`)
}

function kind(value: unknown): UpuRegion["kind"] {
  const v = text(value)
  if (v === "world" || v === "developing" || v === "industrialized") return v
  throw new Error(`group_kind must be world, developing, or industrialized, got ${v}`)
}

async function expectColumns(pool: Pool) {
  const found = await pool.query<{ table_name: string; column_name: string }>(
    `select table_name, column_name
     from information_schema.columns
     where table_schema = 'public'
       and table_name = any($1::text[])`,
    [Object.keys(TABLES)],
  )
  const have = new Set(found.rows.map((row) => `${row.table_name}.${row.column_name}`))
  const missing: string[] = []
  for (const [table, columns] of Object.entries(TABLES)) {
    for (const column of columns) {
      const key = `${table}.${column}`
      if (!have.has(key)) missing.push(key)
    }
  }
  if (missing.length > 0) {
    throw new Error(`Postgres is missing columns: ${missing.join(", ")}`)
  }
}

export async function readPostalTables(): Promise<PostalLoad> {
  const env = pgEnv()
  if (!env) return { source: "file" }
  const pool = poolFor(env)
  try {
    await expectColumns(pool)
    const [postal, classes, regions, index] = await Promise.all([
      pool.query(
        `select btrim(iso) as iso, country_en, country_zh, region, year,
                letters_per_person, letters_thousand_items,
                usp_letters_per_person, usp_letters_thousand_items,
                parcels_per_person, parcels_thousand_items,
                outbound_letters_thousand_items, inbound_letters_thousand_items,
                usp_staff_headcount, offices, letter_boxes
         from postal_country_year
         order by iso, year`,
      ),
      pool.query(
        `select btrim(iso) as iso, btrim(iso3) as iso3, map_id,
                country_en, country_zh,
                wb_income_id, wb_income_en, wb_income_zh,
                income_band, income_band_zh,
                wb_region, un_region, un_subregion,
                un_development, un_development_zh,
                ldc, btrim(postal_iso) as postal_iso
         from country_class
         order by iso`,
      ),
      pool.query(
        `select group_id, group_en, group_zh, group_kind, year,
                domestic_letter_billion, domestic_letter_change_2015_2024_pct,
                international_letter_billion, revenue_billion_sdr, revenue_change_2015_2024_pct,
                home_delivery_pct, collect_at_office_pct, no_service_pct, offices_per_100k,
                median_do_letter_share_pct, median_do_parcel_share_pct, median_do_express_share_pct,
                staff_million
         from upu_region_2024
         order by group_id`,
      ),
      pool.query(
        `select series, series_zh, year, index_2015
         from upu_volume_index
         order by series, year`,
      ),
    ])
    if (postal.rows.length === 0) throw new Error("postal_country_year is empty")
    if (classes.rows.length === 0) throw new Error("country_class is empty")
    if (regions.rows.length === 0) throw new Error("upu_region_2024 is empty")
    if (index.rows.length === 0) throw new Error("upu_volume_index is empty")
    return {
      source: "postgres",
      rows: postal.rows.map(mapPostal),
      classes: classes.rows.map(mapClass),
      regions: regions.rows.map(mapRegion),
      index: index.rows.map(mapVolume),
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`postgres ${env.user}@${env.host}:${env.port}/${env.database}: ${message}`)
  }
}

function mapPostal(row: Record<string, unknown>): PostalRow {
  const year = num(row.year)
  if (year == null) throw new Error(`postal_country_year.year is empty for ${text(row.iso)}`)
  const out: PostalRow = { iso: text(row.iso), year }
  for (const [column, key] of MEASURES) {
    const value = num(row[column])
    if (value != null) out[key] = value
  }
  return out
}

function mapClass(row: Record<string, unknown>): CountryClass {
  const mapId = row.map_id == null ? "" : String(row.map_id)
  return {
    iso: text(row.iso),
    iso3: text(row.iso3),
    mapId,
    en: text(row.country_en),
    zh: text(row.country_zh),
    incomeId: text(row.wb_income_id),
    incomeEn: text(row.wb_income_en),
    incomeZh: text(row.wb_income_zh),
    band: band(row.income_band),
    bandZh: text(row.income_band_zh),
    wbRegion: text(row.wb_region),
    unRegion: text(row.un_region),
    unSubregion: text(row.un_subregion),
    development: development(row.un_development),
    developmentZh: text(row.un_development_zh),
    ldc: row.ldc === true || row.ldc === "true" || row.ldc === "t",
    postalIso: text(row.postal_iso),
  }
}

function mapRegion(row: Record<string, unknown>): UpuRegion {
  const year = num(row.year)
  if (year == null) throw new Error(`upu_region_2024.year is empty for ${text(row.group_id)}`)
  return {
    id: text(row.group_id),
    en: text(row.group_en),
    zh: text(row.group_zh),
    kind: kind(row.group_kind),
    year,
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

function mapVolume(row: Record<string, unknown>): VolumeIndex {
  const year = num(row.year)
  const index = num(row.index_2015)
  if (year == null || index == null) throw new Error(`upu_volume_index row is incomplete for ${text(row.series)}`)
  return {
    series: text(row.series),
    zh: text(row.series_zh),
    year,
    index,
  }
}

export type StampPlateRow = {
  id: string
  title: string
  region: string
  year: number
  era: string
  theme: string
  themes: string[]
  commemorative: string
  denomination: string
  face_value_num: number | null
  currency: string
  series: string
  issued_on: string
  printing: string
  paper: string
  format: string
  catalog: string
  front_thumb_url: string
  description: string
  perforation: string
  item_id: string
}

export async function readStampPlates(): Promise<{ source: "postgres"; plates: StampPlateRow[] } | { source: "file" }> {
  const env = pgEnv()
  if (!env) return { source: "file" }
  const pool = poolFor(env)
  const found = await pool.query<{ name: string | null }>(`select to_regclass('public.stamp_plate') as name`)
  if (!found.rows[0]?.name) return { source: "file" }
  const result = await pool.query(
    `select id, title, region, year, era, theme, themes, commemorative, denomination,
            face_value_num, currency, series, issued_on, printing, paper, format,
            catalog, front_thumb_url, description, perforation, item_id
     from stamp_plate
     order by year desc, region, title`,
  )
  if (result.rows.length === 0) return { source: "file" }
  return {
    source: "postgres",
    plates: result.rows.map((row) => {
      const year = num(row.year)
      if (year == null) throw new Error(`stamp_plate.year is empty for ${text(row.id)}`)
      const themes = text(row.themes)
      return {
        id: text(row.id),
        title: text(row.title),
        region: text(row.region),
        year,
        era: text(row.era),
        theme: text(row.theme),
        themes: themes ? themes.split(" · ").filter(Boolean) : [],
        commemorative: text(row.commemorative),
        denomination: text(row.denomination),
        face_value_num: num(row.face_value_num),
        currency: text(row.currency),
        series: text(row.series),
        issued_on: text(row.issued_on),
        printing: text(row.printing),
        paper: text(row.paper),
        format: text(row.format),
        catalog: text(row.catalog),
        front_thumb_url: text(row.front_thumb_url),
        description: text(row.description),
        perforation: text(row.perforation),
        item_id: text(row.item_id),
      }
    }),
  }
}

import { createServerFn } from "@tanstack/react-start"
import { authMiddleware } from "@/lib/auth/middleware"
import type { StampPlateRow } from "@/lib/postal-query.server"

export type CabinetLoad = { source: "postgres"; plates: StampPlateRow[] } | { source: "file" }

export type KeptPlate = {
  id: string
  plateId: string
  title: string
  region: string
  year: number | null
  denomination: string
  thumbUrl: string
  keptAt: string
}

export const loadCabinet = createServerFn({ method: "GET" }).handler(async (): Promise<CabinetLoad> => {
  const { readStampPlates } = await import("./postal-query.server")
  return readStampPlates()
})

const PLATE_CAP = 48

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

function asKeep(data: unknown) {
  const row = data && typeof data === "object" ? (data as Record<string, unknown>) : {}
  const plateId = clip(row.plateId, 80)
  const title = clip(row.title, 180)
  if (!plateId || !title) throw new Error("Bad plate")
  const year = typeof row.year === "number" && Number.isFinite(row.year) ? Math.round(row.year) : null
  return {
    plateId,
    title,
    region: clip(row.region, 80),
    year,
    denomination: clip(row.denomination, 80),
    thumbUrl: clip(row.thumbUrl, 400),
  }
}

function mapKept(row: Record<string, unknown>): KeptPlate {
  const raw = row.created_at
  const keptAt = raw instanceof Date ? raw.toISOString() : typeof raw === "string" ? raw : ""
  const year = typeof row.year === "number" ? row.year : row.year == null || row.year === "" ? null : Number(row.year)
  return {
    id: String(row.id ?? ""),
    plateId: String(row.plate_id ?? ""),
    title: String(row.title ?? ""),
    region: String(row.region ?? ""),
    year: year != null && Number.isFinite(year) ? year : null,
    denomination: String(row.denomination ?? ""),
    thumbUrl: String(row.thumb_url ?? ""),
    keptAt,
  }
}

async function readKept(userId: string): Promise<KeptPlate[]> {
  const { getSql } = await import("@/lib/db")
  const sql = await getSql()
  const rows = await sql<Record<string, unknown>>`
    select id, plate_id, title, region, year, denomination, thumb_url, created_at
    from kept_plate
    where user_id = ${userId}
    order by created_at desc
    limit ${PLATE_CAP}
  `
  return rows.map(mapKept)
}

export const loadKeptPlates = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => readKept(context.userId))

export const saveKeptPlate = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(asKeep)
  .handler(async ({ data, context }) => {
    const { getSql } = await import("@/lib/db")
    const sql = await getSql()
    const id = crypto.randomUUID()
    await sql`
      insert into kept_plate (id, user_id, plate_id, title, region, year, denomination, thumb_url)
      values (${id}, ${context.userId}, ${data.plateId}, ${data.title}, ${data.region}, ${data.year}, ${data.denomination}, ${data.thumbUrl})
      on conflict (user_id, plate_id) do nothing
    `
    await sql`
      delete from kept_plate
      where user_id = ${context.userId}
        and id in (
          select id from (
            select id from kept_plate
            where user_id = ${context.userId}
            order by created_at desc
            offset ${PLATE_CAP}
          ) extra
        )
    `
    return readKept(context.userId)
  })

export const removeKeptPlate = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    const id = data && typeof data === "object" && "id" in data ? (data as { id?: unknown }).id : ""
    if (typeof id !== "string" || id.length < 8 || id.length > 80) throw new Error("Bad plate")
    return { id }
  })
  .handler(async ({ data, context }) => {
    const { getSql } = await import("@/lib/db")
    const sql = await getSql()
    await sql`
      delete from kept_plate
      where id = ${data.id} and user_id = ${context.userId}
    `
    return readKept(context.userId)
  })

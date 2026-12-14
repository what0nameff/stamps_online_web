import { createServerFn } from "@tanstack/react-start"
import { authMiddleware } from "@/lib/auth/middleware"
import { asStamp, type KeptStamp } from "@/lib/keeps"

type KeepsPayload = { stamps: KeptStamp[]; diary: string }

function mapStamp(row: Record<string, unknown>): KeptStamp | null {
  const stamp = asStamp({
    id: row.id,
    to: row.recipient,
    value: row.face_value,
    place: row.place,
    ground: row.ground,
    motif: row.motif,
    perf: row.perf,
    picture: row.picture,
    finish: row.finish,
  })
  if (!stamp) return null
  const raw = row.created_at
  const keptAt = raw instanceof Date ? raw.toISOString() : typeof raw === "string" ? raw : ""
  return keptAt ? { ...stamp, keptAt } : stamp
}

async function readFor(userId: string): Promise<KeepsPayload> {
  const { getSql } = await import("@/lib/db")
  const sql = await getSql()
  const stamps = await sql<Record<string, unknown>>`
    select id, recipient, face_value, place, ground, motif, perf, picture, finish, created_at
    from kept_stamp
    where user_id = ${userId}
    order by created_at desc
    limit 8
  `
  const diary = await sql<{ body: string }>`
    select body from user_diary where user_id = ${userId}
  `
  return {
    stamps: stamps.map(mapStamp).filter((item): item is KeptStamp => item != null),
    diary: diary[0]?.body ?? "",
  }
}

export const loadKeeps = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<KeepsPayload> => {
    return readFor(context.userId)
  })

export const saveKept = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    const stamp = asStamp(data)
    if (!stamp) throw new Error("Bad stamp")
    return stamp
  })
  .handler(async ({ data, context }) => {
    const { getSql } = await import("@/lib/db")
    const sql = await getSql()
    const id = crypto.randomUUID()
    await sql`
      insert into kept_stamp (id, user_id, recipient, face_value, place, ground, motif, perf, picture, finish)
      values (${id}, ${context.userId}, ${data.to}, ${data.value}, ${data.place}, ${data.ground}, ${data.motif}, ${data.perf}, ${data.picture ?? ""}, ${data.finish ?? ""})
    `
    await sql`
      delete from kept_stamp
      where user_id = ${context.userId}
        and id in (
          select id from (
            select id from kept_stamp
            where user_id = ${context.userId}
            order by created_at desc
            offset 8
          ) extra
        )
    `
    return readFor(context.userId)
  })

export const saveDiary = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    const body = data && typeof data === "object" && "body" in data ? (data as { body?: unknown }).body : ""
    return { body: typeof body === "string" ? body.slice(0, 600) : "" }
  })
  .handler(async ({ data, context }) => {
    const { getSql } = await import("@/lib/db")
    const sql = await getSql()
    await sql`
      insert into user_diary (user_id, body)
      values (${context.userId}, ${data.body})
      on conflict (user_id) do update set body = excluded.body, updated_at = now()
    `
    return { body: data.body }
  })

export const removeKept = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    const id = data && typeof data === "object" && "id" in data ? (data as { id?: unknown }).id : ""
    if (typeof id !== "string" || id.length < 8 || id.length > 80) throw new Error("Bad stamp")
    return { id }
  })
  .handler(async ({ data, context }) => {
    const { getSql } = await import("@/lib/db")
    const sql = await getSql()
    await sql`
      delete from kept_stamp
      where id = ${data.id} and user_id = ${context.userId}
    `
    return readFor(context.userId)
  })

export const importKeeps = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: unknown) => {
    const row = data && typeof data === "object" ? (data as { stamps?: unknown; diary?: unknown }) : {}
    const stamps = Array.isArray(row.stamps)
      ? row.stamps.map(asStamp).filter((item): item is KeptStamp => item != null).slice(0, 8)
      : []
    const diary = typeof row.diary === "string" ? row.diary.slice(0, 600) : ""
    return { stamps, diary }
  })
  .handler(async ({ data, context }) => {
    const { getSql } = await import("@/lib/db")
    const sql = await getSql()
    for (const stamp of data.stamps) {
      const id = stamp.id || crypto.randomUUID()
      await sql`
        insert into kept_stamp (id, user_id, recipient, face_value, place, ground, motif, perf, picture, finish)
        values (${id}, ${context.userId}, ${stamp.to}, ${stamp.value}, ${stamp.place}, ${stamp.ground}, ${stamp.motif}, ${stamp.perf}, ${stamp.picture ?? ""}, ${stamp.finish ?? ""})
        on conflict (id) do nothing
      `
    }
    if (data.diary) {
      await sql`
        insert into user_diary (user_id, body)
        values (${context.userId}, ${data.diary})
        on conflict (user_id) do update set body = excluded.body, updated_at = now()
      `
    }
    await sql`
      delete from kept_stamp
      where user_id = ${context.userId}
        and id in (
          select id from (
            select id from kept_stamp
            where user_id = ${context.userId}
            order by created_at desc
            offset 8
          ) extra
        )
    `
    return readFor(context.userId)
  })

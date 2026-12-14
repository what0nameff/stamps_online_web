import { createServerFn } from "@tanstack/react-start"
import type { PostalLoad } from "@/lib/postal-query.server"

export const loadPostalTables = createServerFn({ method: "GET" }).handler(async (): Promise<PostalLoad> => {
  const { readPostalTables } = await import("./postal-query.server")
  return readPostalTables()
})

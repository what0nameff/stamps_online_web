import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/stamps")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "kept" })
  },
})

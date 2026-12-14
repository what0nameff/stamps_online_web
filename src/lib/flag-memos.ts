/** Aged sticky-note flag images from the HTML prototype (server-relative). */
export const FLAG_MEMOS: { label: string; fileName: string; src: string; tilt: string }[] = [
  { label: "Hong Kong", fileName: "Hong Kong", src: "/book/final/hong-kong-147-records-img-src-4c84d24c92.webp", tilt: "-3deg" },
  { label: "UK", fileName: "United Kingdom", src: "/book/final/united-kingdom-506-records-img-src-d1ca46d316.webp", tilt: "2deg" },
  { label: "China", fileName: "China", src: "/book/final/china-311-records-img-src-01f8ee0d53.webp", tilt: "-1deg" },
  { label: "US", fileName: "United States", src: "/book/final/united-states-294-records-img-src-9ba3cbae8b.webp", tilt: "3deg" },
  { label: "Brazil", fileName: "Brazil", src: "/book/final/brazil-272-records-img-src-e3a7d16d5f.webp", tilt: "-2deg" },
  { label: "Canada", fileName: "Canada", src: "/book/final/canada-270-records-img-src-34c8064cc1.webp", tilt: "1deg" },
  { label: "Australia", fileName: "Australia", src: "/book/final/australia-268-records-img-src-272bca764d.webp", tilt: "-3deg" },
  { label: "India", fileName: "India", src: "/book/final/india-265-records-img-src-96ecf4acc9.webp", tilt: "2deg" },
  { label: "France", fileName: "France", src: "/book/final/france-224-records-img-src-c0caa3ed6f.webp", tilt: "-1deg" },
  { label: "Italy", fileName: "Italy", src: "/book/final/italy-207-records-img-src-a66d8bcc79.webp", tilt: "3deg" },
  { label: "Netherlands", fileName: "Netherlands", src: "/book/final/netherlands-99-records-img-src-9a18588250.webp", tilt: "-2deg" },
  { label: "Spain", fileName: "Spain", src: "/book/final/spain-97-records-img-src-ffcd91e2d1.webp", tilt: "1deg" },
  { label: "Japan", fileName: "Japan", src: "/book/final/japan-95-records-img-src-80aa573f21.webp", tilt: "-3deg" },
  { label: "South Korea", fileName: "South Korea", src: "/book/final/south-korea-94-records-img-src-c48b5a47c2.webp", tilt: "2deg" },
  { label: "Switzerland", fileName: "Switzerland", src: "/book/final/switzerland-93-records-img-src-49848ee1cc.webp", tilt: "-1deg" },
  { label: "Mexico", fileName: "Mexico", src: "/book/final/mexico-87-records-img-src-e960d6e527.webp", tilt: "3deg" },
  { label: "Singapore", fileName: "Singapore", src: "/book/final/singapore-82-records-img-src-e9782b47cd.webp", tilt: "-2deg" },
]

const BY_NAME = new Map(FLAG_MEMOS.flatMap((item) => [
  [item.fileName, item.src],
  [item.label, item.src],
]))

/** Hong Kong hero flag used when the profile already embeds one, as a fallback. */
export const HK_FLAG_SRC = "/book/final/hk-flag-img-src-c6c6020dbb.webp"

export function flagMemoSrc(name: string): string | null {
  return BY_NAME.get(name) ?? null
}

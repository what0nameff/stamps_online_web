import { useEffect, useMemo, useState } from "react"
import { countBy, type Plate } from "@/lib/archive"
import { loadPlatesPreferPostgres } from "@/lib/plates-cache"
import { tx, useLang } from "@/lib/lang"

const CONTINENTS = [
  { id: "Americas", en: "Americas", zh: "美洲", color: "#6f98a0" },
  { id: "Europe", en: "Europe", zh: "歐洲", color: "#3f646c" },
  { id: "Asia", en: "Asia", zh: "亞洲", color: "#c48a2a" },
  { id: "Africa", en: "Africa", zh: "非洲", color: "#2f4e56" },
  { id: "Oceania", en: "Oceania", zh: "大洋洲", color: "#c23a2e" },
] as const

const REGION_CONTINENT: Record<string, string> = {
  Canada: "Americas",
  Mexico: "Americas",
  "United Kingdom (Illegal / Unofficial)": "Europe",
  Netherlands: "Europe",
  France: "Europe",
  Switzerland: "Europe",
  Abkhazia: "Asia",
  India: "Asia",
  "Hong Kong": "Asia",
  Singapore: "Asia",
  "South Korea": "Asia",
  Japan: "Asia",
  Australia: "Oceania",
}

export function IssuerMap({ continent, onContinent }: { continent: string; onContinent: (id: string) => void }) {
  const { lang } = useLang()
  const [plates, setPlates] = useState<Plate[] | null>(null)
  const [region, setRegion] = useState("")

  useEffect(() => {
    let gone = false
    async function open() {
      try {
        const rows = await loadPlatesPreferPostgres()
        if (!gone) setPlates(rows)
      } catch {
        /* leave empty */
      }
    }
    void open()
    return () => {
      gone = true
    }
  }, [])

  const rows = useMemo(() => {
    const counts = countBy(plates ?? [], "region")
    return counts
      .map(([name, count]) => ({ name, count, continent: REGION_CONTINENT[name] ?? "" }))
      .filter((item) => !continent || item.continent === continent)
  }, [plates, continent])

  const chosen = rows.find((item) => item.name === region) ?? rows[0]
  const sample = (plates ?? []).filter((plate) => plate.region === chosen?.name)
  const years = sample.map((plate) => plate.year)
  const themes = countBy(sample, "theme")
  const eras = countBy(sample, "era")
  const themeMax = Math.max(1, themes[0]?.[1] ?? 1)

  function pickContinent(id: string) {
    const next = continent === id ? "" : id
    onContinent(next)
    setRegion("")
  }

  function pickRegion(name: string) {
    setRegion(name)
    window.dispatchEvent(new CustomEvent("postmark-museum-region", { detail: name }))
  }

  return (
    <div className="mt-8 border border-line bg-card p-4 md:p-6">
      <p className="font-sans text-[10px] tracking-[0.16em] text-vermilion uppercase">
        {tx(lang, "Issuing regions", "發行地")}
      </p>
      <h3 className="mt-2 font-display text-3xl">{tx(lang, "Postal authorities", "發行機構")}</h3>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        {tx(
          lang,
          "The colours match the map. Click a country of that colour, or a block here, then a region. The note shows catalogue records, the years, and the leading theme.",
          "顏色和上面的地圖相同。點該顏色的國家，或先點這裡的色塊，再選發行地。說明會列出目錄紀錄數、年份，以及最多的主題。",
        )}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={continent === ""}
          onClick={() => onContinent("")}
          className="h-11 border bg-card px-3 font-sans text-sm"
          style={{ borderColor: continent === "" ? "#c23a2e" : "#e0d3c0" }}
        >
          {tx(lang, "All regions", "全部地區")}
        </button>
        {CONTINENTS.map((item) => {
          const on = continent === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => pickContinent(item.id)}
              className="flex h-11 items-center gap-2 border bg-card px-3 text-left font-sans text-sm"
              style={{ borderColor: on ? "#c23a2e" : "#e0d3c0", color: "#1c1612" }}
            >
              <i className="inline-block h-2.5 w-2.5" style={{ background: on ? "#c23a2e" : item.color }} />
              {tx(lang, item.en, item.zh)}
            </button>
          )
        })}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <ul className="max-h-72 space-y-1 overflow-y-auto border border-line bg-paper p-2">
          {rows.length === 0 ? (
            <li className="px-2 py-3 text-sm text-muted">{tx(lang, "No records in this set.", "這一批裡沒有。")}</li>
          ) : (
            rows.map((item) => (
              <li key={item.name}>
                <button
                  type="button"
                  onClick={() => pickRegion(item.name)}
                  className={`flex w-full items-center justify-between px-2 py-2 text-left font-sans text-sm ${chosen?.name === item.name ? "bg-ink text-paper" : ""}`}
                >
                  <span>{item.name}</span>
                  <span className="tabular-nums">{item.count}</span>
                </button>
              </li>
            ))
          )}
        </ul>
        <div className="border border-line bg-paper p-4">
          {chosen ? (
            <>
              <h4 className="font-display text-2xl">{chosen.name}</h4>
              <p className="mt-2 text-sm text-muted">
                {sample.length} {tx(lang, "records", "筆")}
                {years.length ? ` · ${Math.min(...years)}–${Math.max(...years)}` : ""}
              </p>
              <p className="mt-2 text-sm">
                {tx(lang, "Leading theme", "最多的主題")}: {themes[0]?.[0] ?? "—"}
              </p>
              <div className="mt-3 space-y-2">
                {themes.map(([name, count]) => (
                  <div key={name}>
                    <div className="flex justify-between font-sans text-[11px]">
                      <span>{name}</span>
                      <span className="tabular-nums">{count}</span>
                    </div>
                    <div className="mt-1 h-1.5 bg-sand">
                      <div className="h-full bg-ink" style={{ width: `${(count / themeMax) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              {eras.length > 0 ? (
                <p className="mt-3 font-sans text-[11px] text-muted">
                  {eras.map(([name, count]) => `${name} ${count}`).join(" · ")}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted">{tx(lang, "Choose a colour block.", "先選一個色塊。")}</p>
          )}
        </div>
      </div>
    </div>
  )
}

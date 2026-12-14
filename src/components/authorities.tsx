import { useEffect, useMemo, useState } from "react"
import { countBy, type Plate } from "@/lib/archive"
import { loadPlatesPreferPostgres } from "@/lib/plates-cache"
import { AUTHORITIES_MAP } from "@/components/authorities-map"
import { tx, useLang } from "@/lib/lang"

const PINS: Record<string, [number, number, string, string, number, number]> = {
  "United Kingdom": [399.73, 98.55, "GB", "Europe", -15, -32],
  "United States": [190, 141, "US", "Americas", -15, 12],
  Canada: [240.19, 112.81, "CA", "Americas", -12, -15],
  Mexico: [190.73, 173.75, "MX", "Americas", 0, 17],
  Netherlands: [410.34, 96.51, "NL", "Europe", 20, -24],
  France: [404.96, 104.74, "FR", "Europe", -28, 14],
  Switzerland: [415.73, 109.22, "CH", "Europe", 22, 16],
  Abkhazia: [486.6, 118.48, "AB", "Asia", 13, -14],
  India: [562.98, 152.25, "IN", "Asia", -10, 17],
  China: [634, 139, "CN", "Asia", -12, -18],
  "Hong Kong": [641.03, 166.97, "HK", "Asia", 14, 13],
  Singapore: [619.18, 216.14, "SG", "Asia", 0, 17],
  "South Korea": [668.07, 131.22, "KR", "Asia", -17, -16],
  Japan: [694.9, 135.65, "JP", "Asia", 20, -10],
  Australia: [714.83, 302.04, "AU", "Oceania", 0, 17],
}

const CONTINENTS = [
  ["Americas", "#a9c0c4"],
  ["Europe", "#63848a"],
  ["Asia", "#e09f3e"],
  ["Africa", "#335c67"],
  ["Oceania", "#9e2a2b"],
] as const

const THEME_COLOR: Record<string, string> = {
  "Nature & Ecology": "#335c67",
  "People & History": "#9e2a2b",
  "Art & Culture": "#e09f3e",
  "Geography & Landscapes": "#c6a15a",
  "Science & Technology": "#8d97a3",
  "Society & Daily Life": "#6e4b3a",
  "Other & General": "#b08968",
}

export function Authorities() {
  const { lang } = useLang()
  const [plates, setPlates] = useState<Plate[] | null>(null)
  const [query, setQuery] = useState("")
  const [continent, setContinent] = useState("")
  const [region, setRegion] = useState("")

  useEffect(() => {
    let gone = false
    async function open() {
      try {
        const rows = await loadPlatesPreferPostgres()
        if (!gone) setPlates(rows)
      } catch {
        /* leave the list empty */
      }
    }
    void open()
    return () => {
      gone = true
    }
  }, [])

  const ranked = useMemo(() => countBy(plates ?? [], "region"), [plates])
  const visible = ranked.filter(([name]) => {
    const pin = PINS[name]
    if (continent && pin && pin[3] !== continent) return false
    if (continent && !pin) return false
    const q = query.trim().toLowerCase()
    return !q || `${name} ${pin?.[2] ?? ""} ${pin?.[3] ?? ""}`.toLowerCase().includes(q)
  })
  const selected = visible.find(([name]) => name === region)?.[0] ?? visible[0]?.[0] ?? ""
  const rows = (plates ?? []).filter((plate) => plate.region === selected)
  const themes = countBy(rows, "theme")
  const years = rows.map((plate) => plate.year)
  const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "—"

  return (
    <section id="authorities" className="folio">
      <img className="folio-scrap scrap-a" src="/assets/france.png" alt="" />
      <img className="folio-scrap scrap-b" src="/book/tab-4.png" alt="" />
      <div className="folio-spread">
        <article className="folio-page">
          <header className="folio-running">
            <span>FOLIO 05 — {tx(lang, "ISSUING ADMINISTRATIONS", "發行機構")}</span>
            <span>P. 009</span>
          </header>
          <div className="mt-2 flex items-end justify-between gap-3">
            <h2 className="folio-title">{tx(lang, "Postal Authorities", "Postal Authorities")}</h2>
            <button type="button" className="font-sans text-[11px] text-vermilion underline" onClick={() => { setQuery(""); setContinent(""); setRegion("") }}>
              {tx(lang, "All regions", "全部地區")}
            </button>
          </div>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={tx(lang, "Filter by country or administration", "按國家或機構篩選")}
            className="mt-3 h-9 w-full rounded-full border border-line bg-card px-3 font-sans text-xs"
          />
          <div className="auth-list">
            {visible.map(([name, count]) => (
              <button key={name} type="button" className={name === selected ? "is-on" : ""} onClick={() => setRegion(name)}>
                <span>{name}</span>
                <strong>{count}</strong>
              </button>
            ))}
          </div>
          <footer className="folio-foot">
            <span>{tx(lang, "Archive region index", "地區索引")}</span>
          </footer>
        </article>
        <article className="folio-page">
          <header className="folio-running">
            <span>{tx(lang, "CARTOGRAPHIC INDEX", "地圖索引")}</span>
            <span>P. 010</span>
          </header>
          <div
            className="auth-map"
            data-continent={continent}
            onClick={(event) => {
              const shape = (event.target as Element).closest("[data-continent]")
              const name = shape?.getAttribute("data-continent") ?? ""
              if (name) setContinent(name === continent ? "" : name)
            }}
          >
            <div dangerouslySetInnerHTML={{ __html: AUTHORITIES_MAP }} />
            <svg viewBox="0 0 800 380" className="auth-pins">
              {visible.map(([name, count]) => {
                const pin = PINS[name]
                if (!pin) return null
                const [x, y, code, , dx, dy] = pin
                const on = name === selected
                return (
                  <g key={name} onClick={() => setRegion(name)} style={{ cursor: "pointer" }}>
                    <title>{`${name} · ${count}`}</title>
                    <line x1={x} y1={y} x2={x + dx} y2={y + dy} stroke="#540b0e" strokeWidth="0.8" />
                    <circle cx={x} cy={y} r={on ? 5 : 3.5} fill={on ? "#9e2a2b" : "#335c67"} stroke="#fbf7ed" strokeWidth="2" />
                    <text x={x + dx} y={y + dy + 3} textAnchor="middle" fontSize="13" fontWeight="700" fill="#540b0e" stroke="#fbf7ed" strokeWidth="2.5" paintOrder="stroke">
                      {code}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {CONTINENTS.map(([name, color]) => (
              <button key={name} type="button" className={`map-filter ${continent === name ? "is-on" : ""}`} onClick={() => setContinent(continent === name ? "" : name)}>
                <i style={{ background: color }} />
                {tx(lang, name, name === "Americas" ? "美洲" : name === "Europe" ? "歐洲" : name === "Asia" ? "亞洲" : name === "Africa" ? "非洲" : "大洋洲")}
              </button>
            ))}
            <button type="button" className={`map-filter ${continent === "" ? "is-on" : ""}`} onClick={() => setContinent("")}>
              {tx(lang, "All regions", "全部")}
            </button>
          </div>
          <p className="mt-1 font-sans text-[10px] text-muted">{tx(lang, "Natural Earth coastlines. Pins mark the archive regions.", "海岸線是簡化的。針是這批檔案裡的地區。")}</p>
          {selected ? (
            <article className="archive-card">
              <h3 className="font-display text-2xl">{selected}</h3>
              <p className="font-sans text-xs text-muted">
                {rows.length} {tx(lang, "records", "筆")} · {span}
              </p>
              <ul className="mt-3 space-y-1.5">
                {themes.map(([name, count]) => (
                  <li key={name} className="grid grid-cols-[1fr_auto] items-center gap-2 font-sans text-xs">
                    <span>
                      {name}
                      <span className="mt-1 block h-1.5 bg-sand">
                        <span className="block h-full" style={{ width: `${(count / Math.max(1, themes[0]?.[1] ?? 1)) * 100}%`, background: THEME_COLOR[name] ?? "#335c67" }} />
                      </span>
                    </span>
                    <strong className="tabular-nums">{count}</strong>
                  </li>
                ))}
              </ul>
            </article>
          ) : null}
          <footer className="folio-foot">
            <span>{tx(lang, "Select a pin or a continent", "點一枚針，或一個大洲")}</span>
          </footer>
        </article>
      </div>
    </section>
  )
}

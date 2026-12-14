import { useEffect, useMemo, useRef, useState } from "react"
import { FlagMemoStrip } from "@/components/postal-file"
import { countBy, EMPTY_FILTERS, matchPlate, type CabinetFilters, type FilterKey, type Plate } from "@/lib/archive"
import { loadPlatesForCabinet } from "@/lib/plates-cache"
import { tx, useLang } from "@/lib/lang"
import {
  chipLabel,
  MUSEUM_FILTERS_EVENT,
  readMuseumFilters,
  resetMuseumFilters,
  setMuseumFilter,
  shortRegion,
  toggleMuseumFilter,
  writeMuseumFilters,
} from "@/lib/museum-filters"

const THEME_COLOR: Record<string, string> = {
  "People & History": "#335c67",
  "Nature & Ecology": "#9e2a2b",
  "Geography & Landscapes": "#c6a15a",
  "Science & Technology": "#8d97a3",
  "Art & Culture": "#d7c4a3",
  "Society & Daily Life": "#6e4b3a",
  "Other & General": "#e0b15a",
}

/** Prototype fixed theme order for donut, legend, stacked area, and heatmap columns. */
const THEME_ORDER = [
  "People & History",
  "Nature & Ecology",
  "Geography & Landscapes",
  "Science & Technology",
  "Art & Culture",
  "Society & Daily Life",
  "Other & General",
] as const

function themesInOrder(plates: Plate[]): Array<[string, number]> {
  const counted = countBy(plates, "theme")
  const map = new Map(counted)
  const ordered: Array<[string, number]> = []
  for (const name of THEME_ORDER) {
    if (map.has(name)) ordered.push([name, map.get(name)!])
  }
  for (const [name, count] of counted) {
    if (!(THEME_ORDER as readonly string[]).includes(name)) ordered.push([name, count])
  }
  return ordered
}

const RATES: Record<string, number> = {
  HKD: 1, USD: 7.8, AUD: 5.08, CAD: 5.76, CHF: 8.9, CNY: 1.08, EUR: 8.45,
  GBP: 9.92, INR: 0.094, JPY: 0.052, KRW: 0.0058, MXN: 0.45, RUB: 0.084, SGD: 5.79,
}

const UNITS: Record<string, [string, number]> = {
  "HK$ - Hong Kong dollar": ["HKD", 1],
  "¢ - United States cent": ["USD", 0.01],
  "$ - Australian dollar": ["AUD", 1],
  "c - Australian cent": ["AUD", 0.01],
  "$ - Canadian dollar": ["CAD", 1],
  "¢ - Canadian cent": ["CAD", 0.01],
  "Ct. - Swiss centime": ["CHF", 0.01],
  "€ - Euro": ["EUR", 1],
  "ct - Euro cent": ["EUR", 0.01],
  "£ - British pound sterling": ["GBP", 1],
  "p - British penny": ["GBP", 0.01],
  "₹ - Indian rupee": ["INR", 1],
  "¥ - Japanese yen": ["JPY", 1],
  "₩ - South Korean won": ["KRW", 1],
  "$ - Mexican peso": ["MXN", 1],
  "₽ - Russian ruble": ["RUB", 1],
  "Russian kopek": ["RUB", 0.01],
  "$ - Singapore dollar": ["SGD", 1],
  "c - Singapore cent": ["SGD", 0.01],
  "¥ - Chinese renminbi yuan": ["CNY", 1],
  "分 - Chinese renminbi fēn": ["CNY", 0.01],
}


const EVENTS = [
  { year: 2000, label: "2000–2002", track: "world", title: "Security printing expands", summary: "Holograms, embossing and textured stocks become more common in world issues." },
  { year: 2002, label: "2002", track: "hk", title: "Hong Kong Scenery definitive", summary: "A refreshed definitive set updates everyday city-landmark postage." },
  { year: 2003, label: "2003", track: "hk", title: "Heartwarming Stamps launched", summary: "Personalised stamps shift use from pure postage toward gifting and creativity." },
  { year: 2006, label: "2006", track: "hk", title: "Hong Kong Birds definitive", summary: "Nature & Ecology themes become more visible in everyday issues." },
  { year: 2007, label: "2007", track: "world", title: "Forever Stamp appears", summary: "Rate-flexible logic shapes new denomination thinking worldwide." },
  { year: 2013, label: "2013", track: "hk", title: "Postal rate adjustment", summary: "The basic local letter rate rises from HK$1.4 to HK$1.7." },
  { year: 2014, label: "2014", track: "world", title: "1c Magenta auction record", summary: "The iconic rarity resets the auction record and renews global interest." },
  { year: 2014.2, label: "2014", track: "hk", title: "Hong Kong Geopark definitive", summary: "Landscape imagery strengthens Geography & Landscapes in regular issues." },
  { year: 2018, label: "2018", track: "hk", title: "Postage rises again", summary: "Higher common rates make HK$2-and-above values more frequent." },
  { year: 2019, label: "2019", track: "world", title: "Crypto Stamp debuts", summary: "Austria links physical stamps with blockchain collectables." },
  { year: 2020, label: "2019–2021", track: "hk", title: "AR interactive stamps", summary: "Mobile AR extends some special issues into 3D and audio viewing." },
]

function colorOf(name: string, index: number) {
  return THEME_COLOR[name] ?? ["#335c67", "#9e2a2b", "#c6a15a", "#8d97a3", "#6e4b3a", "#e0b15a"][index % 6]
}

function toHkd(plate: Plate) {
  const unit = UNITS[plate.currency ?? ""]
  const value = plate.face_value_num
  if (!unit || value == null || value < 0) return null
  const rate = RATES[unit[0]]
  if (!rate) return null
  return value * unit[1] * rate
}

export function ArchiveFolio() {
  const { lang } = useLang()
  const [plates, setPlates] = useState<Plate[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [filters, setFilters] = useState<CabinetFilters>(() => (typeof window === "undefined" ? EMPTY_FILTERS : readMuseumFilters()))
  const [mode, setMode] = useState<"theme" | "commemorative" | "printing">("theme")
  const [leaf, setLeaf] = useState(0)
  const [event, setEvent] = useState<number | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const fakeBar = useRef<HTMLDivElement>(null)
  const years = [...new Set(EVENTS.map((item) => Math.floor(item.year)))].sort((a, b) => a - b)
  const spacing = 176
  const start = 88
  const trackWidth = start * 2 + (years.length - 1) * spacing
  const pos = (year: number) => start + years.indexOf(Math.floor(year)) * spacing

  useEffect(() => {
    let gone = false
    async function open() {
      try {
        const loaded = await loadPlatesForCabinet()
        if (!gone) setPlates(loaded.plates)
      } catch {
        if (!gone) setFailed(true)
      }
    }
    void open()
    return () => {
      gone = true
    }
  }, [])

  useEffect(() => {
    function onShared(event: Event) {
      const detail = (event as CustomEvent<CabinetFilters>).detail
      if (!detail) return
      setFilters((current) => {
        const same = (Object.keys(EMPTY_FILTERS) as FilterKey[]).every((key) => current[key] === detail[key])
        return same ? current : detail
      })
    }
    window.addEventListener(MUSEUM_FILTERS_EVENT, onShared)
    return () => window.removeEventListener(MUSEUM_FILTERS_EVENT, onShared)
  }, [])

  useEffect(() => {
    if (leaf !== 1) return
    const scEl = scroller.current
    const barEl = fakeBar.current
    const thumbEl = barEl?.querySelector<HTMLElement>(".tl-fake-thumb") ?? null
    if (!scEl || !barEl || !thumbEl) return

    function syncThumb() {
      const max = scEl!.scrollWidth - scEl!.clientWidth
      const track = barEl!.clientWidth
      const ratio = max > 0 ? scEl!.clientWidth / scEl!.scrollWidth : 1
      const thumbW = Math.max(28, Math.round(track * Math.min(1, ratio)))
      const left = max > 0 ? (scEl!.scrollLeft / max) * (track - thumbW) : 0
      thumbEl!.style.width = `${thumbW}px`
      thumbEl!.style.left = `${left}px`
    }

    let pan: { x: number; left: number } | null = null
    let panMoved = false
    let barDrag: { x: number; left: number; maxThumb: number } | null = null

    function onPanDown(e: PointerEvent) {
      if (e.pointerType !== "mouse" || e.button !== 0) return
      if ((e.target as HTMLElement | null)?.closest("button")) return
      pan = { x: e.clientX, left: scEl!.scrollLeft }
      panMoved = false
    }
    function onPanMove(e: PointerEvent) {
      if (!pan) return
      const dx = e.clientX - pan.x
      if (Math.abs(dx) > 5 || panMoved) {
        if (!panMoved) scEl!.setPointerCapture(e.pointerId)
        panMoved = true
        scEl!.scrollLeft = pan.left - dx
        scEl!.classList.add("dragging")
      }
    }
    function onPanStop() {
      pan = null
      scEl!.classList.remove("dragging")
    }
    function onPanClick(e: MouseEvent) {
      if (!panMoved) return
      e.preventDefault()
      e.stopPropagation()
      panMoved = false
    }

    function onBarDown(e: PointerEvent) {
      if (e.button !== 0) return
      e.preventDefault()
      const track = barEl!.clientWidth
      const thumbW = thumbEl!.offsetWidth
      const maxThumb = Math.max(0, track - thumbW)
      const maxScroll = scEl!.scrollWidth - scEl!.clientWidth
      const rect = barEl!.getBoundingClientRect()
      const localX = e.clientX - rect.left
      const onThumb = e.target === thumbEl || thumbEl!.contains(e.target as Node)
      let nextLeft = onThumb ? thumbEl!.offsetLeft : localX - thumbW / 2
      nextLeft = Math.max(0, Math.min(maxThumb, nextLeft))
      if (maxThumb > 0 && maxScroll > 0) scEl!.scrollLeft = (nextLeft / maxThumb) * maxScroll
      barDrag = { x: e.clientX, left: nextLeft, maxThumb }
      barEl!.setPointerCapture(e.pointerId)
    }
    function onBarMove(e: PointerEvent) {
      if (!barDrag) return
      const maxScroll = scEl!.scrollWidth - scEl!.clientWidth
      const nextLeft = Math.max(0, Math.min(barDrag.maxThumb, barDrag.left + (e.clientX - barDrag.x)))
      if (barDrag.maxThumb > 0 && maxScroll > 0) scEl!.scrollLeft = (nextLeft / barDrag.maxThumb) * maxScroll
      else syncThumb()
    }
    function onBarStop() {
      barDrag = null
    }

    syncThumb()
    scEl.addEventListener("scroll", syncThumb)
    scEl.addEventListener("pointerdown", onPanDown)
    scEl.addEventListener("pointermove", onPanMove)
    scEl.addEventListener("pointerup", onPanStop)
    scEl.addEventListener("pointercancel", onPanStop)
    scEl.addEventListener("pointerleave", () => { if (!panMoved) onPanStop() })
    scEl.addEventListener("click", onPanClick, true)
    barEl.addEventListener("pointerdown", onBarDown)
    barEl.addEventListener("pointermove", onBarMove)
    barEl.addEventListener("pointerup", onBarStop)
    barEl.addEventListener("pointercancel", onBarStop)
    window.addEventListener("resize", syncThumb)
    return () => {
      scEl.removeEventListener("scroll", syncThumb)
      scEl.removeEventListener("pointerdown", onPanDown)
      scEl.removeEventListener("pointermove", onPanMove)
      scEl.removeEventListener("pointerup", onPanStop)
      scEl.removeEventListener("pointercancel", onPanStop)
      scEl.removeEventListener("click", onPanClick, true)
      barEl.removeEventListener("pointerdown", onBarDown)
      barEl.removeEventListener("pointermove", onBarMove)
      barEl.removeEventListener("pointerup", onBarStop)
      barEl.removeEventListener("pointercancel", onBarStop)
      window.removeEventListener("resize", syncThumb)
    }
  }, [leaf, plates, trackWidth])

  function applyFilter(key: FilterKey, value: string) {
    const next = setMuseumFilter(key, value)
    setFilters(next)
  }

  function toggleFilter(key: FilterKey, value: string) {
    const next = toggleMuseumFilter(key, value)
    setFilters(next)
  }

  function clearAllFilters() {
    const next = resetMuseumFilters()
    setFilters(next)
  }

  const view = useMemo(
    () => (plates ?? []).filter((plate) => matchPlate(plate, filters, "")),
    [plates, filters],
  )

  const themes = themesInOrder(view)
  const total = view.length
  // Top theme is the largest count in the current selection, not the first fixed-order label.
  const top = countBy(view, "theme")[0]
  const donutPlates = useMemo(
    () => (plates ?? []).filter((plate) => matchPlate(plate, filters, "", "theme")),
    [plates, filters],
  )
  const donutThemes = themesInOrder(donutPlates)
  const regions = new Set(view.map((plate) => plate.region).filter(Boolean))
  const commemorative = view.filter((plate) => plate.commemorative === "Commemorative").length
  const picked = event == null ? null : EVENTS[event]
  const chipOrder: FilterKey[] = ["era", "region", "theme", "commemorative", "year", "denomination"]
  const activeChips = (Object.entries(filters) as Array<[FilterKey, string]>)
    .filter(([, value]) => value !== "All")
    .sort((a, b) => chipOrder.indexOf(a[0]) - chipOrder.indexOf(b[0]))

  return (
    <section id="archive" className="folio archive-folio">
      <FlagMemoStrip
        active=""
        onPick={(name) => window.dispatchEvent(new CustomEvent("postmark-country", { detail: name }))}
      />
      <div className="archive-grid">
        <article>
          <header className="folio-running">
            <span>FOLIO 03 — {tx(lang, "QUANTITATIVE ARCHIVE", "數量檔案")}</span>
            <span>P. 005</span>
          </header>
          <h2 className="folio-title archive-title">{tx(lang, "Archive", "Archive")}</h2>
          {failed ? <p className="mt-3 text-sm text-vermilion">{tx(lang, "The archive file did not open.", "檔案沒有打開。")}</p> : null}
          {!plates && !failed ? <p className="mt-3 text-sm text-muted">{tx(lang, "Opening the archive…", "正在打開檔案…")}</p> : null}
          {plates ? (
            <>
              <div className="kpi-grid">
                <Kpi k={tx(lang, "Stamps in archive", "檔案裡的郵票")} v={total.toLocaleString("en-US")} n={tx(lang, "Catalogued plates", "已編目")} />
                <Kpi k={tx(lang, "Top theme", "最多的主題")} v={top?.[0] ?? "—"} n={top ? `${Math.round((top[1] / Math.max(1, total)) * 100)}%` : "—"} />
                <Kpi k={tx(lang, "Issuing regions", "發行地")} v={String(regions.size)} n={tx(lang, "Issuing regions", "發行地")} />
                <Kpi k={tx(lang, "Commemorative share", "紀念票占比")} v={total ? `${Math.round((commemorative / total) * 100)}%` : "—"} n={tx(lang, "Of the records in view", "目前這批")} />
              </div>
              <section className="archive-card">
                <small className="archive-card-kicker">{tx(lang, "Core trends", "趨勢")}</small>
                <h3>{tx(lang, "Annual Stamp Issues by Theme (2000–2026)", "每年紀錄與主題")}</h3>
                <Trend
                  plates={plates}
                  filters={filters}
                  onTheme={(name) => toggleFilter("theme", name)}
                  onYear={(year) => toggleFilter("year", String(year))}
                />
                <div className="analytics-filters" id="analyticsFilters">
                  {activeChips.map(([key, value]) => (
                    <button key={key} type="button" onClick={() => applyFilter(key, "All")}>
                      {chipLabel(key)}: {value} ×
                    </button>
                  ))}
                  {activeChips.length ? (
                    <button type="button" onClick={clearAllFilters}>{tx(lang, "Clear all", "全部清除")}</button>
                  ) : null}
                </div>
                <p className="analytics-note">{tx(lang, "Primary themes by year, 2000–2026. Click to filter. Archive counts only.", "每年的主要主題。點色帶或年份篩選。只計這批檔案。")}</p>
              </section>
              <section className="archive-card">
                <small className="archive-card-kicker">{tx(lang, "Theme breakdown", "主題")}</small>
                {lang === "zh" ? null : <h3 className="archive-donut-title">Share of Catalogued Stamps by Theme</h3>}
                <Donut themes={donutThemes} total={total} active={filters.theme} onPick={(name) => toggleFilter("theme", name)} />
              </section>
            </>
          ) : null}
        </article>
        <article>
          <header className="folio-running">
            <span>THEMES & DENOMINATIONS</span>
            <span>P. 006</span>
          </header>
          <p className="flag-hint">↑ Select a flag to explore its postal file</p>
          {plates ? (
            <section className="archive-card">
              <h3>{tx(lang, "Stamp Counts by Region and Category (Theme, Emission & Print)", "地區與分類")}</h3>
              <div className="atlas-heat-head">
                <label className="analytics-switch">
                  <span>Class</span>
                  <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
                    <option value="theme">{tx(lang, "Theme", "主題")}</option>
                    <option value="commemorative">{tx(lang, "Emission", "發行")}</option>
                    <option value="printing">{tx(lang, "Print", "印刷")}</option>
                  </select>
                </label>
              </div>
              <Heat
                allPlates={plates}
                filters={filters}
                mode={mode}
                onPickRegion={(name) => toggleFilter("region", name)}
                onPickCell={(nextRegion, nextClass) => {
                  const classKey: FilterKey | null = mode === "theme" ? "theme" : mode === "commemorative" ? "commemorative" : null
                  const same =
                    filters.region === nextRegion &&
                    (classKey ? filters[classKey] === nextClass : false)
                  if (!classKey) {
                    applyFilter("region", filters.region === nextRegion ? "All" : nextRegion)
                    return
                  }
                  const next: CabinetFilters = {
                    ...filters,
                    region: same ? "All" : nextRegion,
                    [classKey]: same ? "All" : nextClass,
                  }
                  writeMuseumFilters(next)
                  setFilters(next)
                }}
              />
              <p className="analytics-note">{tx(lang, "Country / postal region is the row category. Pale gold = low · Blue = higher counts · Click to filter.", "淺金是少，藍色是多。點一格篩選。")}</p>
            </section>
          ) : null}
          {plates ? (
            <button type="button" className="fold-tab" onClick={() => setLeaf(1)}>
              {tx(lang, "Pull out · Denominations & timeline →", "抽出 · 面值與時間 →")}
            </button>
          ) : null}
        </article>
      </div>
      {leaf === 1 && plates ? (
        <div className="fold-sheet sticky-note-sheet">
          <header className="folio-running"><span>INSERT 03 · DENOMINATIONS & TIMELINE</span></header>
          <h3 className="font-display text-xl">{tx(lang, "Stamp Denominations by Region (in Approx. HKD, Log Scale)", "面值與地區")}</h3>
          <Dots allPlates={plates ?? []} plates={view} onPickRegion={(region) => toggleFilter("region", region)} />
          <p className="mt-1 text-[11px] text-muted">Approx. HKD (log scale). Dot area indicates frequency. Missing values and unsupported currencies excluded.</p>
          <h3 className="mt-4 font-display text-xl">{tx(lang, "Major HK & Global Philatelic Milestones (2000–2026)", "時間")}</h3>
          <div className="wide-tl-controls">
            <span>HONG KONG ↑ · WORLD ↓</span>
            <button type="button" aria-label="Earlier events" onClick={() => scroller.current?.scrollBy({ left: -spacing, behavior: "smooth" })}>←</button>
            <button type="button" aria-label="Later events" onClick={() => scroller.current?.scrollBy({ left: spacing, behavior: "smooth" })}>→</button>
          </div>
          <div id="archive-timeline-scroll" className="wide-tl-scroll" ref={scroller} tabIndex={0} aria-label="Drag or scroll horizontally to explore milestones">
            <div className="wide-tl" style={{ width: trackWidth }}>
              <div className="wide-tl-axis" />
              {years.map((year) => (
                <span key={year} className="wide-tl-year" style={{ left: pos(year) }}>{year}</span>
              ))}
              {EVENTS.map((item, index) => (
                <div key={item.title} className={`wide-tl-node ${item.track}`} style={{ left: pos(item.year) }}>
                  <span className="wide-tl-dot" />
                  <span className="wide-tl-stem" />
                  <button type="button" className={event === index ? "wide-tl-card active" : "wide-tl-card"} onClick={() => setEvent(index)}>
                    <small>{item.label}</small>
                    <strong>{item.title}</strong>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="tl-fake-bar" ref={fakeBar} role="scrollbar" aria-controls="archive-timeline-scroll" aria-orientation="horizontal" aria-label="Timeline scrollbar"><span className="tl-fake-thumb" /></div>
          <p className="wide-tl-detail">
            {picked
              ? `${picked.label} · ${picked.title} — ${picked.summary}`
              : "Drag to browse. Select a milestone to read its story."}
            <span>2000–2021. Supplied event table, not independently verified. Spacing is editorial, not proportional to time.</span>
          </p>
          <button type="button" className="fold-back" onClick={() => setLeaf(0)}>{tx(lang, "← Fold back", "← 收回")}</button>
        </div>
      ) : null}
      {leaf === 0 ? (
        <footer className="fold-controls archive-fold-controls">
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("postmark-spread", { detail: "museum" }))}>
            {tx(lang, "← Prev Spread", "← 上一跨頁")}
          </button>
          <span>Stampedia · Quantitative archive</span>
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("postmark-spread", { detail: "country" }))}>
            {tx(lang, "Next Spread →", "下一跨頁 →")}
          </button>
        </footer>
      ) : null}
    </section>
  )
}

function Kpi({ k, v, n }: { k: string; v: string; n: string }) {
  return (
    <div className="kpi-tile kpi-perforated">
      <p>{k}</p>
      <strong>{v}</strong>
      <span>{n}</span>
    </div>
  )
}

function Trend({
  plates,
  filters,
  onTheme,
  onYear,
}: {
  plates: Plate[]
  filters: CabinetFilters
  onTheme: (theme: string) => void
  onYear: (year: number) => void
}) {
  const years = Array.from({ length: 27 }, (_, index) => 2000 + index)
  const base = plates.filter((plate) => matchPlate(plate, filters, "", "year") && plate.year >= 2000 && plate.year <= 2026)
  const themeNames = themesInOrder(base).slice(0, 7).map(([name]) => name)
  if (!themeNames.length) return null
  const themeIndex = new Map(themeNames.map((name, index) => [name, index]))
  const yearIndex = new Map(years.map((year, index) => [year, index]))
  const counts = themeNames.map(() => years.map(() => 0))
  for (const plate of base) {
    const ti = themeIndex.get(plate.theme)
    const yi = yearIndex.get(plate.year)
    if (ti == null || yi == null) continue
    counts[ti][yi] += 1
  }
  const totals = years.map((_, index) => counts.reduce((sum, row) => sum + row[index], 0))
  const max = Math.max(1, ...totals)
  const w = 480
  const h = 196
  const x = (index: number) => 38 + (index * 424) / Math.max(1, years.length - 1)
  const y = (value: number) => 160 - (value / max) * 133
  let lower = years.map(() => 0)
  const areas = themeNames.map((name, themeIndex) => {
    const upper = years.map((_, index) => lower[index] + counts[themeIndex][index])
    const points = [
      ...upper.map((value, index) => `${x(index)},${y(value)}`),
      ...[...lower].map((value, index) => `${x(index)},${y(value)}`).reverse(),
    ].join(" ")
    lower = upper
    return { name, points, color: colorOf(name, themeIndex) }
  })
  const selectedYear = filters.year !== "All" ? Number(filters.year) : null
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="archive-trend-svg" width="100%" role="img" aria-label="Stacked annual theme counts">
      {[0, Math.round(max / 2), max].map((value) => (
        <g key={value}>
          <line x1="38" x2="462" y1={y(value)} y2={y(value)} stroke="#c8c2b6" strokeDasharray="2 3" />
          <text x="32" y={y(value) + 4} textAnchor="end" fontSize="11" fill="#6e685f">{value}</text>
        </g>
      ))}
      {areas.map((area) => (
        <polygon key={area.name} points={area.points} fill={area.color} fillOpacity="0.73" stroke={area.color} strokeWidth="0.7" onClick={() => onTheme(area.name)}>
          <title>{area.name}</title>
        </polygon>
      ))}
      <polyline points={totals.map((value, index) => `${x(index)},${y(value)}`).join(" ")} fill="none" stroke="#283B49" strokeWidth="1.5" />
      {years.map((year, index) => (
        <g key={year} role="button" tabIndex={0} onClick={() => onYear(year)} onKeyDown={(event) => { if (event.key === "Enter") onYear(year) }}>
          <title>{`${year}: ${totals[index]} records`}</title>
          {selectedYear === year ? <line x1={x(index)} x2={x(index)} y1="20" y2="160" stroke="#540B0E" strokeWidth="2" /> : null}
          <rect x={x(index) - 212 / Math.max(1, years.length - 1)} y="18" width={424 / Math.max(1, years.length - 1)} height="145" fill="transparent" />
          {index === 0 || year === 2010 || year === 2020 || index === years.length - 1 ? (
            <text x={x(index)} y="178" fontSize="10" textAnchor={index === years.length - 1 ? "end" : index === 0 ? "start" : "middle"} fill="#6e685f">{year}</text>
          ) : null}
        </g>
      ))}
      <text x="250" y="193" textAnchor="middle" fontSize="10" fill="#6e685f">Issue year</text>
    </svg>
  )
}

function Donut({ themes, total, active, onPick }: { themes: Array<[string, number]>; total: number; active: string; onPick: (theme: string) => void }) {
  const r = 42
  const c = 2 * Math.PI * r
  let cursor = 0
  const ringTotal = themes.reduce((sum, [, count]) => sum + count, 0) || total
  return (
    <div className="analytics-donut">
      <svg viewBox="0 0 120 120" className="analytics-donut-svg">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#efe6d6" strokeWidth="16" />
        {themes.map(([name, count], index) => {
          const length = ringTotal ? (count / ringTotal) * c : 0
          const dash = `${length} ${c - length}`
          const offset = c - cursor
          cursor += length
          return <circle key={name} cx="60" cy="60" r={r} fill="none" stroke={colorOf(name, index)} strokeWidth={active === name ? 18 : 16} strokeDasharray={dash} strokeDashoffset={offset} transform="rotate(-90 60 60)" onClick={() => onPick(name)} />
        })}
        <text x="60" y="58" textAnchor="middle" fontSize="16" fontFamily="Fraunces, serif">{total}</text>
        <text x="60" y="72" textAnchor="middle" fontSize="8" fill="#6e685f">Selected</text>
      </svg>
      <ul className="analytics-donut-legend">
        {themes.slice(0, 7).map(([name, count], index) => (
          <li key={name}>
            <button type="button" className={`theme-key ${active === name ? "is-on" : ""}`} onClick={() => onPick(name)}>
              <i style={{ background: colorOf(name, index) }} />
              <span>{name}</span>
              <strong>{count}</strong>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function orderedPostalRegions(plates: Plate[]) {
  const counts = new Map<string, number>()
  for (const plate of plates) {
    if (!plate.region) continue
    counts.set(plate.region, (counts.get(plate.region) ?? 0) + 1)
  }
  const priority = (name: string) => (name === "Hong Kong" ? 0 : name === "United Kingdom" ? 1 : 2)
  return [...counts.keys()].sort((a, b) => priority(a) - priority(b) || (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b))
}

function Heat({
  allPlates,
  filters,
  mode,
  onPickRegion,
  onPickCell,
}: {
  allPlates: Plate[]
  filters: CabinetFilters
  mode: "theme" | "commemorative" | "printing"
  onPickRegion: (region: string) => void
  onPickCell: (region: string, klass: string) => void
}) {
  const classNames =
    mode === "theme"
      ? themesInOrder(allPlates).slice(0, 7).map(([name]) => name)
      : mode === "commemorative"
        ? ([...new Set(allPlates.map((plate) => plate.commemorative).filter(Boolean))] as string[]).slice(0, 7)
        : ([...new Set(allPlates.map((plate) => plate.printing).filter(Boolean))] as string[]).slice(0, 7)

  // Prototype hb: exclude region filter AND the current class-mode filter so all rows stay visible.
  const hb = allPlates.filter((plate) =>
    (Object.entries(filters) as Array<[FilterKey, string]>).every(([key, value]) => {
      if (value === "All" || key === "region") return true
      if (mode !== "printing" && key === mode) return true
      if (key === "year") return String(plate.year) === value
      if (key === "era") return plate.era === value
      if (key === "theme") return plate.theme === value
      if (key === "commemorative") return (plate.commemorative ?? "") === value
      if (key === "denomination") return (plate.denomination ?? "") === value
      return true
    }),
  )

  const regions = orderedPostalRegions(allPlates)
  const regionIndex = new Map(regions.map((region, index) => [region, index]))
  const classIndex = new Map(classNames.map((klass, index) => [klass, index]))
  const matrix = regions.map(() => classNames.map(() => 0))
  for (const plate of hb) {
    const ri = regionIndex.get(plate.region)
    if (ri == null) continue
    const klass = mode === "printing" ? plate.printing : mode === "commemorative" ? plate.commemorative : plate.theme
    const ci = classIndex.get(klass ?? "")
    if (ci == null) continue
    matrix[ri][ci] += 1
  }
  const hm = Math.max(1, ...matrix.flat())
  const selectedClass = mode === "printing" ? null : filters[mode]

  return (
    <>
    <div className="heat-scroll">
      <table className="heat-table">
        <thead>
          <tr>
            <th>Country / Region</th>
            {classNames.map((name, index) => (
              <th key={name} title={name}>{index + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regions.map((region, rowIndex) => (
            <tr key={region}>
              <th className="postal-row-label" title={region} data-region={region}>
                <button type="button" onClick={() => onPickRegion(region)} aria-label={`Filter ${region}`}>
                  {shortRegion(region)}
                </button>
              </th>
              {classNames.map((klass, colIndex) => {
                const value = matrix[rowIndex][colIndex]
                const ratio = value / hm
                const background = value ? (ratio <= 0.12 ? "#f4dfb3" : `rgba(51,92,103,${0.32 + 0.68 * Math.sqrt(ratio)})`) : "#eee9df"
                const color = ratio > 0.35 ? "white" : "#283B49"
                const selected = filters.region === region && selectedClass === klass
                return (
                  <td key={klass}>
                    <button
                      type="button"
                      className="heat-cell"
                      title={`${region} · ${klass}: ${value}`}
                      aria-label={`${region} · ${klass}: ${value}`}
                      onClick={() => onPickCell(region, klass)}
                      style={{
                        background,
                        color,
                        outline: selected ? "2px solid #9E2A2B" : undefined,
                      }}
                    >
                      {value || "·"}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="heat-key">{classNames.map((name, index) => <span key={name}>{index + 1} · {name}</span>)}</div>
    </>
  )
}

function Dots({
  allPlates,
  plates,
  onPickRegion,
}: {
  allPlates: Plate[]
  plates: Plate[]
  onPickRegion: (region: string) => void
}) {
  const all = allPlates.flatMap((plate) => {
    const hkd = toHkd(plate)
    return hkd == null ? [] : [{ region: plate.region, hkd }]
  })
  const rows = plates.flatMap((plate) => {
    const hkd = toHkd(plate)
    return hkd == null ? [] : [{ region: plate.region, hkd }]
  })
  const regions = orderedPostalRegions(allPlates)
  if (!regions.length) return <p className="mt-2 text-xs text-muted">—</p>
  const w = 800
  const left = 150
  const right = w - 36
  const step = 12
  const top = 11
  const h = top + regions.length * step + 24
  const ceiling = Math.pow(10, Math.ceil(Math.log10(Math.max(1, ...all.map((row) => row.hkd)))))
  const x = (value: number) => left + (Math.log1p(Math.max(value, 0)) / Math.log1p(ceiling)) * (right - left)
  const ticks: number[] = []
  for (const value of [0, 1, 5, 10, 50, 100, 500, 1000, 5000, 10000]) {
    if (value > ceiling) continue
    if (!ticks.length || x(value) - x(ticks[ticks.length - 1]) > 34) ticks.push(value)
  }
  const grouped = regions.map((region) => {
    const vals = rows.filter((row) => row.region === region)
    const points = new Map<string, number>()
    for (const row of vals) {
      const key = row.hkd.toFixed(4)
      points.set(key, (points.get(key) ?? 0) + 1)
    }
    return { region, count: vals.length, points: [...points].map(([value, n]) => ({ v: Number(value), n })) }
  })
  const maxN = Math.max(1, ...grouped.flatMap((g) => g.points.map((p) => p.n)))
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="denom-dots mt-2 w-full" role="img" aria-label="Dot plot of face values by country or postal region in approximate HKD">
      {ticks.map((value) => (
        <g key={value}>
          <line x1={x(value)} x2={x(value)} y1="5" y2={h - 23} stroke="#d5cfc3" strokeWidth="0.7" />
          <text x={x(value)} y={h - 15} fontSize="10" textAnchor="middle" fill="#526570">{value}</text>
        </g>
      ))}
      <text x={w - 3} y={h - 2} fontSize="10" textAnchor="end" fill="#526570">HKD</text>
      {grouped.map((g, index) => {
        const y = top + index * step
        const hk = g.region === "Hong Kong"
        return (
          <g key={g.region}>
            <line x1={left} x2={right} y1={y} y2={y} stroke="#d9d4c9" strokeWidth="0.5" />
            <text
              x="0"
              y={y + 3}
              fontSize="11"
              fontWeight={hk ? 700 : 500}
              fill={hk ? "#9E3E2E" : "#22211F"}
              style={{ cursor: "pointer" }}
              onClick={() => onPickRegion(g.region)}
            >
              {shortRegion(g.region)}
              <title>{`${g.region} · click to filter`}</title>
            </text>
            <text x={w - 2} y={y + 3} fontSize="10" textAnchor="end" fill="#22211F">{g.count || "—"}</text>
            {g.points
              .slice()
              .sort((a, b) => b.n - a.n)
              .map((point) => (
                <circle
                  key={point.v}
                  cx={x(point.v)}
                  cy={y}
                  r={Math.sqrt(5 + (20 * point.n) / maxN)}
                  fill="#E09F3E"
                  fillOpacity="0.92"
                  stroke="#80521d"
                  strokeWidth="0.65"
                  style={{ cursor: "pointer" }}
                  onClick={() => onPickRegion(g.region)}
                >
                  <title>{`${g.region} · HK$${point.v} · ${point.n} records`}</title>
                </circle>
              ))}
          </g>
        )
      })}
    </svg>
  )
}

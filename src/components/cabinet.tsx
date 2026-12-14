import { useEffect, useMemo, useState } from "react"
import {
  countBy,
  EMPTY_FILTERS,
  LASTDODO,
  matchPlate,
  type CabinetFilters,
  type FilterKey,
  type Plate,
} from "@/lib/archive"
import { loadKeptPlates, removeKeptPlate, saveKeptPlate, type KeptPlate } from "@/lib/cabinet-fn"
import { loadPlatesForCabinet } from "@/lib/plates-cache"
import { askSignIn } from "@/lib/keeps"
import { useCurrentUserState } from "@/lib/auth/use-current-user"
import { tx, useLang } from "@/lib/lang"
import {
  MUSEUM_FILTERS_EVENT,
  readMuseumFilters,
  resetMuseumFilters,
  writeMuseumFilters,
} from "@/lib/museum-filters"

const PAGE = 12

function openPlate(rows: Plate[]) {
  const id = sessionStorage.getItem("postmark-open-plate")
  if (!id || !rows.some((plate) => plate.id === id)) return
  return id
}

export function Cabinet() {
  const { lang } = useLang()
  const { user, isPending } = useCurrentUserState()
  const signedIn = Boolean(user && !user.isDevFallback)
  const [plates, setPlates] = useState<Plate[] | null>(null)
  const [source, setSource] = useState<"postgres" | "file" | null>(null)
  const [failed, setFailed] = useState(false)
  const [filters, setFilters] = useState<CabinetFilters>(() => (typeof window === "undefined" ? EMPTY_FILTERS : readMuseumFilters()))
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [failedThumbs, setFailedThumbs] = useState<Set<string>>(() => new Set())
  const [currency, setCurrency] = useState("")
  const [regionQuery, setRegionQuery] = useState("")
  const [kept, setKept] = useState<KeptPlate[]>([])
  const [pasteNote, setPasteNote] = useState<"idle" | "saving" | "saved" | "failed">("idle")

  useEffect(() => {
    let gone = false
    async function open() {
      try {
        const loaded = await loadPlatesForCabinet()
        if (gone) return
        setPlates(loaded.plates)
        setSource(loaded.source)
        const id = openPlate(loaded.plates)
        if (id) {
          setFilters(EMPTY_FILTERS)
          setQuery("")
          setSelectedId(id)
        }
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
    if (isPending || !signedIn) {
      setKept([])
      return
    }
    let gone = false
    loadKeptPlates()
      .then((rows) => {
        if (!gone) setKept(rows)
      })
      .catch(() => {
        if (!gone) setPasteNote("failed")
      })
    return () => {
      gone = true
    }
  }, [isPending, signedIn])

  useEffect(() => {
    writeMuseumFilters(filters)
  }, [filters])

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

  const q = query.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      (plates ?? []).filter(
        (plate) =>
          Boolean(plate.front_thumb_url && String(plate.front_thumb_url).trim()) &&
          !failedThumbs.has(String(plate.front_thumb_url).trim()) &&
          matchPlate(plate, filters, q),
      ),
    [plates, filters, q, failedThumbs],
  )
  const years = useMemo(() => {
    if (!plates?.length) return []
    const min = Math.min(...plates.map((plate) => plate.year))
    const max = Math.max(...plates.map((plate) => plate.year))
    return Array.from({ length: max - min + 1 }, (_, index) => min + index)
  }, [plates])

  useEffect(() => {
    setPage(0)
  }, [filters, q])

  useEffect(() => {
    const onRegion = (event: Event) => {
      const name = (event as CustomEvent<string>).detail
      if (typeof name === "string" && name) setFilters((current) => ({ ...current, region: name }))
    }
    window.addEventListener("postmark-museum-region", onRegion)
    function onPlate(event: Event) {
      const id = (event as CustomEvent<string>).detail || sessionStorage.getItem("postmark-open-plate")
      if (id) setSelectedId(id)
    }
    window.addEventListener("postmark-open-plate", onPlate)
    return () => {
      window.removeEventListener("postmark-museum-region", onRegion)
      window.removeEventListener("postmark-open-plate", onPlate)
    }
  }, [])

  async function paste(plate: Plate) {
    if (!signedIn) {
      askSignIn()
      return
    }
    setPasteNote("saving")
    try {
      const rows = await saveKeptPlate({
        data: {
          plateId: plate.id,
          title: plate.title,
          region: plate.region,
          year: plate.year,
          denomination: plate.denomination ?? "",
          thumbUrl: plate.front_thumb_url ?? "",
        },
      })
      setKept(rows)
      setPasteNote("saved")
      window.dispatchEvent(new Event("postmark-plates-changed"))
    } catch {
      setPasteNote("failed")
    }
  }

  async function unpaste(id: string) {
    if (!signedIn) return
    setPasteNote("saving")
    try {
      const rows = await removeKeptPlate({ data: { id } })
      setKept(rows)
      setPasteNote("saved")
      window.dispatchEvent(new Event("postmark-plates-changed"))
    } catch {
      setPasteNote("failed")
    }
  }

  const selected = filtered.find((plate) => plate.id === selectedId) ?? filtered[0]
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE))
  const safePage = Math.min(page, pageCount - 1)
  const visible = filtered.slice(safePage * PAGE, safePage * PAGE + PAGE)
  const activeFilters = (Object.entries(filters) as Array<[FilterKey, string]>).filter(([, value]) => value !== "All")

  function toggle(key: FilterKey, value: string) {
    setFilters((current) => ({ ...current, [key]: current[key] === value ? "All" : value }))
  }

  return (
    <section id="cabinet" className="folio">
      <div className="folio-spread">
        <article className="folio-page museum-left">
          <header className="folio-running">
            <span>FOLIO 02 — STAMP MUSEUM INDEX</span>
            <span>P. 003</span>
          </header>
          <div className="museum-head">
            <h2 className="folio-title">{tx(lang, "Stamp Museum", "Stamp Museum")}</h2>
            <button
              type="button"
              className="museum-reset"
              onClick={() => {
                setFilters(resetMuseumFilters())
                setQuery("")
                setPage(0)
              }}
            >
              Reset
            </button>
          </div>
          {failed ? <p className="mt-4 text-sm text-vermilion">{tx(lang, "The cabinet file did not open.", "目錄檔沒有打開。")}</p> : null}
          {!plates && !failed ? <p className="mt-4 text-sm text-muted">{tx(lang, "Opening the cabinet…", "正在打開目錄…")}</p> : null}
          {plates ? (
            <>
              <label className="museum-search">
                <span aria-hidden="true">⌕</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search ID, country, theme..."
                />
              </label>
              <div className="museum-filters">
                <FilterRow label="Period" options={countBy(plates, "era").map(([name]) => name).sort()} active={filters.era} onPick={(value) => setFilters((current) => ({ ...current, era: value }))} />
                <FilterRow label="Region" options={countBy(plates, "region").map(([name]) => name).sort()} active={filters.region} onPick={(value) => setFilters((current) => ({ ...current, region: value }))} />
                <FilterRow label="Theme" options={countBy(plates, "theme").map(([name]) => name)} active={filters.theme} onPick={(value) => setFilters((current) => ({ ...current, theme: value }))} />
                <FilterRow
                  label="Issue type"
                  options={[...new Set(plates.map((plate) => plate.commemorative).filter(Boolean))].sort() as string[]}
                  active={filters.commemorative}
                  onPick={(value) => setFilters((current) => ({ ...current, commemorative: value }))}
                />
              </div>
              {selected ? (
                <div id="museumSpecimenLoupe" className="specimen-loupe">
                  <div className="specimen-card">
                    <Thumb plate={selected} onBroken={(url) => setFailedThumbs((current) => {
                      if (current.has(url)) return current
                      const next = new Set(current)
                      next.add(url)
                      return next
                    })} />
                    <div className="min-w-0">
                      <h3>{selected.title}</h3>
                      <p>
                        {selected.region}
                        {selected.issued_on || selected.year ? ` · ${selected.issued_on || selected.year}` : ""}
                      </p>
                      {selected.denomination ? <p>{selected.denomination}</p> : null}
                      <button type="button" className="paste-album" onClick={() => void paste(selected)}>
                        {kept.some((item) => item.plateId === selected.id) ? tx(lang, "In the album", "已在收藏冊") : "+ Paste to My Album"}
                      </button>
                    </div>
                  </div>
                  <dl className="archive-details museum-facts">
                    <Fact k="Item ID" v={selected.item_id || selected.title} />
                    <Fact k="Series" v={selected.series || "Unknown"} />
                    <Fact k="Category" v={selected.theme} />
                    <Fact k="Themes" v={selected.themes?.join(", ")} />
                    <Fact k="Issue type" v={selected.commemorative} />
                    <Fact k="Printing" v={selected.printing} />
                    <Fact k="Format" v={selected.format} />
                    <Fact k="Paper" v={selected.paper || "Unknown"} />
                    <Fact k="Catalogue" v={selected.catalog} />
                    <Fact k="Perforation" v={selected.perforation} />
                    <Fact k="Classification" v={selected.confidence} />
                  </dl>
                  <details className="museum-desc">
                    <summary>Catalogue description</summary>
                    <p>{selected.description || "No catalogue note for this plate."}</p>
                  </details>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted">{tx(lang, "No plate matches.", "沒有相符的郵票。")}</p>
              )}
              <div className="museum-foot">
                <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("postmark-spread", { detail: "daily" }))}>← Prev Spread</button>
              </div>
            </>
          ) : null}
        </article>
        <article className="folio-page">
          <header className="folio-running">
            <span>{plates ? `ARCHIVED PLATES (${filtered.length})` : tx(lang, "Plates", "圖錄")}</span>
            <span className="handwritten-folio">{plates ? `P. 004` : ""}</span>
          </header>
          {plates ? (
            <>
              <div className="museum-grid">
                {visible.map((plate) => (
                  <button
                    key={plate.id}
                    type="button"
                    onClick={() => setSelectedId(plate.id)}
                    className={`plate-card ${plate.id === selected?.id ? "is-on" : ""}`}
                  >
                    <Thumb plate={plate} compact onBroken={(url) => setFailedThumbs((current) => {
                      if (current.has(url)) return current
                      const next = new Set(current)
                      next.add(url)
                      return next
                    })} />
                    <span className="mt-1 block truncate font-sans text-[11px] leading-tight">{plate.title}</span>
                    <span className="block truncate font-sans text-[10px] text-muted">{plate.region}{plate.year ? ` · ${plate.year}` : ""}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between font-sans text-xs">
                <button type="button" className="h-8 px-2 disabled:opacity-40" disabled={safePage === 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>
                  {tx(lang, "← Previous", "上一頁")}
                </button>
                <span className="text-muted tabular-nums">
                  {filtered.length ? `${safePage * PAGE + 1}–${Math.min(filtered.length, (safePage + 1) * PAGE)} / ${filtered.length}` : ""}
                </span>
                <button type="button" className="h-8 px-2 disabled:opacity-40" disabled={safePage >= pageCount - 1} onClick={() => setPage((value) => value + 1)}>
                  {tx(lang, "Next →", "下一頁")}
                </button>
              </div>
              <div className="museum-right-foot">
                <span>{tx(lang, "Click any stamp to inspect on Left Page", "點任一枚郵票在左頁檢視")}</span>
                <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("postmark-spread", { detail: "archive" }))}>
                  Next Spread →
                </button>
              </div>
              {kept.length ? (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {kept.map((item) => (
                    <div key={item.id} className="w-14 shrink-0">
                      <button type="button" onClick={() => setSelectedId(item.plateId)} className="block w-full">
                        <Thumb plate={{ front_thumb_url: item.thumbUrl }} compact />
                      </button>
                      <button type="button" className="font-sans text-[10px] text-vermilion" onClick={() => void unpaste(item.id)}>
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </article>
      </div>
    </section>
  )
}

function Telemetry({
  plates,
  filters,
  query,
  years,
  currency,
  onCurrency,
  regionQuery,
  onRegionQuery,
  onToggle,
  part,
}: {
  plates: Plate[]
  filters: CabinetFilters
  query: string
  years: number[]
  currency: string
  onCurrency: (value: string) => void
  regionQuery: string
  onRegionQuery: (value: string) => void
  onToggle: (key: FilterKey, value: string) => void
  part: "summary" | "detail"
}) {
  const { lang } = useLang()
  const base = plates.filter((plate) => matchPlate(plate, filters, query))
  const yearBase = plates.filter((plate) => matchPlate(plate, filters, query, "year"))
  const byYear = Object.fromEntries(countBy(yearBase, "year"))
  const maxYear = Math.max(1, ...years.map((year) => byYear[year] ?? 0))
  const themes = countBy(
    plates.filter((plate) => matchPlate(plate, filters, query, "theme")),
    "theme",
  )
  const regions = countBy(plates, "region")
  const selectedRegions = Object.fromEntries(
    countBy(
      plates.filter((plate) => matchPlate(plate, filters, query, "region")),
      "region",
    ),
  )
  const shownRegions = regions.filter(([name]) => name.toLowerCase().includes(regionQuery.trim().toLowerCase()))
  const faceBase = plates.filter((plate) => matchPlate(plate, filters, query, "denomination") && plate.currency && plate.face_value_num != null)
  const currencies = countBy(faceBase, "currency")
  const unit = currencies.some(([name]) => name === currency) ? currency : (currencies[0]?.[0] ?? "")
  const faces = countBy(
    faceBase.filter((plate) => plate.currency === unit),
    "denomination",
  ).slice(0, 8)
  const faceMax = Math.max(1, ...faces.map(([, count]) => count))
  const commemorative = base.filter((plate) => plate.commemorative === "Commemorative").length

  return (
    <>
    {part === "summary" ? (
    <div className="mt-4 border-t border-line pt-3">
      <p className="font-sans text-[10px] tracking-[0.16em] text-muted uppercase">{tx(lang, "Counts", "數量")}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Stat k={tx(lang, "Records in view", "目前紀錄")} v={String(base.length)} />
        <Stat k={tx(lang, "Top theme", "最多的主題")} v={themes[0]?.[0] ?? "—"} />
        <Stat k={tx(lang, "Issuing regions", "發行地")} v={String(countBy(base, "region").length)} />
        <Stat k={tx(lang, "Commemorative share", "紀念票占比")} v={base.length ? `${Math.round((commemorative / base.length) * 100)}%` : "—"} />
      </div>

      <div className="mt-3 border border-line bg-card p-2">
        <p className="font-sans text-[10px] tracking-[0.16em] text-muted uppercase">
          {tx(lang, "Annual records", "每年紀錄")}
        </p>
        <YearLine years={years} byYear={byYear} maxYear={maxYear} activeYear={filters.year} onPick={(year) => onToggle("year", year)} />
        <p className="mt-2 text-xs text-muted">
          {tx(
            lang,
            "Select a point. The year is written on that point. Other filters still apply, and every year stays on the line.",
            "點一個圓點。年份會標在那個點上。其他篩選仍然有效，折線仍保留每一年。",
          )}
        </p>
      </div>

      <div className="mt-4 border border-line bg-card p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-sans text-[10px] tracking-[0.16em] text-vermilion uppercase">
              {tx(lang, "Issuing regions", "發行地")}
            </p>
            <h4 className="mt-1 font-display text-2xl">{tx(lang, "Stamps across borders", "各地的發行")}</h4>
          </div>
          <input
            value={regionQuery}
            onChange={(event) => onRegionQuery(event.target.value)}
            placeholder={tx(lang, "Search a region", "搜尋地區")}
            className="h-11 w-full max-w-xs border border-line bg-paper px-3 font-sans text-sm sm:w-56"
          />
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse font-sans text-sm">
            <thead className="text-left text-[10px] tracking-wide text-muted uppercase">
              <tr>
                <th className="py-2 font-medium">{tx(lang, "Region", "地區")}</th>
                <th className="py-2 font-medium">{tx(lang, "In view", "篩選後")}</th>
                <th className="py-2 font-medium">{tx(lang, "Catalogue", "目錄")}</th>
                <th className="py-2 font-medium">LastDodo</th>
              </tr>
            </thead>
            <tbody>
              {shownRegions.map(([name, count]) => {
                const external = LASTDODO[name]
                const active = filters.region === name
                return (
                  <tr key={name} className={active ? "text-vermilion" : ""}>
                    <td className="border-t border-line py-2">
                      <button type="button" className="text-left" onClick={() => onToggle("region", name)}>
                        {name}
                      </button>
                    </td>
                    <td className="border-t border-line py-2 tabular-nums">{selectedRegions[name] ?? 0}</td>
                    <td className="border-t border-line py-2 tabular-nums">{count}</td>
                    <td className="border-t border-line py-2">
                      {external ? (
                        <a className="underline" href={`https://www.lastdodo.com/en/areas/${external[1]}`} target="_blank" rel="noreferrer">
                          {external[0].toLocaleString("en-US")}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {tx(
            lang,
            "Source: cleaned Colnect records. The counts are records in this set.",
            "來源：整理後的 Colnect 紀錄。數字是這批紀錄的數量。",
          )}
        </p>
      </div>
    </div>
    ) : (
    <>
      <div className="mt-2 grid gap-2">
        <div className="border border-line bg-card p-4">
          <p className="font-sans text-[10px] tracking-[0.16em] text-muted uppercase">
            {tx(lang, "Theme breakdown", "主題")}
          </p>
          <ThemeDonut
            themes={themes}
            total={themes.reduce((sum, [, count]) => sum + count, 0)}
            active={filters.theme}
            onPick={(name) => onToggle("theme", name)}
          />
          <div className="mt-3 space-y-2">
            {themes.map(([name, count]) => (
              <button key={name} type="button" onClick={() => onToggle("theme", name)} className="block w-full text-left">
                <span className="flex justify-between font-sans text-xs">
                  <span className={filters.theme === name ? "text-vermilion" : ""}>{name}</span>
                  <span className="tabular-nums">{count}</span>
                </span>
                <span className="mt-1 block h-1.5 bg-sand">
                  <span className="block h-full bg-ink" style={{ width: `${(count / Math.max(1, themes[0]?.[1] ?? 1)) * 100}%` }} />
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="border border-line bg-card p-4">
          <p className="font-sans text-[10px] tracking-[0.16em] text-muted uppercase">
            {tx(lang, "Face value", "面值")}
          </p>
          <label className="mt-3 block font-sans text-xs text-muted">
            {tx(lang, "Currency / unit", "貨幣 / 單位")}
            <select className="mt-1 h-11 w-full border border-line bg-paper px-2" value={unit} onChange={(event) => onCurrency(event.target.value)}>
              {currencies.map(([name, count]) => (
                <option key={name} value={name}>
                  {name} ({count})
                </option>
              ))}
            </select>
          </label>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {tx(
              lang,
              `${faceBase.filter((plate) => plate.currency === unit).length} records with a number in this unit. ${new Set(faceBase.filter((plate) => plate.currency === unit).map((plate) => plate.denomination)).size} distinct denominations. The printed amount is not a market price.`,
              `這個單位裡有數字的紀錄 ${faceBase.filter((plate) => plate.currency === unit).length} 筆，不同面值 ${new Set(faceBase.filter((plate) => plate.currency === unit).map((plate) => plate.denomination)).size} 種。票面金額不是市價。`,
            )}
          </p>
          <div className="mt-3 space-y-2">
            {faces.map(([name, count]) => (
              <button key={name} type="button" onClick={() => onToggle("denomination", name)} className="flex w-full items-center gap-2 text-left font-sans text-xs">
                <span className={`w-24 shrink-0 truncate ${filters.denomination === name ? "text-vermilion" : ""}`}>{name.split(" ")[0]}</span>
                <span className="h-1.5 flex-1 bg-sand">
                  <span className="block h-full bg-vermilion" style={{ width: `${(count / faceMax) * 100}%` }} />
                </span>
                <span className="tabular-nums">{count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
    )}
    </>
  )
}

function YearLine({
  years,
  byYear,
  maxYear,
  activeYear,
  onPick,
}: {
  years: number[]
  byYear: Record<string, number>
  maxYear: number
  activeYear: string
  onPick: (year: string) => void
}) {
  const width = 720
  const left = 28
  const right = 16
  const baseline = 132
  const xAt = (index: number) => left + (index * (width - left - right)) / Math.max(1, years.length - 1)
  const yAt = (count: number) => baseline - 16 - (count / maxYear) * 96
  const points = years.map((year, index) => `${xAt(index)},${yAt(byYear[year] ?? 0)}`).join(" ")
  return (
    <svg viewBox={`0 0 ${width} 210`} className="mt-2 h-28 w-full" role="img" aria-label="Records by year">
      <line x1={left} x2={width - right} y1={baseline} y2={baseline} stroke="#cbbfa8" />
      <polyline points={points} fill="none" stroke="#335c67" strokeWidth="2" />
      {years.map((year, index) => {
        const count = byYear[year] ?? 0
        const x = xAt(index)
        const y = yAt(count)
        const active = activeYear === String(year)
        return (
          <g key={year} className="cursor-pointer" onClick={() => onPick(String(year))}>
            <title>{`${year}: ${count}`}</title>
            <line x1={x} x2={x} y1={y} y2={baseline} stroke={active ? "#9e2a2b" : "#e7dfd2"} />
            <circle cx={x} cy={y} r={active ? 5 : 3.2} fill={active ? "#9e2a2b" : "#335c67"} />
            <rect x={x - 12} y={18} width={24} height={baseline - 10} fill="transparent" />
            {active ? (
              <text x={x} y={Math.max(14, y - 8)} textAnchor="middle" fontSize="11" fill="#9e2a2b">
                {year}
              </text>
            ) : null}
            <text x={x} y={baseline + 16} textAnchor="middle" fontSize="9" fill={active ? "#9e2a2b" : "#6e6256"}>
              {String(year).slice(2)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function ThemeDonut({
  themes,
  total,
  active,
  onPick,
}: {
  themes: [string, number][]
  total: number
  active: string
  onPick: (name: string) => void
}) {
  const colors = ["#1c1612", "#c23a2e", "#8a6230", "#335c67", "#6e6256", "#d7c4a3", "#9e2a2b"]
  let offset = 0
  const circ = 2 * Math.PI * 42
  return (
    <div className="mt-3 flex items-center gap-4">
      <svg viewBox="0 0 120 120" className="h-16 w-16 shrink-0" aria-hidden="true">
        <circle cx="60" cy="60" r="42" fill="none" stroke="#e7dfd2" strokeWidth="14" />
        {themes.map(([name, count], index) => {
          const length = total ? (count / total) * circ : 0
          const dash = `${Math.max(0, length - 1)} ${circ}`
          const node = (
            <circle
              key={name}
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={colors[index % colors.length]}
              strokeWidth={active === name ? 18 : 14}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90 60 60)"
              className="cursor-pointer"
              onClick={() => onPick(name)}
            >
              <title>{`${name}: ${count}`}</title>
            </circle>
          )
          offset += length
          return node
        })}
        <text x="60" y="64" textAnchor="middle" fontSize="16" fill="#1c1612">
          {total}
        </text>
      </svg>
      <div className="min-w-0 flex-1 space-y-1">
        {themes.map(([name, count], index) => (
          <button key={name} type="button" className="flex w-full items-center gap-2 text-left font-sans text-[11px]" onClick={() => onPick(name)}>
            <i className="inline-block h-2 w-2" style={{ background: colors[index % colors.length] }} />
            <span className={active === name ? "text-vermilion" : ""}>{name}</span>
            <span className="ml-auto tabular-nums">{count}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function FilterRow({ label, options, active, onPick }: { label: string; options: string[]; active: string; onPick: (value: string) => void }) {
  return (
    <label className="museum-filter">
      <span>{label}</span>
      <select className="archive-select" value={active} onChange={(event) => onPick(event.target.value)}>
        <option value="All">All</option>
        {options.filter((option) => option && option !== "All").map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="border border-line bg-card px-3 py-3">
      <p className="font-sans text-[10px] tracking-[0.16em] text-muted uppercase">{k}</p>
      <p className="mt-2 font-display text-lg leading-tight">{v}</p>
    </div>
  )
}

function Fact({ k, v }: { k: string; v?: string }) {
  if (!v) return null
  return (
    <>
      <dt className="text-muted">{k}</dt>
      <dd>{v}</dd>
    </>
  )
}

function Thumb({
  plate,
  compact,
  onBroken,
}: {
  plate: { front_thumb_url?: string }
  compact?: boolean
  onBroken?: (url: string) => void
}) {
  const [broken, setBroken] = useState(false)
  const box = compact ? "h-14" : "h-24"
  if (!plate.front_thumb_url || broken) {
    return <span className={`grid ${box} place-items-center bg-sand font-sans text-[10px] text-muted`}>—</span>
  }
  return (
    <img
      src={plate.front_thumb_url}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        setBroken(true)
        const url = String(plate.front_thumb_url || "").trim()
        if (url) onBroken?.(url)
      }}
      className={`${box} w-full bg-sand object-contain`}
    />
  )
}

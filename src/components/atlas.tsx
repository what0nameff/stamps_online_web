import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { WorldMap } from "@/components/world-map"
import { REGIONS, type Region } from "@/data/countries"
import {
  CLASSES,
  findClass,
  letterIndexFrame,
  UPU_REGION_BARS,
  type IncomeBand,
  type MapLens,
} from "@/lib/global"
import { tx, useLang } from "@/lib/lang"
import {
  changeOver,
  countryName,
  downloadCsv,
  formatMetric,
  formatNum,
  formatPct,
  inRegion,
  lineFrame,
  METRICS,
  ROWS,
  rowAt,
  series,
  valueOf,
  YEAR_MAX,
  YEAR_MIN,
  endpoints,
  type MetricKey,
} from "@/lib/model"

const STROKES = [
  { stroke: "var(--color-ink)", dash: undefined as string | undefined },
  { stroke: "var(--color-vermilion)", dash: undefined },
  { stroke: "var(--color-ink)", dash: "6 4" },
  { stroke: "var(--color-vermilion)", dash: "2 3" },
  { stroke: "var(--color-muted)", dash: "1 4" },
]

const REGION_LABEL: Record<Region, { en: string; zh: string }> = {
  nordic: { en: "Nordic", zh: "北歐" },
  west: { en: "West", zh: "西歐" },
  central: { en: "Central", zh: "中歐" },
  south: { en: "South", zh: "南歐" },
  east: { en: "East", zh: "東歐" },
  other: { en: "Other", zh: "其他" },
}

function metricLabel(key: MetricKey, lang: "en" | "zh") {
  const copy: Record<MetricKey, { en: string; zh: string }> = {
    lettersPerPerson: { en: "Letters per person", zh: "每人信件" },
    parcelsPerPerson: { en: "Parcels per person", zh: "每人包裹" },
    uspLettersPerPerson: { en: "USP letters per person", zh: "每人信件（普遍服務）" },
    letterBoxes: { en: "Letter boxes", zh: "郵筒" },
    offices: { en: "Offices", zh: "郵局與代辦點" },
  }
  return copy[key][lang]
}

function isoFrom(input: unknown) {
  if (!input || typeof input !== "object") return null
  const obj = input as { iso?: string; payload?: { iso?: string } }
  return obj.iso ?? obj.payload?.iso ?? null
}

function matchCountry(query: string) {
  const q = query.trim()
  if (!q) return null
  const lower = q.toLowerCase()
  const list = inRegion("all")
  return (
    list.find((country) => country.en.toLowerCase() === lower || country.zh === q)?.iso ??
    list.find((country) => country.en.toLowerCase().startsWith(lower) || country.zh.startsWith(q))?.iso ??
    null
  )
}

export function Atlas() {
  const { lang } = useLang()
  const [year, setYear] = useState(YEAR_MAX)
  const [metric, setMetric] = useState<MetricKey>("lettersPerPerson")
  const [region, setRegion] = useState<Region | "all">("all")
  const [selected, setSelected] = useState("SE")
  const [pins, setPins] = useState<string[]>(["SE", "DE", "FR", "IT"])
  const [span, setSpan] = useState<[number, number]>([YEAR_MIN, YEAR_MAX])
  const [tableOpen, setTableOpen] = useState(false)
  const [lens, setLens] = useState<MapLens>("letters")
  const [continent, setContinent] = useState("")
  const [band, setBand] = useState<IncomeBand | "all">("all")
  const [development, setDevelopment] = useState<"all" | "developed" | "developing">("all")
  const [picked, setPicked] = useState("HK")
  const [query, setQuery] = useState("")

  const pool = inRegion(region).map((c) => c.iso)
  const lineIsos = [selected, ...pins.filter((iso) => iso !== selected)].slice(0, 5)
  const frame = useMemo(() => lineFrame(lineIsos, metric), [lineIsos, metric])

  const bars = pool
    .map((iso) => {
      const value = valueOf(rowAt(iso, year), metric)
      return value == null ? null : { iso, name: countryName(iso, lang), value }
    })
    .filter((row): row is { iso: string; name: string; value: number } => row != null)
    .sort((a, b) => b.value - a.value)

  const dots = pool
    .map((iso) => {
      const letters = changeOver(iso, "lettersPerPerson", span[0], span[1])
      const parcels = changeOver(iso, "parcelsPerPerson", span[0], span[1])
      if (!letters?.from || !letters.to || letters.from.year === letters.to.year) return null
      if (!parcels?.from || !parcels.to || parcels.from.year === parcels.to.year) return null
      return {
        iso,
        name: countryName(iso, lang),
        x: letters.to.value - letters.from.value,
        y: parcels.to.value - parcels.from.value,
      }
    })
    .filter((row): row is { iso: string; name: string; x: number; y: number } => row != null)

  const current = valueOf(rowAt(selected, year), metric)
  const ends = endpoints(series(selected, metric))
  const uspEnds = endpoints(series(selected, "uspLettersPerPerson"))
  const pinned = pins.includes(selected)

  function togglePin() {
    setPins((currentPins) => {
      if (currentPins.includes(selected)) return currentPins.filter((iso) => iso !== selected)
      return [...currentPins, selected].slice(-4)
    })
  }

  const tableRows = ROWS.filter((row) => row.iso === selected)

  return (
    <section id="atlas" className="folio">
      <div className="folio-spread">
      <article className="folio-page">
      <header className="folio-running">
        <span>04 — Atlas</span>
        <span>{year}</span>
      </header>
      <p className="font-sans text-xs tracking-[0.22em] text-vermilion uppercase">04 — Atlas</p>
      <h2 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-balance md:text-6xl">
        {tx(lang, "Where the letter thinned", "信變薄的地方")}
      </h2>
      <p className="mt-4 max-w-2xl font-display text-lg leading-snug text-pretty text-ink md:text-xl">
        {tx(
          lang,
          "Letters are coloured only where the European Commission published a row. Income and development colour every classified country — those are groups, not letter volumes.",
          "信件只給歐盟委員會公布過的國家上色。收入和發達／發展中會給所有已分類的國家上色——那是分組，不是信件件數。",
        )}
      </p>

      <div className="mt-8 flex flex-col gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={lens === "letters"} onClick={() => setLens("letters")}>
            {tx(lang, "Europe letters", "歐洲信件")}
          </FilterChip>
          <FilterChip active={lens === "income"} onClick={() => setLens("income")}>
            {tx(lang, "Income", "高收入與中收入")}
          </FilterChip>
          <FilterChip active={lens === "development"} onClick={() => setLens("development")}>
            {tx(lang, "Developed / developing", "發達與發展中")}
          </FilterChip>
        </div>
        {lens === "letters" ? (
        <>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={region === "all"} onClick={() => setRegion("all")}>
            {tx(lang, "All", "全部")}
          </FilterChip>
          {REGIONS.map((item) => (
            <FilterChip key={item} active={region === item} onClick={() => setRegion(item)}>
              {REGION_LABEL[item][lang]}
            </FilterChip>
          ))}
        </div>
        <label className="flex flex-col gap-1 font-sans text-xs tracking-wide text-muted uppercase">
          {tx(lang, "Find a country in the table", "在表裡找國家")}
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return
              event.preventDefault()
              const hit = matchCountry(query)
              if (hit) setSelected(hit)
            }}
            placeholder={tx(lang, "Type a name, then Enter", "輸入名字，然後 Enter")}
            className="h-11 border border-line bg-card px-3 font-sans text-sm text-ink normal-case"
          />
        </label>
        <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_auto]">
          <label className="flex flex-col gap-1 font-sans text-xs tracking-wide text-muted uppercase">
            {tx(lang, "Measure", "指標")}
            <select
              className="h-11 border border-line bg-card px-3 font-sans text-sm text-ink normal-case"
              value={metric}
              onChange={(event) => setMetric(event.target.value as MetricKey)}
            >
              {METRICS.map((key) => (
                <option key={key} value={key}>
                  {metricLabel(key, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 font-sans text-xs tracking-wide text-muted uppercase">
            {tx(lang, "Country", "國家")}
            <select
              className="h-11 border border-line bg-card px-3 font-sans text-sm text-ink normal-case"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              {inRegion("all").map((c) => (
                <option key={c.iso} value={c.iso}>
                  {c[lang]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={togglePin}
            className="h-11 self-end border border-ink px-4 font-sans text-sm"
            aria-pressed={pinned}
          >
            {pinned ? tx(lang, "Unpin from line", "從折線移除") : tx(lang, "Pin to line", "釘上折線")}
          </button>
        </div>
        <label className="font-sans text-xs tracking-wide text-muted uppercase">
          {tx(lang, "Year on the map and bars", "地圖與長條圖的年份")}
          <span className="ml-2 text-ink tabular-nums">{year}</span>
          <input
            className="mt-2"
            type="range"
            min={YEAR_MIN}
            max={YEAR_MAX}
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
          />
        </label>
        </>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <FilterChip
              active={lens === "income" ? band === "all" : development === "all"}
              onClick={() => (lens === "income" ? setBand("all") : setDevelopment("all"))}
            >
              {tx(lang, "All", "全部")}
            </FilterChip>
            {lens === "income" ? (
              <>
                <FilterChip active={band === "high"} onClick={() => setBand("high")}>
                  {tx(lang, `High income · ${BAND_COUNT.high}`, `高收入 · ${BAND_COUNT.high}`)}
                </FilterChip>
                <FilterChip active={band === "middle"} onClick={() => setBand("middle")}>
                  {tx(lang, `Middle income · ${BAND_COUNT.middle}`, `中收入 · ${BAND_COUNT.middle}`)}
                </FilterChip>
                <FilterChip active={band === "low"} onClick={() => setBand("low")}>
                  {tx(lang, `Low income · ${BAND_COUNT.low}`, `低收入 · ${BAND_COUNT.low}`)}
                </FilterChip>
              </>
            ) : (
              <>
                <FilterChip active={development === "developed"} onClick={() => setDevelopment("developed")}>
                  {tx(lang, `Developed · ${DEV_COUNT.developed}`, `發達國家 · ${DEV_COUNT.developed}`)}
                </FilterChip>
                <FilterChip active={development === "developing"} onClick={() => setDevelopment("developing")}>
                  {tx(lang, `Developing · ${DEV_COUNT.developing}`, `發展中國家 · ${DEV_COUNT.developing}`)}
                </FilterChip>
              </>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <WorldMap
            year={year}
            metric={metric}
            region={region}
            selected={lens === "letters" ? selected : picked}
            onSelect={lens === "letters" ? setSelected : setPicked}
            lens={lens}
            band={band}
            development={development}
            continent={continent}
            onContinent={setContinent}
            label={
              lens === "letters"
                ? tx(lang, `${metricLabel(metric, "en")} · ${year}`, `${metricLabel(metric, "zh")} · ${year}`)
                : lens === "income"
                  ? tx(lang, "World Bank income group", "世界銀行收入組")
                  : tx(lang, "UN developed and developing regions", "聯合國發達與發展中地區")
            }
          />
        </div>
        <aside className="flex flex-col justify-between border border-line bg-card p-5 lg:col-span-4">
          {lens === "letters" ? (
            <>
          <div>
            <p className="font-sans text-xs tracking-[0.18em] text-muted uppercase">{selected}</p>
            <h3 className="mt-1 font-display text-4xl">{countryName(selected, lang)}</h3>
            <p className="mt-6 font-sans text-xs tracking-wide text-muted uppercase">
              {metricLabel(metric, lang)} · {year}
            </p>
            <p className="font-display text-6xl tabular-nums leading-none">
              {current == null ? "—" : formatMetric(current, metric)}
            </p>
            {current == null && ends?.from && ends.to && (
              <p className="mt-3 text-sm text-muted">
                {tx(
                  lang,
                  `No figure for ${year}. Published years run ${ends.from.year}–${ends.to.year}.`,
                  `${year} 年沒有這個數字。已公布的年份是 ${ends.from.year}–${ends.to.year}。`,
                )}
              </p>
            )}
            <p className="mt-4 font-display text-lg leading-snug text-pretty">
              <Insight iso={selected} metric={metric} ends={ends} uspEnds={uspEnds} lang={lang} />
            </p>
          </div>
          <p className="mt-6 font-sans text-xs leading-relaxed text-muted">
            {tx(
              lang,
              "Per person is the fair comparison. Raw “thousand items” in the download are DG GROW’s unit: 13,199,000 thousand items is 13.2 billion letters.",
              "每人數字才方便比較。下載檔裡的 thousand items 是歐盟原單位：13,199,000 千件等於 132 億封信。",
            )}
          </p>
            </>
          ) : (
            <ClassCard iso={picked} lang={lang} />
          )}
        </aside>
      </div>
      {lens !== "letters" ? <GlobalPanels lang={lang} part="bars" /> : null}
      </article>
      <article className="folio-page">
      {lens === "letters" ? (
      <div className="border border-line bg-card p-4">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
          <h3 className="font-display text-2xl">
            {tx(lang, "Pinned countries", "釘選的國家")} · {metricLabel(metric, lang)}
          </h3>
          <p className="font-sans text-xs text-muted">
            {tx(lang, "Brush the strip to set the scatter’s years", "拖動下方時間條，決定散點圖的年份")}
          </p>
        </div>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={frame} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--color-line)" vertical={false} />
              <XAxis dataKey="year" tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
              <YAxis tick={{ fill: "var(--color-muted)", fontSize: 12 }} width={48} />
              <Tooltip
                contentStyle={tipStyle}
                formatter={(value) =>
                  typeof value === "number" ? formatMetric(value, metric) : "—"
                }
              />
              {lineIsos.map((iso, index) => (
                <Line
                  key={iso}
                  type="monotone"
                  dataKey={iso}
                  name={countryName(iso, lang)}
                  stroke={STROKES[index]?.stroke ?? "var(--color-ink)"}
                  strokeDasharray={STROKES[index]?.dash}
                  strokeWidth={iso === selected ? 2.4 : 1.6}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ))}
              <Brush
                dataKey="year"
                height={28}
                stroke="var(--color-vermilion)"
                fill="var(--color-paper)"
                onChange={(range) => {
                  if (range?.startIndex == null || range.endIndex == null) return
                  const start = frame[range.startIndex]?.year
                  const end = frame[range.endIndex]?.year
                  setSpan((prev) => (prev[0] === start && prev[1] === end ? prev : [start, end]))
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-sans text-xs">
          {lineIsos.map((iso, index) => (
            <li key={iso} className="flex items-center gap-2">
              <span
                className="inline-block h-0.5 w-6"
                style={{
                  background: STROKES[index]?.stroke,
                  borderTop: STROKES[index]?.dash ? "1px dashed var(--color-ink)" : undefined,
                }}
              />
              {countryName(iso, lang)}
            </li>
          ))}
        </ul>
      </div>
      ) : null}
      {lens === "letters" ? (
      <>
      <div className="mt-4 grid gap-4">
        <div className="border border-line bg-card p-4">
          <h3 className="font-display text-2xl">
            {tx(lang, "Ranked", "排名")} · {year}
          </h3>
          <p className="font-sans text-xs text-muted">
            {tx(
              lang,
              `Highest 12 of ${bars.length} countries with a figure. Click a bar.`,
              `有數字的 ${bars.length} 國裡，最高的 12 個。點長條。`,
            )}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={bars.slice(0, 12)}
                layout="vertical"
                margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--color-line)" horizontal={false} />
                <XAxis type="number" tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="iso"
                  width={40}
                  interval={0}
                  tick={{ fill: "var(--color-ink)", fontSize: 12 }}
                />
                <Tooltip contentStyle={tipStyle} />
                <Bar
                  dataKey="value"
                  isAnimationActive={false}
                  onClick={(row) => {
                    const iso = isoFrom(row)
                    if (iso) setSelected(iso)
                  }}
                >
                  {bars.slice(0, 12).map((row) => (
                    <Cell
                      key={row.iso}
                      fill={row.iso === selected ? "var(--color-ink)" : "var(--color-vermilion)"}
                      cursor="pointer"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="border border-line bg-card p-4">
          <h3 className="font-display text-2xl">
            {tx(lang, "Letters down, parcels up?", "信降，包裹升？")}
          </h3>
          <p className="font-sans text-xs text-muted">
            {tx(
              lang,
              `Change in items per person, ${span[0]}–${span[1]}. Not a percent, so a tiny starting base cannot dominate. Upper left: fewer letters, more parcels.`,
              `${span[0]}–${span[1]}，每人件數的增減，不是百分比，免得基數很小的國家把圖拉變形。左上：信更少，包裹更多。`,
            )}
          </p>
          <div className="h-72">
            {dots.length === 0 ? (
              <p className="pt-10 text-sm text-muted">
                {tx(
                  lang,
                  "Not enough published years in this window. Widen the brush.",
                  "這個年份窗口裡，公布的年數不夠。把時間條拉寬。",
                )}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 12, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid stroke="var(--color-line)" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name="letters"
                    tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name="parcels"
                    tick={{ fill: "var(--color-muted)", fontSize: 12 }}
                  />
                  <ReferenceLine x={0} stroke="var(--color-ink)" />
                  <ReferenceLine y={0} stroke="var(--color-ink)" />
                  <Tooltip
                    contentStyle={tipStyle}
                    formatter={(value, name) => [
                      typeof value === "number" ? formatNum(value, 1) : "—",
                      name === "letters" ? tx(lang, "Letters / person", "每人信件") : tx(lang, "Parcels / person", "每人包裹"),
                    ]}
                  />
                  <Scatter
                    data={dots}
                    isAnimationActive={false}
                    onClick={(row) => {
                      const iso = isoFrom(row)
                      if (iso) setSelected(iso)
                    }}
                  >
                    {dots.map((dot) => (
                      <Cell
                        key={dot.iso}
                        fill={dot.iso === selected ? "var(--color-ink)" : "var(--color-vermilion)"}
                        cursor="pointer"
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="h-11 border border-ink px-4 font-sans text-sm"
          onClick={() => setTableOpen((open) => !open)}
          aria-expanded={tableOpen}
        >
          {tableOpen
            ? tx(lang, "Hide the rows", "收起原表")
            : tx(lang, `Show ${countryName(selected, lang)}’s rows`, `看${countryName(selected, lang)}的原表`)}
        </button>
        <button
          type="button"
          className="h-11 bg-ink px-4 font-sans text-sm text-paper"
          onClick={downloadCsv}
        >
          {tx(lang, `Download ${ROWS.length} rows (CSV)`, `下載 ${ROWS.length} 行（CSV）`)}
        </button>
      </div>
      {tableOpen && (
        <div className="mt-3 overflow-x-auto border border-line">
          <table className="w-full min-w-[640px] border-collapse font-sans text-sm">
            <thead className="bg-sand text-left text-xs tracking-wide text-ink uppercase">
              <tr>
                <th className="px-3 py-2 font-medium">{tx(lang, "Year", "年")}</th>
                <th className="px-3 py-2 font-medium">{tx(lang, "Letters / person", "每人信件")}</th>
                <th className="px-3 py-2 font-medium">{tx(lang, "Parcels / person", "每人包裹")}</th>
                <th className="px-3 py-2 font-medium">{tx(lang, "USP letters", "普遍服務信件")}</th>
                <th className="px-3 py-2 font-medium">{tx(lang, "Boxes", "郵筒")}</th>
                <th className="px-3 py-2 font-medium">{tx(lang, "Offices", "網點")}</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr key={row.year} className="border-t border-line tabular-nums">
                  <td className="px-3 py-2">{row.year}</td>
                  <td className="px-3 py-2">{cell(row.lettersPerPerson, 1)}</td>
                  <td className="px-3 py-2">{cell(row.parcelsPerPerson, 1)}</td>
                  <td className="px-3 py-2">{cell(row.uspLettersPerPerson, 1)}</td>
                  <td className="px-3 py-2">{cell(row.letterBoxes, 0)}</td>
                  <td className="px-3 py-2">{cell(row.offices, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </>
      ) : (
        <GlobalPanels lang={lang} part="index" />
      )}
      </article>
      </div>
    </section>
  )
}

const BAND_COUNT = {
  high: CLASSES.filter((row) => row.band === "high").length,
  middle: CLASSES.filter((row) => row.band === "middle").length,
  low: CLASSES.filter((row) => row.band === "low").length,
}

const DEV_COUNT = {
  developed: CLASSES.filter((row) => row.development === "developed").length,
  developing: CLASSES.filter((row) => row.development === "developing").length,
}

function ClassCard({ iso, lang }: { iso: string; lang: "en" | "zh" }) {
  const klass = findClass(iso)
  if (!klass) return null
  const letters = klass.postalIso ? valueOf(rowAt(klass.postalIso, YEAR_MAX), "lettersPerPerson") : null
  return (
    <>
      <div>
        <p className="font-sans text-xs tracking-[0.18em] text-muted uppercase">{klass.iso}</p>
        <h3 className="mt-1 font-display text-4xl">{lang === "zh" ? klass.zh : klass.en}</h3>
        <p className="mt-6 font-sans text-xs tracking-wide text-muted uppercase">
          {lang === "zh"
            ? klass.bandZh
            : klass.band === "high"
              ? "High income"
              : klass.band === "middle"
                ? "Middle income"
                : "Low income"}
        </p>
        <p className="font-display text-4xl leading-none">{lang === "zh" ? klass.incomeZh : klass.incomeEn}</p>
        <p className="mt-4 font-display text-2xl">{lang === "zh" ? klass.developmentZh : klass.development}</p>
        {klass.ldc ? (
          <p className="mt-2 font-sans text-sm text-vermilion">
            {tx(lang, "Also a least developed country", "同時是最不發達國家")}
          </p>
        ) : null}
        <p className="mt-4 font-display text-lg leading-snug text-pretty">
          {letters == null
            ? tx(
                lang,
                "This global file has no letter volume for the country. The UPU country query did not return a downloadable table, so those cells were left empty.",
                "這張全球表沒有這個國家的信件件數。萬國郵聯逐國查詢沒有給出可下載的表，所以這些格子留空。",
              )
            : tx(
                lang,
                `DG GROW, not UPU: ${formatMetric(letters, "lettersPerPerson")} letters per person in ${YEAR_MAX}.`,
                `這格是歐盟 DG GROW，不是萬國郵聯：${YEAR_MAX} 年每人信件 ${formatMetric(letters, "lettersPerPerson")}。`,
              )}
        </p>
      </div>
      <p className="mt-6 font-sans text-xs leading-relaxed text-muted">
        {tx(
          lang,
          "Income is the World Bank’s current group. Middle income joins upper-middle and lower-middle. Developed and developing follow UN regions, so a place can be high income and still developing. Hong Kong is one.",
          "收入是世界銀行現時分組。中收入把中高收入和中低收入併在一起。發達與發展中跟聯合國地區，所以一個地方可以是高收入，同時仍屬發展中。香港就是。",
        )}
      </p>
    </>
  )
}

function GlobalPanels({ lang, part }: { lang: "en" | "zh"; part: "bars" | "index" }) {
  const bars = UPU_REGION_BARS.map((row) => ({
    id: row.id,
    name: lang === "zh" ? row.zh : row.en,
    value: row.domesticLetterBillion ?? 0,
    kind: row.kind,
  })).sort((a, b) => a.value - b.value)
  const index = letterIndexFrame()

  if (part === "bars") return (
      <div className="mt-4 border border-line bg-card p-4">
        <h3 className="font-display text-2xl">
          {tx(lang, "Domestic letter-post, 2024", "2024 年國內信函")}
        </h3>
        <p className="font-sans text-xs text-muted">
          {tx(
            lang,
            "Billion items. UPU regional estimates, not per person, and not the Europe table. Industrialized countries are ink.",
            "單位是十億件。萬國郵聯的地區估計，不是每人，也不是歐洲那張表。工業化國家是墨色。",
          )}
        </p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bars} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
              <CartesianGrid stroke="var(--color-line)" horizontal={false} />
              <XAxis type="number" tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="name"
                width={108}
                interval={0}
                tick={{ fill: "var(--color-ink)", fontSize: 12 }}
              />
              <Tooltip contentStyle={tipStyle} />
              <Bar dataKey="value" isAnimationActive={false}>
                {bars.map((row) => (
                  <Cell
                    key={row.id}
                    fill={row.kind === "industrialized" ? "var(--color-ink)" : "var(--color-vermilion)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
  )
  return (
      <div className="border border-line bg-card p-4">
        <h3 className="font-display text-2xl">{tx(lang, "World index, 2015 = 100", "全球指數，2015 = 100")}</h3>
        <p className="font-sans text-xs text-muted">
          {tx(
            lang,
            "Only the years the report printed. 2016, 2018 and 2020 were not published, and were not filled in.",
            "只有報告印出來的年份。2016、2018、2020 沒有公布，也沒有補上。",
          )}
        </p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={index} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--color-line)" vertical={false} />
              <XAxis dataKey="year" tick={{ fill: "var(--color-muted)", fontSize: 12 }} />
              <YAxis tick={{ fill: "var(--color-muted)", fontSize: 12 }} width={40} />
              <Tooltip contentStyle={tipStyle} />
              <Line
                type="monotone"
                dataKey="domestic"
                name={tx(lang, "Domestic letters", "國內信函")}
                stroke="var(--color-ink)"
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="international"
                name={tx(lang, "International letters", "國際信函")}
                stroke="var(--color-vermilion)"
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 font-sans text-sm">
          <a className="text-ink underline" href="/static/country-class.csv">
            country-class.csv
          </a>
          <a className="text-ink underline" href="/static/upu-region-2024.csv">
            upu-region-2024.csv
          </a>
          <a className="text-ink underline" href="/static/upu-letter-index.csv">
            upu-letter-index.csv
          </a>
        </div>
      </div>
  )
}

function cell(value: number | undefined, digits: number) {
  if (value == null) return "—"
  return new Intl.NumberFormat("en-GB", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value)
}

function Insight({
  iso,
  metric,
  ends,
  uspEnds,
  lang,
}: {
  iso: string
  metric: MetricKey
  ends: ReturnType<typeof endpoints>
  uspEnds: ReturnType<typeof endpoints>
  lang: "en" | "zh"
}) {
  const name = countryName(iso, lang)
  if (!ends?.from || !ends.to || ends.pct == null) {
    return (
      <>
        {tx(
          lang,
          `${name} does not have a long enough published series for this measure.`,
          `${name}在這項指標上，沒有夠長的已公布序列。`,
        )}
      </>
    )
  }
  const main = tx(
    lang,
    `${name}: ${formatMetric(ends.from.value, metric)} in ${ends.from.year} to ${formatMetric(ends.to.value, metric)} in ${ends.to.year} (${formatPct(ends.pct)}).`,
    `${name}：${ends.from.year} 年 ${formatMetric(ends.from.value, metric)}，到 ${ends.to.year} 年 ${formatMetric(ends.to.value, metric)}（${formatPct(ends.pct)}）。`,
  )
  const extra =
    metric === "lettersPerPerson" &&
    ends.to.year < 2018 &&
    uspEnds?.pct != null &&
    uspEnds.to.year > ends.to.year
      ? tx(
          lang,
          ` The universal-service series continues: ${formatMetric(uspEnds.from.value, "uspLettersPerPerson")} in ${uspEnds.from.year} to ${formatMetric(uspEnds.to.value, "uspLettersPerPerson")} in ${uspEnds.to.year}.`,
          ` 普遍服務的序列更長：${uspEnds.from.year} 年 ${formatMetric(uspEnds.from.value, "uspLettersPerPerson")}，到 ${uspEnds.to.year} 年 ${formatMetric(uspEnds.to.value, "uspLettersPerPerson")}。`,
        )
      : ""
  return (
    <>
      {main}
      {extra}
    </>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-11 shrink-0 px-3 font-sans text-sm ${active ? "bg-ink text-paper" : "border border-line bg-card text-ink"}`}
    >
      {children}
    </button>
  )
}

const tipStyle = {
  background: "var(--color-card)",
  border: "1px solid var(--color-line)",
  borderRadius: 0,
  fontSize: 12,
}

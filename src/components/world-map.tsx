import { useEffect, useMemo, useRef, useState } from "react"
import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo"
import { feature } from "topojson-client"
import world from "world-atlas/countries-110m.json"
import { COUNTRIES, type Region } from "@/data/countries"
import {
  CLASS_BY_MAP,
  findClass,
  type Development,
  type IncomeBand,
  type MapLens,
} from "@/lib/global"
import { tx, useLang } from "@/lib/lang"
import { formatMetric, rowAt, valueOf, YEAR_MAX, type MetricKey } from "@/lib/model"
import { mix, PALETTE } from "@/lib/palette"

type Feat = { id?: string | number; geometry: unknown }

const topo = world as unknown as { objects: { countries: object } }
const countriesFc = feature(topo as never, topo.objects.countries as never) as { features: Feat[] }
const metaByMapId = new Map(COUNTRIES.map((country) => [country.mapId, country]))

const SPHERE = { type: "Sphere" as const }
const COPENHAGEN: [number, number] = [12.57, 55.68]
const HONG_KONG: [number, number] = [114.17, 22.32]

const CONTINENT_FILL: Record<string, string> = {
  Americas: "#a9c0c4",
  Europe: "#6d8c90",
  Asia: "#e0b15c",
  Africa: "#4f6e76",
  Oceania: "#d7a394",
}

const CONTINENT_ON: Record<string, string> = {
  Americas: "#6f98a0",
  Europe: "#3f646c",
  Asia: "#c48a2a",
  Africa: "#2f4e56",
  Oceania: "#c23a2e",
}

const PLACE_MARKS: Array<[string, number, number, string, number, number]> = [
  ["CA", -106, 58, "Americas", 0, -14],
  ["MX", -102, 23, "Americas", 0, 16],
  ["UK", -2, 54, "Europe", -16, -14],
  ["NL", 5.5, 52.2, "Europe", 16, -16],
  ["FR", 2.2, 46.4, "Europe", -16, 14],
  ["CH", 8.2, 46.8, "Europe", 16, 14],
  ["AB", 41.2, 43.1, "Asia", 12, -12],
  ["IN", 79, 22, "Asia", 0, 16],
  ["KR", 128, 36.4, "Asia", -14, -14],
  ["JP", 138, 36, "Asia", 16, -10],
  ["HK", 114.2, 22.3, "Asia", 14, 12],
  ["SG", 103.8, 1.3, "Asia", 0, 16],
  ["AU", 134, -25, "Oceania", 0, 16],
]

export function WorldMap({
  year,
  metric,
  region,
  selected,
  onSelect,
  label,
  variant = "full",
  lens = "letters",
  band = "all",
  development = "all",
  continent = "",
  showRoute = false,
  onContinent,
}: {
  year: number
  metric: MetricKey
  region: Region | "all"
  selected: string
  onSelect: (iso: string) => void
  label: string
  variant?: "full" | "preview"
  lens?: MapLens
  band?: IncomeBand | "all"
  development?: Development | "all"
  continent?: string
  showRoute?: boolean
  onContinent?: (id: string) => void
}) {
  const { lang } = useLang()
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(720)
  const [hover, setHover] = useState<string | null>(null)
  const preview = variant === "preview"

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const apply = () => setWidth(Math.max(280, el.clientWidth))
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const height = Math.round(Math.max(210, width * 0.54))

  const values = COUNTRIES.map((country) => valueOf(rowAt(country.iso, year), metric)).filter(
    (value): value is number => value != null,
  )
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 1

  const drawn = useMemo(() => {
    const projection = geoNaturalEarth1().fitExtent(
      [
        [12, 10],
        [width - 12, height - 10],
      ],
      SPHERE,
    )
    const path = geoPath(projection)
    const cph = projection(COPENHAGEN)
    const hk = projection(HONG_KONG)
    let route: string | null = null
    if (cph && hk) {
      const mx = (cph[0] + hk[0]) / 2
      const my = Math.min(cph[1], hk[1]) - Math.hypot(hk[0] - cph[0], hk[1] - cph[1]) * 0.22
      route = `M ${cph[0]} ${cph[1]} Q ${mx} ${my} ${hk[0]} ${hk[1]}`
    }
    const marks = PLACE_MARKS.map(([code, lon, lat, group, dx, dy]) => {
      const point = projection([lon, lat])
      return point ? { code, group, x: point[0], y: point[1], dx, dy } : null
    }).filter((mark): mark is { code: string; group: string; x: number; y: number; dx: number; dy: number } => mark != null)
    return {
      path,
      route,
      cph,
      hk,
      marks,
      sphere: path(SPHERE),
      graticule: path(geoGraticule10()),
    }
  }, [width, height])

  const hoverLabel = (() => {
    if (!hover) return label
    if (lens === "letters") {
      const known = COUNTRIES.find((country) => country.iso === hover)
      return known ? known[lang] : hover
    }
    const klass = findClass(hover)
    return klass ? (lang === "zh" ? klass.zh : klass.en) : hover
  })()

  return (
    <div ref={ref} className="border border-line bg-card">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={label}
        className={`block max-w-full overflow-hidden ${preview ? "pointer-events-none" : ""}`}
      >
        {drawn.sphere && lens !== "places" && <path d={drawn.sphere} fill={PALETTE.card} stroke={PALETTE.line} strokeWidth={1} />}
        {drawn.graticule && lens !== "places" && (
          <path d={drawn.graticule} fill="none" stroke={PALETTE.line} strokeWidth={0.6} opacity={0.85} />
        )}
        {countriesFc.features.map((feat, index) => {
          const d = drawn.path(feat as never)
          if (!d) return null
          const mapId = feat.id == null ? "" : String(feat.id)
          if (lens !== "letters") {
            const klass = CLASS_BY_MAP.get(mapId)
            if (!klass || (lens === "development" && klass.development === "unclassified")) {
              return (
                <path
                  key={`land-${index}`}
                  d={d}
                  fill={mix(PALETTE.paper, PALETTE.sand, 0.72)}
                  stroke={PALETTE.paper}
                  strokeWidth={0.45}
                  vectorEffect="non-scaling-stroke"
                />
              )
            }
            const regionName = klass.unRegion
            const block = continent !== ""
            const faded = block
              ? regionName !== continent
              : lens === "income"
                ? band !== "all" && klass.band !== band
                : development !== "all" && klass.development !== development
            const fill =
              lens === "income"
                ? klass.band === "high"
                  ? PALETTE.ink
                  : klass.band === "middle"
                    ? PALETTE.vermilion
                    : PALETTE.muted
                : klass.development === "developed"
                  ? PALETTE.ink
                  : PALETTE.vermilion
            const painted = block
              ? regionName === continent
                ? (CONTINENT_ON[regionName] ?? fill)
                : "#efe6d6"
              : faded
                ? "#e7dfd2"
                : fill
            const active = klass.iso === selected
            return (
              <path
                key={klass.mapId}
                d={d}
                fill={painted}
                opacity={1}
                stroke={lens === "places" ? "#fbf7ef" : active ? PALETTE.card : PALETTE.paper}
                strokeWidth={lens === "places" ? 0.7 : active ? 2.2 : 0.55}
                vectorEffect="non-scaling-stroke"
                tabIndex={preview ? undefined : 0}
                role={preview ? undefined : "button"}
                aria-label={preview ? undefined : klass.en}
                aria-pressed={preview ? undefined : active}
                onMouseEnter={preview ? undefined : () => setHover(klass.iso)}
                onMouseLeave={preview ? undefined : () => setHover(null)}
                onFocus={preview ? undefined : () => setHover(klass.iso)}
                onBlur={preview ? undefined : () => setHover(null)}
                onClick={preview ? undefined : () => onSelect(klass.iso)}
                onKeyDown={
                  preview
                    ? undefined
                    : (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault()
                          onSelect(klass.iso)
                        }
                      }
                }
              />
            )
          }
          const meta =
            metaByMapId.get(mapId) ??
            (mapId ? metaByMapId.get(String(Number(mapId))) : undefined)
          if (!meta) {
            return (
              <path
                key={`land-${index}`}
                d={d}
                fill={mix(PALETTE.paper, PALETTE.sand, 0.72)}
                stroke={PALETTE.paper}
                strokeWidth={0.45}
                vectorEffect="non-scaling-stroke"
              />
            )
          }
          const value = valueOf(rowAt(meta.iso, year), metric)
          const regionName = findClass(meta.iso)?.unRegion ?? ""
          const block = continent !== ""
          const faded = !block && region !== "all" && meta.region !== region
          const t = value == null || max === min ? 0.28 : (value - min) / (max - min)
          const dataFill = value == null ? PALETTE.line : mix(PALETTE.sand, PALETTE.vermilion, t)
          const fill = block
            ? regionName === continent
              ? (CONTINENT_ON[regionName] ?? dataFill)
              : "#efe6d6"
            : faded
              ? "#e7dfd2"
              : dataFill
          const active = meta.iso === selected
          return (
            <path
              key={meta.iso}
              d={d}
              fill={faded ? "#e7dfd2" : fill}
              opacity={1}
              stroke={active ? PALETTE.ink : PALETTE.paper}
              strokeWidth={active ? 1.8 : 0.55}
              vectorEffect="non-scaling-stroke"
              tabIndex={preview ? undefined : 0}
              role={preview ? undefined : "button"}
              aria-label={preview ? undefined : meta.en}
              aria-pressed={preview ? undefined : active}
              onMouseEnter={preview ? undefined : () => setHover(meta.iso)}
              onMouseLeave={preview ? undefined : () => setHover(null)}
              onFocus={preview ? undefined : () => setHover(meta.iso)}
              onBlur={preview ? undefined : () => setHover(null)}
              onClick={preview ? undefined : () => onSelect(meta.iso)}
              onKeyDown={
                preview
                  ? undefined
                  : (event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        onSelect(meta.iso)
                      }
                    }
              }
            />
          )
        })}
        {continent !== "" &&
          drawn.marks
            .filter((mark) => mark.group === continent)
            .map((mark) => (
              <g key={mark.code} pointerEvents="none">
                <circle cx={mark.x} cy={mark.y} r={2.2} fill="#1c1612" />
                <text
                  x={mark.x + mark.dx}
                  y={mark.y + mark.dy}
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="Outfit, sans-serif"
                  fill="#1c1612"
                >
                  {mark.code}
                </text>
              </g>
            ))}
        {showRoute && drawn.route && (
          <path
            d={drawn.route}
            fill="none"
            stroke={PALETTE.vermilion}
            strokeWidth={1.6}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {showRoute && drawn.cph && <circle cx={drawn.cph[0]} cy={drawn.cph[1]} r={3.5} fill={PALETTE.vermilion} />}
        {showRoute && drawn.hk && (
          <g>
            <circle cx={drawn.hk[0]} cy={drawn.hk[1]} r={7} fill={PALETTE.ink} />
            <circle cx={drawn.hk[0]} cy={drawn.hk[1]} r={3} fill={PALETTE.paper} />
            {width > 480 && (
              <text
                x={drawn.hk[0] > width - 96 ? drawn.hk[0] - 10 : drawn.hk[0] + 10}
                y={drawn.hk[1] + 4}
                fill={PALETTE.ink}
                fontSize={12}
                fontFamily="Outfit, sans-serif"
                textAnchor={drawn.hk[0] > width - 96 ? "end" : "start"}
              >
                Hong Kong
              </text>
            )}
          </g>
        )}
      </svg>
      {onContinent ? (
        <div className="flex flex-wrap gap-2 border-t border-line px-3 py-3">
          {(
            [
              ["Americas", tx(lang, "Americas", "美洲")],
              ["Europe", tx(lang, "Europe", "歐洲")],
              ["Asia", tx(lang, "Asia", "亞洲")],
              ["Africa", tx(lang, "Africa", "非洲")],
              ["Oceania", tx(lang, "Oceania", "大洋洲")],
            ] as const
          ).map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={continent === id}
              onClick={() => onContinent(continent === id ? "" : id)}
              className={`inline-flex h-9 items-center gap-2 border px-2 font-sans text-xs ${continent === id ? "border-vermilion bg-card" : "border-line bg-paper"}`}
            >
              <span className="inline-block h-2.5 w-2.5" style={{ background: CONTINENT_ON[id] }} />
              {name}
            </button>
          ))}
          <button type="button" aria-pressed={continent === ""} onClick={() => onContinent("")} className={`h-9 border px-2 font-sans text-xs ${continent === "" ? "border-vermilion bg-card" : "border-line bg-paper"}`}>
            {tx(lang, "All regions", "全部")}
          </button>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-line px-3 py-2 font-sans text-xs text-muted">
        <span>{hoverLabel}</span>
        {lens === "places" ? (
          <span className="ml-auto">{tx(lang, "Simplified coastlines. Letters mark catalogue regions.", "簡化海岸線。字母標出目錄裡的發行地。")}</span>
        ) : lens === "letters" ? (
          <span className="ml-auto flex items-center gap-2">
            <span
              className="inline-block h-2 w-10"
              style={{ background: `linear-gradient(90deg, ${PALETTE.sand}, ${PALETTE.vermilion})` }}
            />
            <span className="tabular-nums">
              {values.length ? `${formatMetric(min, metric)} – ${formatMetric(max, metric)}` : "—"}
            </span>
          </span>
        ) : (
          <span className="ml-auto flex flex-wrap items-center gap-3">
            {lens === "income" ? (
              <>
                <Swatch color={PALETTE.ink} text={tx(lang, "High income", "高收入")} />
                <Swatch color={PALETTE.vermilion} text={tx(lang, "Middle income", "中收入")} />
                <Swatch color={PALETTE.muted} text={tx(lang, "Low income", "低收入")} />
              </>
            ) : (
              <>
                <Swatch color={PALETTE.ink} text={tx(lang, "Developed", "發達")} />
                <Swatch color={PALETTE.vermilion} text={tx(lang, "Developing", "發展中")} />
              </>
            )}
          </span>
        )}
      </div>
    </div>
  )
}

function Swatch({ color, text }: { color: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-2 w-4" style={{ background: color }} />
      {text}
    </span>
  )
}

export function MapPoster() {
  const { lang } = useLang()
  const label = tx(lang, "Letters per person, 2024, on the world", "2024 年每人信件，畫在世界上")

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
      <p className="font-sans text-xs tracking-[0.22em] text-vermilion uppercase">
        {tx(lang, "The world", "世界")}
      </p>
      <h2 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-balance md:text-6xl">
        {tx(lang, "Every shore. Colour only where the table speaks.", "海岸都在。上色的，只有表開口的地方。")}
      </h2>
      <p className="mt-4 max-w-2xl font-display text-lg leading-snug text-pretty">
        {tx(
          lang,
          "A route still runs from Copenhagen to Hong Kong. The colour is income, development, or the European letter series.",
          "一條路線仍從哥本哈根畫到香港。顏色是收入、發達與發展中，或歐洲的信件序列。",
        )}
      </p>
      <div className="mt-8">
        <WorldMap
          variant="preview"
          year={YEAR_MAX}
          metric="lettersPerPerson"
          region="all"
          selected="DK"
          onSelect={() => {}}
          label={label}
          showRoute
        />
      </div>
    </section>
  )
}

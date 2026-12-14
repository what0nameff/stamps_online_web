import { useEffect, useMemo, useRef, useState } from "react"
import { geoMercator, geoPath } from "d3-geo"
import { feature } from "topojson-client"
import world from "world-atlas/countries-110m.json"
import { COUNTRIES } from "@/data/countries"
import { mix, PALETTE } from "@/lib/palette"
import { formatMetric, rowAt, valueOf, type MetricKey } from "@/lib/model"
import type { Region } from "@/data/countries"

type Feat = {
  id?: string | number
  geometry: unknown
}

const topo = world as unknown as {
  objects: { countries: object }
}
const countriesFc = feature(topo as never, topo.objects.countries as never) as {
  features: Feat[]
}
const byMapId = new Map(countriesFc.features.map((f) => [String(f.id), f]))

export function EuropeMap({
  year,
  metric,
  region,
  selected,
  onSelect,
  label,
}: {
  year: number
  metric: MetricKey
  region: Region | "all"
  selected: string
  onSelect: (iso: string) => void
  label: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const apply = () => setWidth(Math.max(280, el.clientWidth))
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const height = Math.round(Math.min(520, Math.max(300, width * 0.78)))

  const values = COUNTRIES.map((c) => valueOf(rowAt(c.iso, year), metric)).filter(
    (v): v is number => v != null,
  )
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 1

  const path = useMemo(() => {
    const projection = geoMercator()
      .center([10, 57])
      .scale(width * 0.92)
      .translate([width / 2, height * 0.56])
    return geoPath(projection)
  }, [width, height])

  return (
    <div ref={ref} className="border border-line bg-card">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={label}
        className="block max-w-full overflow-hidden"
      >
        {COUNTRIES.map((c) => {
          const feat = byMapId.get(c.mapId)
          if (!feat) return null
          const d = path(feat as never)
          if (!d) return null
          const value = valueOf(rowAt(c.iso, year), metric)
          const faded = region !== "all" && c.region !== region
          const t = value == null || max === min ? 0.35 : (value - min) / (max - min)
          const fill = value == null ? PALETTE.line : mix(PALETTE.sand, PALETTE.vermilion, t)
          const active = c.iso === selected
          return (
            <path
              key={c.iso}
              d={d}
              fill={fill}
              opacity={faded ? 0.28 : 1}
              stroke={active ? PALETTE.ink : PALETTE.paper}
              strokeWidth={active ? 2.4 : 0.8}
              vectorEffect="non-scaling-stroke"
              tabIndex={0}
              role="button"
              aria-label={c.en}
              aria-pressed={active}
              onClick={() => onSelect(c.iso)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  onSelect(c.iso)
                }
              }}
            />
          )
        })}
      </svg>
      <div className="flex items-center gap-3 border-t border-line px-3 py-2 font-sans text-xs text-muted">
        <span>{label}</span>
        <span className="ml-auto flex items-center gap-2">
          <span className="inline-block h-2 w-10" style={{ background: `linear-gradient(90deg, ${PALETTE.sand}, ${PALETTE.vermilion})` }} />
          <span className="tabular-nums">
            {values.length ? `${formatMetric(min, metric)} – ${formatMetric(max, metric)}` : "—"}
          </span>
        </span>
      </div>
    </div>
  )
}

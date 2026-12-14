import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { tx, useLang } from "@/lib/lang"

type Stamp = {
  name: string
  country: string
  year: number
  url: string
  theme: string
  value: number | null
  currency: string
}

const N = 72

const LOCAL_FALLBACKS = [
  "/book/final/hong-kong-definitive-stamp-1987-figc-a324787b6a.webp",
  "/book/final/hong-kong-definitive-stamp-2006-figc-2c8984f908.webp",
  "/book/final/hong-kong-definitive-stamp-1862-figc-80ba7e4eed.webp",
  "/book/final/hong-kong-definitive-stamp-1903-figc-c8d4318457.webp",
  "/book/final/hong-kong-definitive-stamp-1912-figc-61a12add94.webp",
  "/book/final/hong-kong-definitive-stamp-1938-figc-b4802a965c.webp",
  "/book/final/hong-kong-definitive-stamp-1954-figc-40221b3b47.webp",
  "/book/final/hong-kong-definitive-stamp-1962-figc-e5c80ac534.webp",
  "/book/final/hong-kong-definitive-stamp-1973-figc-0cca46d4b8.webp",
  "/book/final/hong-kong-definitive-stamp-1982-figc-36bfc127f0.webp",
  "/book/final/hong-kong-definitive-stamp-1992-figc-3af3eb5e9d.webp",
  "/book/final/hong-kong-definitive-stamp-1997-figc-210e30f71d.webp",
  "/book/final/hong-kong-definitive-stamp-1999-figc-4ebc722c9f.webp",
  "/book/final/hong-kong-definitive-stamp-2002-figc-b52a2c4668.webp",
  "/book/final/hong-kong-definitive-stamp-2014-figc-f40750de2a.webp",
  "/book/final/img-091a6f8ed8.png",
  "/book/final/img-13c4842357.webp",
  "/book/final/img-15c7260584.png",
]

export function SpatialField({ onOpen }: { onOpen: () => void }) {
  const { lang } = useLang()
  const stageRef = useRef<HTMLDivElement>(null)
  const [count, setCount] = useState(0)
  const [coords, setCoords] = useState("0° N · 0° E")
  const [depth, setDepth] = useState("DEPTH 0%")
  const [paused, setPaused] = useState(false)
  const [picked, setPicked] = useState<Stamp | null>(null)
  const [pickedIndex, setPickedIndex] = useState(0)
  const pausedRef = useRef(false)
  const pickedTileRef = useRef<HTMLButtonElement | null>(null)
  const badgeRef = useRef<HTMLElement | null>(null)
  const detailOpenRef = useRef(false)
  const freezeRef = useRef<() => void>(() => {})
  const resumeRef = useRef<() => void>(() => {})

  useEffect(() => {
    document.body.classList.add("field-lock")
    return () => document.body.classList.remove("field-lock")
  }, [])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const root = stage
    const layer = root.querySelector<HTMLElement>(".field-tiles")
    if (!layer) return
    let gone = false
    let frame = 0
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) setPaused(true)

    let detach = () => {}
    const ac = new AbortController()
    void fetch("/book/field.json", { signal: ac.signal })
      .then((response) => response.json())
      .then((rows: Stamp[]) => {
        if (gone || !Array.isArray(rows) || rows.length === 0) return
        // Display-side only: hide specimens with no image URL (no DB change)
        const data = rows.filter((row) => typeof row?.url === "string" && row.url.trim().length > 0)
        if (data.length === 0) return
        setCount(data.length)
        let yaw = 0
        let pitch = 0
        let ty = 0
        let tp = 0
        let zoom = 0
        let tz = 0
        let drag: { x: number; y: number; total: number } | null = null
        let skip = false
        let last = 0
        let offset = 0
        let hold = 0
        let focus: (typeof nodes)[number] | null = null
        const nodes = Array.from({ length: Math.min(N, data.length) }, (_, i) => {
          const button = document.createElement("button")
          const image = document.createElement("img")
          button.type = "button"
          button.className = "field-tile"
          image.alt = ""
          image.decoding = "async"
          image.draggable = false
          button.append(image)
          layer.append(button)
          const y = 1 - (2 * (i + 0.5)) / N
          const a = i * Math.PI * (3 - Math.sqrt(5))
          const r = Math.sqrt(1 - y * y)
          const node = {
            button,
            image,
            x: Math.cos(a) * r,
            y,
            z: Math.sin(a) * r,
            sz: 0.8 + (i % 7) * 0.055,
            index: i,
            loaded: false,
            ready: false,
            failed: false,
            px: 0,
            py: 0,
            depth: 1,
          }
          button.addEventListener("click", () => {
            if (skip) return
            const stamp = data[node.index]
            if (!stamp) return
            // prototype inspect(): freeze the field while the specimen card is open
            if (pickedTileRef.current && pickedTileRef.current !== button) pickedTileRef.current.classList.remove("is-selected")
            pickedTileRef.current = button
            button.classList.add("is-selected")
            detailOpenRef.current = true
            freezeRef.current()
            setPickedIndex(node.index)
            setPicked(stamp)
          })
          return node
        })

        function assign(index: number, at: number) {
          const node = nodes[index]
          if (!node) return
          node.index = (at + data.length) % data.length
          node.loaded = false
          node.ready = false
          node.failed = false
          node.image.onload = null
          node.image.onerror = null
          node.image.removeAttribute("src")
          node.button.hidden = true
        }
        nodes.forEach((_, i) => assign(i, i))

        let active = 0
        const pending: typeof nodes = []
        function pump() {
          while (active < 6 && pending.length > 0) {
            const node = pending.shift()
            const stamp = node ? data[node.index] : undefined
            if (!node || !stamp) continue
            active += 1
            node.image.onload = () => {
              node.ready = true
              active -= 1
              pump()
              start()
            }
            node.image.onerror = () => {
              // No usable image: do not substitute another stamp, and do not show the tile.
              node.failed = true
              node.ready = false
              node.button.hidden = true
              active -= 1
              pump()
              start()
            }
            node.image.alt = stamp.name
            node.image.src = stamp.url
          }
        }
        function request(node: (typeof nodes)[number]) {
          if (node.loaded || node.failed) return
          node.loaded = true
          const stamp = data[node.index]
          if (!stamp) return
          pending.push(node)
          pump()
        }

        let hudAt = 0
        function draw(time: number) {
          frame = 0
          if (gone || document.hidden || detailOpenRef.current) return
          const w = root.clientWidth
          const h = root.clientHeight
          const dt = Math.min(40, time - last || 16)
          last = time
          // Match prototype: auto-rotate only when not paused, not dragging, no focus, card closed, past hold
          const moving = !pausedRef.current && !reduced && !drag && focus == null && !detailOpenRef.current && time > hold
          if (moving) ty += dt * 0.000025
          const ease = 1 - Math.pow(0.84, dt / 16)
          yaw += (ty - yaw) * ease
          pitch += (tp - pitch) * ease
          zoom += (tz - zoom) * ease
          const f = Math.min(w, h) * 1.25
          const R = 1.65
          const cam = 4.4 - zoom * 2.42
          const cy = Math.cos(yaw)
          const sy = Math.sin(yaw)
          const cx = Math.cos(pitch)
          const sx = Math.sin(pitch)
          let nearest: (typeof nodes)[number] | null = null
          let best = Infinity
          for (const node of nodes) {
            let x = node.x * cy + node.z * sy
            let z = -node.x * sy + node.z * cy
            const y = node.y * cx - z * sx
            z = node.y * sx + z * cx
            const depth = cam - z * R
            const scale = f / depth
            const px = w / 2 + x * R * scale
            const py = h / 2 - y * R * scale
            const size = Math.min(Math.min(w, h) * 0.78, scale * 0.34 * node.sz)
            const visible = depth > 0.25 && px > -size && px < w + size && py > -size && py < h + size && !node.failed
            if (visible) request(node)
            node.button.hidden = !visible || !node.ready
            if (!visible || !node.ready) continue
            node.px = px
            node.py = py
            node.depth = depth
            node.button.style.transform = `translate3d(${(px - size / 2).toFixed(1)}px, ${(py - size * 0.57).toFixed(1)}px, 0) scale(${(size / 100).toFixed(3)})`
            node.button.style.zIndex = String(Math.round(10000 - depth * 1000))
            const score = Math.hypot(px - w / 2, py - h / 2) + depth * 12
            if (score < best) {
              best = score
              nearest = node
            }
          }
          if (time - hudAt > 120) {
            hudAt = time
            const lat = Math.round((pitch * 180) / Math.PI)
            let lon = Math.round((((yaw * 180) / Math.PI + 180) % 360) - 180)
            if (Number.isNaN(lon)) lon = 0
            setCoords(`${Math.abs(lat)}° ${lat < 0 ? "S" : "N"} · ${Math.abs(lon)}° ${lon < 0 ? "W" : "E"}`)
            setDepth(`DEPTH ${Math.round(zoom * 100)}%`)
          }
          // Prototype keeps the loop alive while idle+unpaused so motion resumes after hold
          if (
            moving ||
            drag ||
            pending.length > 0 ||
            active > 0 ||
            Math.abs(ty - yaw) + Math.abs(tp - pitch) + Math.abs(tz - zoom) > 0.001 ||
            (!pausedRef.current && focus == null && !detailOpenRef.current)
          ) {
            frame = requestAnimationFrame(draw)
          }
        }

        function start() {
          if (!frame && !gone && !detailOpenRef.current) frame = requestAnimationFrame(draw)
        }
        freezeRef.current = () => {
          cancelAnimationFrame(frame)
          frame = 0
          drag = null
        }
        resumeRef.current = () => {
          hold = performance.now() + 1000
          start()
        }

        function closeDetail() {
          if (!detailOpenRef.current && !pickedTileRef.current) return
          detailOpenRef.current = false
          pickedTileRef.current?.classList.remove("is-selected")
          pickedTileRef.current = null
          setPicked(null)
          hold = performance.now() + 1000
          start()
        }
        function onDown(event: PointerEvent) {
          if (event.button !== 0) return
          if (detailOpenRef.current) closeDetail()
          drag = { x: event.clientX, y: event.clientY, total: 0 }
          skip = false
          hold = performance.now() + 1800
          start()
        }
        function onMove(event: PointerEvent) {
          if (!drag) return
          const dx = event.clientX - drag.x
          const dy = event.clientY - drag.y
          drag.total += Math.abs(dx) + Math.abs(dy)
          if (drag.total > 4) {
            skip = true
            focus = null
            ty += dx * 0.005
            tp = Math.max(-1.2, Math.min(1.2, tp + dy * 0.005))
          }
          drag.x = event.clientX
          drag.y = event.clientY
          start()
        }
        function onUp() {
          drag = null
          window.setTimeout(() => {
            skip = false
          }, 120)
          start()
        }
        function onWheel(event: WheelEvent) {
          event.preventDefault()
          if (detailOpenRef.current) closeDetail()
          const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1
          const delta = event.deltaY * unit
          // Horizontal trackpad swipe (or shift + wheel) rotates, as in the prototype
          const dx = (event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX) * unit
          if (event.shiftKey || Math.abs(dx) > Math.abs(delta) * 0.7) {
            focus = null
            ty += Math.max(-120, Math.min(120, dx)) * 0.004
            hold = performance.now() + 1800
            start()
            return
          }
          hold = performance.now() + 1800
          if (delta < 0) {
            // Prototype: scrolling up also turns the field toward the stamp under (or nearest) the pointer
            const tile = event.target instanceof Element ? event.target.closest(".field-tile") : null
            let target = tile ? nodes.find((n) => n.button === tile) : undefined
            if (!target && !focus) {
              const rect = root.getBoundingClientRect()
              let best = Infinity
              for (const n of nodes) {
                if (n.button.hidden) continue
                const q = Math.hypot(n.px - (event.clientX - rect.left), n.py - (event.clientY - rect.top)) + n.depth * 8
                if (q < best) {
                  best = q
                  target = n
                }
              }
            }
            if (target && target !== focus) {
              focus = target
              const a = Math.atan2(-target.x, target.z)
              ty = yaw + Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw))
              tp = Math.asin(target.y)
            }
            if (tz >= 0.995 && zoom > 0.97) {
              offset = (offset + nodes.length) % data.length
              nodes.forEach((_, i) => assign(i, offset + i))
              focus = null
              tz = 0.12
            } else tz = Math.min(1, tz - delta * 0.0015)
          } else {
            tz = Math.max(0, tz - delta * 0.0015)
            if (tz < 0.35) focus = null
          }
          start()
        }
        function onKey(event: KeyboardEvent) {
          if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
          if (detailOpenRef.current) {
            if (event.key === "Escape" || event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault()
              closeDetail()
            }
            return
          }
          if (event.key === "ArrowLeft") ty -= 0.15
          else if (event.key === "ArrowRight") ty += 0.15
          else if (event.key === "ArrowUp") tp = Math.max(-1.2, tp - 0.12)
          else if (event.key === "ArrowDown") tp = Math.min(1.2, tp + 0.12)
          else return
          event.preventDefault()
          focus = null
          start()
        }
        function onStageClick(event: MouseEvent) {
          const target = event.target as HTMLElement | null
          if (!target?.closest(".field-tile") && !skip) closeDetail()
        }
        root.addEventListener("pointerdown", onDown)
        root.addEventListener("click", onStageClick)
        window.addEventListener("pointermove", onMove)
        window.addEventListener("pointerup", onUp)
        root.addEventListener("wheel", onWheel, { passive: false })
        window.addEventListener("keydown", onKey)
        const next = root.parentElement?.querySelector<HTMLButtonElement>("[data-field-next]")
        const reset = root.parentElement?.querySelector<HTMLButtonElement>("[data-field-reset]")
        next?.addEventListener("click", () => {
          closeDetail()
          offset = (offset + nodes.length) % data.length
          nodes.forEach((_, i) => assign(i, offset + i))
          focus = null
          tz = 0.12
          start()
        })
        reset?.addEventListener("click", () => {
          closeDetail()
          focus = null
          ty = 0
          tp = 0
          tz = 0
          start()
        })
        start()
        detach = () => {
          root.removeEventListener("pointerdown", onDown)
          root.removeEventListener("click", onStageClick)
          window.removeEventListener("pointermove", onMove)
          window.removeEventListener("pointerup", onUp)
          root.removeEventListener("wheel", onWheel)
          window.removeEventListener("keydown", onKey)
        }
      })
      .catch(() => undefined)

    return () => {
      gone = true
      freezeRef.current = () => {}
      resumeRef.current = () => {}
      detach()
      ac.abort()
      cancelAnimationFrame(frame)
      layer.replaceChildren()
    }
  }, [])

  // Resume field motion when the description card closes (prototype closeSpecimen()).
  useEffect(() => {
    if (picked) return
    if (!detailOpenRef.current) return
    detailOpenRef.current = false
    pickedTileRef.current?.classList.remove("is-selected")
    pickedTileRef.current = null
    resumeRef.current()
  }, [picked])

  // Place the description card beside the selected stamp (prototype positionSpecimenCard()).
  useLayoutEffect(() => {
    if (!picked) return
    const card = badgeRef.current
    const tile = pickedTileRef.current
    const home = card?.closest<HTMLElement>(".field-home")
    if (!card || !tile || !home) return
    const place = () => {
      if (!tile.isConnected) return
      const r = tile.getBoundingClientRect()
      const homeRect = home.getBoundingClientRect()
      const w = home.clientWidth
      const h = home.clientHeight
      const m = 12
      const gap = 12
      const cw = card.offsetWidth
      const ch = card.offsetHeight
      let x = r.right - homeRect.left + gap
      let y = r.top - homeRect.top + (r.height - ch) / 2
      if (x + cw > w - m) x = r.left - homeRect.left - cw - gap
      if (x < m) {
        x = r.left - homeRect.left + (r.width - cw) / 2
        y = r.bottom - homeRect.top + gap
        if (y + ch > h - m) y = r.top - homeRect.top - ch - gap
      }
      card.style.setProperty("left", Math.max(m, Math.min(w - cw - m, x)) + "px", "important")
      card.style.setProperty("top", Math.max(m, Math.min(h - ch - m, y)) + "px", "important")
    }
    place()
    const img = card.querySelector("img")
    img?.addEventListener("load", place)
    img?.addEventListener("error", place)
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null
    ro?.observe(card)
    window.addEventListener("resize", place)
    void document.fonts?.ready.then(place).catch(() => undefined)
    return () => {
      img?.removeEventListener("load", place)
      img?.removeEventListener("error", place)
      ro?.disconnect()
      window.removeEventListener("resize", place)
    }
  }, [picked])

  return (
    <section className="field-home" aria-label={tx(lang, "Spatial stamp gallery", "郵票星野")}>
      <div ref={stageRef} className="field-stage">
        <div className="field-tiles" />
      </div>
      <div className="field-cross" aria-hidden="true">
        +
      </div>
      <div className="field-hud">
        <div className="field-row">
          <div>
            <div className="field-brand">Stampedia.</div>
            <div className="field-small">SPATIAL ARCHIVE / 01</div>
          </div>
          <div className="field-read">
            <span>FACING / VIRTUAL COORDINATES</span>
            <strong>{coords}</strong>
            <span>{depth}</span>
          </div>
        </div>
        <div className="field-row field-bottom">
          <div className="field-hint">
            <div className="field-small">
              {count || "…"} {tx(lang, "ARCHIVE SPECIMENS", "件藏品")}
            </div>
            <div className="field-long">
              <div>{tx(lang, "Move to look · swipe sideways or drag to rotate · scroll up to approach", "拖動或左右滑可以轉 · 向上滾靠近")}</div>
              <div className="field-small">{tx(lang, "Scroll down to retreat · keep scrolling at full depth for another field.", "向下滾後退 · 拉到最深再滾會換一組。")}</div>
            </div>
          </div>
          <div className="field-controls">
            <button type="button" data-field-next>
              {tx(lang, "Next field", "下一組")}
            </button>
            <button type="button" data-field-reset>
              {tx(lang, "Reset view", "回到原位")}
            </button>
            <button type="button" onClick={() => setPaused((value) => !value)}>
              {paused ? tx(lang, "Resume motion", "繼續轉動") : tx(lang, "Pause motion", "暫停轉動")}
            </button>
            <button type="button" className="field-open" onClick={onOpen}>
              {tx(lang, "Open album ↗", "打開書 ↗")}
            </button>
          </div>
        </div>
      </div>
      {picked ? (
        <aside ref={badgeRef} className="field-badge" role="dialog" aria-label={tx(lang, "Stamp details", "郵票詳情")}>
          <button type="button" className="field-badge-close" aria-label={tx(lang, "Close", "關閉")} onClick={() => setPicked(null)}>
            ×
          </button>
          <div className="field-badge-topline">
            <div className="field-badge-label">{`SPECIMEN / ${String(pickedIndex + 1).padStart(3, "0")}`}</div>
            <div className="field-badge-coords">{coords}</div>
          </div>
          <div className="field-badge-main">
            <div className="field-badge-art">
              <img src={picked.url} alt="" />
            </div>
            <div className="field-badge-info">
              <h2>{picked.name}</h2>
              <p>
                {picked.country} · {picked.year}
              </p>
              <p>{picked.theme}</p>
              <p>
                {picked.value != null ? `Face value · ${picked.value}${picked.currency ? " " + picked.currency : ""}` : tx(lang, "Face value not recorded", "面值未記錄")}
              </p>
            </div>
          </div>
        </aside>
      ) : null}
    </section>
  )
}

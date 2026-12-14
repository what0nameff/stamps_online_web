import { useEffect, useRef, useState, type ReactNode } from "react"
import { tx, useLang } from "@/lib/lang"

export type SpreadId = "daily" | "museum" | "archive" | "country" | "primer" | "studio" | "kept"

type Collection = "us" | "you"

/** Rail tabs only — Country File has no own tab (Analytics stays lit), matching the prototype. */
const TABS: { id: SpreadId; en: string; zh: string; collection: Collection; tape: string; pw: number; angle: string }[] = [
  { id: "daily", en: "Daily Picks", zh: "Daily Picks", collection: "us", tape: "/book/tab-2.png", pw: 124, angle: "1deg" },
  { id: "museum", en: "Museum", zh: "Museum", collection: "us", tape: "/book/tab-3.png", pw: 122, angle: "-2deg" },
  { id: "archive", en: "Analytics", zh: "Analytics", collection: "us", tape: "/book/tab-4.png", pw: 129, angle: "1deg" },
  { id: "primer", en: "Stamp Guide", zh: "Stamp Guide", collection: "us", tape: "/book/tab-6.png", pw: 134, angle: "-1deg" },
  { id: "kept", en: "My Stamp", zh: "My Stamp", collection: "you", tape: "/book/tab-6.png", pw: 128, angle: "1deg" },
  { id: "studio", en: "Stamp DIY", zh: "Stamp DIY", collection: "you", tape: "/book/tab-7.png", pw: 134, angle: "-1deg" },
]

/** Full page-turn order per collection (includes Country File as page 4 of By Us). */
const ORDER: Record<Collection, SpreadId[]> = {
  us: ["daily", "museum", "archive", "country", "primer"],
  you: ["kept", "studio"],
}

/** Linear turn order across both collections — matches new prototype [1,2,3,8,6,4,7]. */
const FULL_ORDER: SpreadId[] = ["daily", "museum", "archive", "country", "primer", "kept", "studio"]

const CLONE_STYLE_PROPS = [
  "display",
  "position",
  "width",
  "height",
  "min-width",
  "min-height",
  "max-width",
  "max-height",
  "padding",
  "margin",
  "box-sizing",
  "flex",
  "flex-direction",
  "flex-wrap",
  "align-items",
  "align-self",
  "justify-content",
  "gap",
  "grid-template-columns",
  "grid-template-rows",
  "grid-column",
  "grid-row",
  "overflow",
  "overflow-x",
  "overflow-y",
  "background",
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "text-align",
  "border",
  "border-radius",
  "box-shadow",
  "object-fit",
  "white-space",
  "text-decoration",
  "fill",
  "stroke",
  "stroke-width",
] as const

function reducedTurnMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function clonePrintedPage(page: HTMLElement): HTMLElement {
  const copy = page.cloneNode(true) as HTMLElement
  const src = [page, ...Array.from(page.querySelectorAll("*"))] as HTMLElement[]
  const dst = [copy, ...Array.from(copy.querySelectorAll("*"))] as HTMLElement[]
  src.forEach((el, i) => {
    const c = dst[i]
    if (!c) return
    const cs = getComputedStyle(el)
    for (const k of CLONE_STYLE_PROPS) {
      const v = cs.getPropertyValue(k)
      if (v) c.style.setProperty(k, v, "important")
    }
    c.removeAttribute("id")
    c.removeAttribute("onclick")
    if (el instanceof HTMLCanvasElement && c instanceof HTMLCanvasElement) {
      try {
        c.width = el.width
        c.height = el.height
        const ctx = c.getContext("2d")
        if (ctx) ctx.drawImage(el, 0, 0)
      } catch {
        /* ignore */
      }
    }
  })
  copy.classList.add("printed-page")
  copy.classList.remove("turn-source-hidden")
  copy.style.setProperty("visibility", "visible", "important")
  copy.style.setProperty("opacity", "1", "important")
  copy.style.setProperty("background", "#f6f2e7", "important")
  copy.style.setProperty("background-color", "#f6f2e7", "important")
  copy.style.setProperty("width", "100%", "important")
  copy.style.setProperty("height", "100%", "important")
  copy.style.setProperty("max-height", "100%", "important")
  copy.style.setProperty("margin", "0", "important")
  src.forEach((el, i) => {
    if (dst[i]) {
      dst[i].scrollTop = el.scrollTop
      dst[i].scrollLeft = el.scrollLeft
    }
  })
  return copy
}

/** Pick the two printed leaves inside a mounted spread (left, right). */
function turnLeaves(root: HTMLElement): HTMLElement[] {
  const fold = [...root.querySelectorAll<HTMLElement>(".fold-spread:not(.fold-insert) > .fold-leaf")]
  if (fold.length >= 2) return fold.slice(0, 2)
  const folio = [...root.querySelectorAll<HTMLElement>(".folio-spread > .folio-page")]
  if (folio.length >= 2) return folio.slice(0, 2)
  const arch = [...root.querySelectorAll<HTMLElement>(".archive-grid > article")]
  if (arch.length >= 2) return arch.slice(0, 2)
  const postal = [...root.querySelectorAll<HTMLElement>(".postal-file .folio-spread > .folio-page, .postal-file > .folio-page")]
  if (postal.length >= 2) return postal.slice(0, 2)
  const hk = [...root.querySelectorAll<HTMLElement>(".postal-file-grid > .hk-leaf, .postal-file .hk-leaf")]
  if (hk.length >= 2) return hk.slice(0, 2)
  // Single block: use the root twice; clone wrappers clip left/right halves.
  return [root, root]
}

function clipHalf(page: HTMLElement, half: "left" | "right", fullWidth: number): HTMLElement {
  const face = document.createElement("div")
  face.className = "printed-page printed-half"
  face.style.cssText = "width:100%;height:100%;margin:0;overflow:hidden;position:relative;box-sizing:border-box;"
  const copy = clonePrintedPage(page)
  // When both leaves are the same root, show the matching half of the full spread.
  if (fullWidth > 0) {
    copy.style.setProperty("width", `${fullWidth}px`, "important")
    copy.style.setProperty("max-width", "none", "important")
    copy.style.setProperty("position", "absolute", "important")
    copy.style.setProperty("top", "0", "important")
    copy.style.setProperty("left", half === "left" ? "0" : `${-fullWidth / 2}px`, "important")
    copy.style.setProperty("height", "100%", "important")
  }
  face.append(copy)
  return face
}

function isLoadingText(el: HTMLElement) {
  // textContent — innerText is empty while visibility:hidden (turn-source-hidden)
  return /Opening the (cabinet|archive|postal file)/i.test(el.textContent || "")
}

async function waitForPrinted(el: HTMLElement, ms = 10000) {
  const start = performance.now()
  while (performance.now() - start < ms) {
    const h = el.getBoundingClientRect().height
    // Prefer textContent: during turns the live page is visibility:hidden
    if (h > 40 && !isLoadingText(el) && (el.textContent || "").trim().length > 40) {
      // Country / postal file: wait until the two hk-leaf columns exist (not just the flag strip).
      if (el.querySelector(".postal-file") && el.querySelectorAll(".hk-leaf").length < 2) {
        await new Promise((r) => setTimeout(r, 80))
        continue
      }
      return true
    }
    await new Promise((r) => setTimeout(r, 80))
  }
  return !isLoadingText(el) && (el.textContent || "").trim().length > 40
}

type PhysicalTurnState = {
  direction: "next" | "prev"
  layer: HTMLElement
  underLayer: HTMLElement
  hold: HTMLElement
  mask: HTMLElement | null
  page: HTMLElement
  frontFace: HTMLElement
  reverseFace: HTMLElement
  progress: number
  raf: number
}

export function BookStage({
  open,
  spread,
  onOpen,
  onClose,
  onSpread,
  cover,
  children,
}: {
  open: boolean
  spread: SpreadId
  onOpen: () => void
  onClose: () => void
  onSpread: (id: SpreadId) => void
  cover: ReactNode
  children: ReactNode
}) {
  const { lang } = useLang()
  void cover
  const [collection, setCollection] = useState<Collection>("us")
  const lastByCollection = useRef<Record<Collection, SpreadId>>({ us: "daily", you: "kept" })
  const prevSpread = useRef(spread)
  const wasOpen = useRef(open)
  const paperRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const flipping = useRef(false)
  const pendingDirection = useRef<"next" | "prev" | null>(null)
  const outgoingHold = useRef<HTMLElement | null>(null)
  const cachedOutgoing = useRef<HTMLElement | null>(null)
  const physical = useRef<PhysicalTurnState | null>(null)
  const visible = TABS.filter((tab) => tab.collection === collection)
  const order = ORDER[collection]
  const index = order.indexOf(spread)
  const railSpread: SpreadId = spread === "country" ? "archive" : spread

  function cleanupPhysical() {
    const t = physical.current
    if (t) {
      cancelAnimationFrame(t.raf)
      t.layer.remove()
      t.underLayer.remove()
      t.hold.remove()
      t.page.classList.remove("turn-source-hidden")
      t.page.style.removeProperty("visibility")
      t.page.style.removeProperty("opacity")
      physical.current = null
    }
    outgoingHold.current?.remove()
    outgoingHold.current = null
    paperRef.current?.classList.remove("is-turning")
    flipping.current = false
    pendingDirection.current = null
  }

  function paintPhysical(p: number) {
    const t = physical.current
    if (!t) return
    p = Math.max(0, Math.min(1, p))
    t.progress = p
    const arc = Math.sin(Math.PI * p)
    const angle = (t.direction === "next" ? -1 : 1) * 180 * p
    t.layer.style.transform = `rotateY(${angle}deg) translateZ(${2 * arc}px)`
    t.layer.style.setProperty("--fold-shade", String(0.085 * arc))
    t.layer.style.setProperty("--fold-light", "0")
    t.underLayer.style.boxShadow = `inset ${(t.direction === "next" ? 1 : -1) * 18 * arc}px 0 ${28 * arc}px -12px rgba(40,40,40,${0.12 * arc})`
  }

  function finishPhysical(commit: boolean) {
    const t = physical.current
    if (!t) return
    const start = t.progress
    const end = commit ? 1 : 0
    const duration = Math.max(140, 1050 * Math.abs(end - start))
    let first: number | null = null
    const frame = (now: number) => {
      if (!physical.current) return
      if (first === null) first = now
      const q = Math.min(1, (now - first) / duration)
      const ease = q * q * q * (q * (q * 6 - 15) + 10)
      paintPhysical(start + (end - start) * ease)
      if (q < 1) {
        physical.current.raf = requestAnimationFrame(frame)
        return
      }
      // Settled: reveal the real React page and tear down clones.
      t.page.classList.remove("turn-source-hidden")
      t.page.style.removeProperty("visibility")
      t.page.style.removeProperty("opacity")
      t.layer.remove()
      t.underLayer.remove()
      t.hold.remove()
      t.mask?.remove()
      physical.current = null
      outgoingHold.current = null
      paperRef.current?.classList.remove("is-turning")
      flipping.current = false
      pendingDirection.current = null
      window.setTimeout(() => refreshOutgoingCache(), 200)
    }
    t.raf = requestAnimationFrame(frame)
  }

  async function beginPhysicalAfterNav(direction: "next" | "prev") {
    const paper = paperRef.current
    const page = paper?.querySelector<HTMLElement>(".book-page")
    const hold = outgoingHold.current
    if (!paper || !page || !hold) {
      cleanupPhysical()
      return
    }
    if (window.innerWidth < 1024 || reducedTurnMotion()) {
      cleanupPhysical()
      return
    }

    // Clip projected leaf inside the book while turning (bookmarks are siblings, stay outside).
    paper.classList.add("is-turning")
    // Keep the outgoing snapshot covering the paper while the destination mounts/loads.
    // Hide the live React page hard — React re-renders can drop class-only hides.
    page.style.setProperty("visibility", "hidden", "important")
    page.style.setProperty("opacity", "0", "important")
    page.classList.add("turn-source-hidden")

    const ready = await waitForPrinted(page)
    if (!outgoingHold.current || outgoingHold.current !== hold) {
      // Cancelled / superseded while waiting for print — drop the turn clip class.
      paper.classList.remove("is-turning")
      return
    }
    if (!ready) {
      // Still show a physical turn with whatever is printed (avoid infinite wait).
    }

    const fullW = paper.getBoundingClientRect().width
    const oldLeaves = turnLeaves(hold)
    const freshLeaves = turnLeaves(page)
    const next = direction === "next"

    const sameOld = oldLeaves[0] === oldLeaves[1]
    const sameFresh = freshLeaves[0] === freshLeaves[1]

    const front = sameOld
      ? clipHalf(oldLeaves[next ? 1 : 0], next ? "right" : "left", fullW)
      : clonePrintedPage(oldLeaves[next ? 1 : 0])
    const reverse = sameFresh
      ? clipHalf(freshLeaves[next ? 0 : 1], next ? "left" : "right", fullW)
      : clonePrintedPage(freshLeaves[next ? 0 : 1])
    const under = sameFresh
      ? clipHalf(freshLeaves[next ? 1 : 0], next ? "right" : "left", fullW)
      : clonePrintedPage(freshLeaves[next ? 1 : 0])

    ;[reverse, under, front].forEach((c) => {
      c.style.setProperty("visibility", "visible", "important")
      c.style.setProperty("background", "#f6f2e7", "important")
    })

    // Clear any prior leaf
    paper.querySelectorAll("#turningLeafLayer, .turn-under-layer").forEach((n) => n.remove())

    const layer = document.createElement("div")
    layer.id = "turningLeafLayer"
    layer.className = `physical-leaf ${direction}`
    layer.setAttribute("aria-hidden", "true")
    const faceEls: HTMLElement[] = []
    ;[front, reverse].forEach((pg, i) => {
      const face = document.createElement("div")
      face.className = "physical-face" + (i ? " reverse" : "")
      pg.classList.add("printed-page")
      pg.style.setProperty("width", "100%", "important")
      pg.style.setProperty("height", "100%", "important")
      pg.style.setProperty("margin", "0", "important")
      pg.style.setProperty("box-sizing", "border-box", "important")
      pg.style.setProperty("background", "#f6f2e7", "important")
      pg.style.setProperty("opacity", "1", "important")
      pg.style.setProperty("visibility", "visible", "important")
      pg.style.setProperty("overflow", "hidden", "important")
      face.append(pg)
      layer.append(face)
      faceEls.push(face)
    })
    const frontFace = faceEls[0]
    const reverseFace = faceEls[1]

    const underLayer = document.createElement("div")
    underLayer.className = "turn-under-layer"
    underLayer.style.cssText =
      "position:absolute;top:0;bottom:0;width:50%;overflow:hidden;z-index:25;pointer-events:none;background:#f6f2e7;" +
      (next ? "right:0;" : "left:0;")
    underLayer.append(under)

    // Opaque full-bleed mask so the live React page can never show through mid-turn.
    const mask = document.createElement("div")
    mask.className = "turn-mask-layer"
    mask.setAttribute("aria-hidden", "true")
    mask.style.cssText =
      "position:absolute;inset:0;z-index:18;pointer-events:none;background:#f6f2e7;"

    // Hold (stationary outgoing half) under the leaf but above under-layer; opaque paper.
    hold.style.zIndex = "30"
    hold.style.opacity = "1"
    hold.style.background = "#f6f2e7"
    paper.append(mask)
    paper.append(underLayer)
    paper.append(layer)

    // Keep the stationary half of the outgoing spread visible (prototype keeps the from-spread's other leaf).
    hold.style.zIndex = "30"
    hold.style.visibility = "visible"
    hold.style.overflow = "hidden"
    const holdInner = hold.firstElementChild as HTMLElement | null
    if (next) {
      hold.style.left = "0"
      hold.style.right = "auto"
      hold.style.width = "50%"
      if (holdInner) {
        holdInner.style.setProperty("width", `${fullW}px`, "important")
        holdInner.style.setProperty("margin-left", "0", "important")
      }
    } else {
      hold.style.left = "auto"
      hold.style.right = "0"
      hold.style.width = "50%"
      if (holdInner) {
        holdInner.style.setProperty("width", `${fullW}px`, "important")
        holdInner.style.setProperty("margin-left", `${-fullW / 2}px`, "important")
      }
    }

    physical.current = {
      direction,
      layer,
      underLayer,
      hold,
      mask,
      page,
      frontFace,
      reverseFace,
      progress: 0,
      raf: 0,
    }
    paintPhysical(0)
    finishPhysical(true)
  }

  function snapshotOutgoing() {
    const paper = paperRef.current
    const page = paper?.querySelector<HTMLElement>(".book-page")
    if (!paper || !page || window.innerWidth < 1024 || reducedTurnMotion()) return false
    // Remove stale hold
    outgoingHold.current?.remove()
    const hold = document.createElement("div")
    hold.className = "turn-outgoing-hold"
    hold.setAttribute("aria-hidden", "true")
    hold.style.cssText =
      "position:absolute;inset:0;z-index:40;overflow:hidden;pointer-events:none;background:#f6f2e7;"
    const clone = page.cloneNode(true) as HTMLElement
    // Inline critical layout so the hold keeps looking like the live page.
    const src = [page, ...Array.from(page.querySelectorAll("*"))] as HTMLElement[]
    const dst = [clone, ...Array.from(clone.querySelectorAll("*"))] as HTMLElement[]
    src.forEach((el, i) => {
      const c = dst[i]
      if (!c) return
      const cs = getComputedStyle(el)
      for (const k of CLONE_STYLE_PROPS) {
        const v = cs.getPropertyValue(k)
        if (v) c.style.setProperty(k, v, "important")
      }
      c.removeAttribute("id")
      if (el instanceof HTMLCanvasElement && c instanceof HTMLCanvasElement) {
        try {
          c.width = el.width
          c.height = el.height
          c.getContext("2d")?.drawImage(el, 0, 0)
        } catch {
          /* ignore */
        }
      }
    })
    hold.append(clone)
    paper.append(hold)
    outgoingHold.current = hold
    return true
  }


  function refreshOutgoingCache() {
    if (flipping.current) return
    const page = paperRef.current?.querySelector<HTMLElement>(".book-page")
    if (!page || window.innerWidth < 1024) return
    if (isLoadingText(page)) return
    const clone = page.cloneNode(true) as HTMLElement
    const srcEls = [page, ...Array.from(page.querySelectorAll("*"))] as HTMLElement[]
    const dstEls = [clone, ...Array.from(clone.querySelectorAll("*"))] as HTMLElement[]
    srcEls.forEach((el, i) => {
      const c = dstEls[i]
      if (!c) return
      const cs = getComputedStyle(el)
      for (const k of CLONE_STYLE_PROPS) {
        const v = cs.getPropertyValue(k)
        if (v) c.style.setProperty(k, v, "important")
      }
      c.removeAttribute("id")
      if (el instanceof HTMLCanvasElement && c instanceof HTMLCanvasElement) {
        try {
          c.width = el.width
          c.height = el.height
          c.getContext("2d")?.drawImage(el, 0, 0)
        } catch {
          /* ignore */
        }
      }
    })
    cachedOutgoing.current = clone
  }

  function go(id: SpreadId) {
    if (id === spread) return
    if (flipping.current) return
    const from = FULL_ORDER.indexOf(spread)
    const to = FULL_ORDER.indexOf(id)
    let dir: "next" | "prev" | null = null
    if (from >= 0 && to >= 0 && from !== to) dir = to > from ? "next" : "prev"
    if (dir && snapshotOutgoing()) {
      flipping.current = true
      pendingDirection.current = dir
    }
    onSpread(id)
  }

  function step(delta: number) {
    // New prototype: next on last By You wraps to My Stamp; prev on Daily Picks closes.
    if (spread === "studio" && delta > 0) {
      go("kept")
      return
    }
    if (spread === "daily" && delta < 0) {
      onClose()
      return
    }
    const i = FULL_ORDER.indexOf(spread)
    if (i < 0) return
    const next = i + delta
    if (next < 0 || next >= FULL_ORDER.length) return
    go(FULL_ORDER[next])
  }

  function openCollection(mode: Collection) {
    cleanupPhysical()
    setCollection(mode)
    onOpen()
    // Opening from the cover always starts on the first page of that collection.
    onSpread(ORDER[mode][0])
  }

  function switchCollection(mode: Collection) {
    if (mode === collection) return
    go(lastByCollection.current[mode])
  }

  useEffect(() => {
    if (ORDER.us.includes(spread)) {
      setCollection("us")
      lastByCollection.current.us = spread
    } else if (ORDER.you.includes(spread)) {
      setCollection("you")
      lastByCollection.current.you = spread
    }
  }, [spread])

  // After React mounts the destination spread, run the physical turn if we snapped the outgoing page.
  // Flag clicks / postmark-country bypass go(), so fall back to the last settled-page cache.
  useEffect(() => {
    if (!open) {
      wasOpen.current = false
      prevSpread.current = spread
      cleanupPhysical()
      return
    }
    if (!wasOpen.current) {
      wasOpen.current = true
      prevSpread.current = spread
      queueRefreshSoon()
      return
    }
    if (prevSpread.current === spread) return
    const from = FULL_ORDER.indexOf(prevSpread.current)
    const to = FULL_ORDER.indexOf(spread)
    prevSpread.current = spread
    let dir = pendingDirection.current
    if (!dir && from >= 0 && to >= 0 && from !== to) dir = to > from ? "next" : "prev"

    if (dir && !outgoingHold.current && cachedOutgoing.current && paperRef.current && window.innerWidth >= 1024 && !reducedTurnMotion()) {
      const hold = document.createElement("div")
      hold.className = "turn-outgoing-hold"
      hold.setAttribute("aria-hidden", "true")
      hold.style.cssText =
        "position:absolute;inset:0;z-index:40;overflow:hidden;pointer-events:none;background:#f6f2e7;"
      hold.append(cachedOutgoing.current.cloneNode(true))
      paperRef.current.append(hold)
      outgoingHold.current = hold
      flipping.current = true
      pendingDirection.current = dir
    }

    if (dir && outgoingHold.current) {
      void beginPhysicalAfterNav(dir)
    } else {
      cleanupPhysical()
      queueRefreshSoon()
    }
  }, [spread, open])

  function queueRefreshSoon() {
    window.setTimeout(() => refreshOutgoingCache(), 500)
  }

  // Keep a settled-page cache for navigations that bypass go() (flag → Country File).
  useEffect(() => {
    if (!open || flipping.current) return
    const t = window.setTimeout(() => refreshOutgoingCache(), 600)
    return () => window.clearTimeout(t)
  }, [spread, open, children])

  useEffect(() => {
    document.body.classList.add("cover-on")
    return () => {
      document.body.classList.remove("cover-on")
      cleanupPhysical()
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const tabId = spread === "country" ? "archive" : spread
    document.getElementById(`book-tab-${tabId}`)?.scrollIntoView({ inline: "center", block: "nearest" })
  }, [open, spread])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!open) return
      const target = event.target
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return
      if (event.key === "ArrowRight") step(1)
      if (event.key === "ArrowLeft") step(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  // Match cover width to the open book's paper block, as the new prototype does.
  useEffect(() => {
    const paper = paperRef.current
    const stage = stageRef.current
    if (!paper || !stage) return
    const sync = () => {
      if (window.innerWidth < 1024) {
        stage.style.removeProperty("--matched-book-width")
        return
      }
      const w = paper.getBoundingClientRect().width
      if (w > 0) stage.style.setProperty("--matched-book-width", `${w}px`)
    }
    const ro = new ResizeObserver(sync)
    ro.observe(paper)
    window.addEventListener("resize", sync)
    sync()
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", sync)
    }
  }, [open])

  if (!open) {
    return (
      <div className="book-closed" ref={stageRef}>
        <div className="book-cover-copy">
          <span className="cover-edition">THE PHILATELIC ARCHIVE / VOL. IV</span>
          <h1>A cabinet of small worlds.</h1>
          <p>
            Collected by us, continued by you.
            <br />
            Discover, collect, and make this album your own.
          </p>
          <p className="cover-note">Two collections · 1854–2026</p>
        </div>
        <div className="cover-indexed-book">
          <button type="button" className="book-hardcover" onClick={() => openCollection("us")} aria-label="Open Stampedia album">
            <img src="/book/final/cover-cropped.webp" alt="" />
          </button>
          <EdgeTabs mode={collection} onPick={openCollection} placement="cover" />
        </div>
        {/* Hidden measure target so cover width can match the open book even while closed. */}
        <div className="book-case-live book-width-probe" aria-hidden="true" ref={paperRef} />
      </div>
    )
  }

  return (
    <div className="book-open" ref={stageRef}>
      <div className="book-open-row">
        <div className="book-case-live">
          <EdgeTabs mode={collection} onPick={switchCollection} placement="book" />
          <div className="book-spread-live" ref={paperRef}>
            <div className="book-gutter" aria-hidden="true" />
            <div className="book-page" key={spread}>
              {children}
            </div>
            <button type="button" className="book-curl book-curl-left" onClick={() => step(-1)} aria-label={tx(lang, "Previous page", "上一頁")}>
              <span aria-hidden="true">←</span>
            </button>
            <button type="button" className="book-curl book-curl-right" onClick={() => step(1)} aria-label={tx(lang, "Next page", "下一頁")}>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
        <nav className="book-rail" aria-label={tx(lang, "Chapters", "章節")}>
          <button
            id="book-tab-cover"
            type="button"
            className="book-tab book-tab-cover"
            style={{ ["--paper" as string]: "url(/book/tab-1.png)", ["--pw" as string]: "108px", ["--angle" as string]: "-1deg" }}
            onClick={onClose}
          >
            Cover
          </button>
          {visible.map((tab) => (
            <button
              id={`book-tab-${tab.id}`}
              key={tab.id}
              type="button"
              className={`book-tab ${railSpread === tab.id ? "is-on" : ""}`}
              style={{ ["--paper" as string]: `url(${tab.tape})`, ["--pw" as string]: `${tab.pw}px`, ["--angle" as string]: tab.angle }}
              aria-current={railSpread === tab.id ? "page" : undefined}
              onClick={() => go(tab.id)}
            >
              {lang === "zh" ? tab.zh : tab.en}
            </button>
          ))}
        </nav>
      </div>
      <div className="book-turn-row" hidden>
        <button type="button" onClick={() => step(-1)}>
          {tx(lang, "Previous", "上一頁")}
        </button>
        <span>
          {Math.max(1, index + 1)} / {order.length}
        </span>
        <button type="button" onClick={() => step(1)}>
          {tx(lang, "Next", "下一頁")}
        </button>
      </div>
    </div>
  )
}

function EdgeTabs({
  mode,
  onPick,
  placement,
}: {
  mode: Collection
  onPick: (mode: Collection) => void
  placement: "cover" | "book"
}) {
  return (
    <div
      className={`collection-edge-tabs ${placement === "cover" ? "cover-edge-tabs" : "collection-book-switch"}`}
      role="group"
      aria-label="Choose collection"
    >
      <button
        type="button"
        className="collection-mode-btn"
        data-collection-choice="us"
        aria-pressed={mode === "us"}
        aria-label="Collection by Us"
        style={{ ["--edge-paper" as string]: "url(/book/final/edge-us.png)" }}
        onClick={() => onPick("us")}
      >
        <span>Collection by Us</span>
      </button>
      <button
        type="button"
        className="collection-mode-btn"
        data-collection-choice="you"
        aria-pressed={mode === "you"}
        aria-label="Collection by You"
        style={{ ["--edge-paper" as string]: "url(/book/final/edge-you.png)" }}
        onClick={() => onPick("you")}
      >
        <span>Collection by You</span>
      </button>
    </div>
  )
}

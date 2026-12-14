import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { FLAG_MEMOS, HK_FLAG_SRC, flagMemoSrc } from "@/lib/flag-memos"

export function FlagMemoStrip({
  active,
  onPick,
}: {
  active: string
  onPick: (name: string) => void
}) {
  return (
    <div className="flag-strip" role="group" aria-label="Postal files">
      {FLAG_MEMOS.map((flag) => (
        <button
          key={flag.fileName}
          type="button"
          className={active === flag.fileName ? "is-on" : ""}
          title={flag.fileName}
          aria-pressed={active === flag.fileName}
          aria-label={flag.fileName}
          style={{ ["--tilt" as string]: flag.tilt }}
          onClick={() => onPick(flag.fileName)}
        >
          <img src={flag.src} alt={flag.fileName} />
        </button>
      ))}
    </div>
  )
}

export function PostalFile({
  name,
  onClose,
  asPage = false,
}: {
  name: string
  onClose: () => void
  /** When true, render as a full book spread (prototype spread-8), not an overlay. */
  asPage?: boolean
}) {
  const [html, setHtml] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  // Keep the country leaves inside the book when the window is short.
  // Scale the spread down just enough that the footer stays inside the frame.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const fit = () => {
      const page = root.classList.contains("postal-file-page")
        ? root
        : root.querySelector<HTMLElement>(":scope > .postal-file-page") ?? root
      const grid = page.querySelector<HTMLElement>(":scope > .postal-file-grid")
      if (!grid) return
      grid.style.zoom = "1"
      const desktop = window.matchMedia("(min-width: 1024px)").matches
      if (!desktop) return
      const pad = getComputedStyle(page)
      const avail = page.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom)
      // Zoom reflows the leaves, so shrink until the scaled spread actually fits.
      let scale = 1
      for (let i = 0; i < 6; i++) {
        const need = grid.getBoundingClientRect().height
        if (avail <= 40 || need <= avail + 1) break
        scale = Math.max(0.68, Math.min(1, scale * (avail / need)))
        grid.style.zoom = scale.toFixed(3)
        if (scale <= 0.68) break
      }
    }
    fit()
    const ro = new ResizeObserver(() => fit())
    ro.observe(root)
    const page = root.querySelector<HTMLElement>(".postal-file-page")
    if (page) ro.observe(page)
    window.addEventListener("resize", fit)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", fit)
    }
  }, [html, asPage])

  useEffect(() => {
    let gone = false
    fetch("/static/postal-profiles.json")
      .then((response) => response.json())
      .then((data: Record<string, string>) => {
        if (gone) return
        const raw = data[name]
        if (!raw) {
          setHtml("")
          return
        }
        // Hong Kong's profile already embeds an aged flag data-URI; others need the sticky memo image.
        const memo = name === "Hong Kong" ? null : flagMemoSrc(name)
        const flag = memo ? `<img src="${memo}" alt="">` : ""
        let next = raw.replace(/ onclick="[^"]*"/g, "")
        if (flag) {
          next = next.replace('class="hk-flag country-flag-slot"></div>', `class="hk-flag">${flag}</div>`)
        } else if (name === "Hong Kong" && !next.includes("<img")) {
          next = next.replace('class="hk-flag">', `class="hk-flag"><img src="${HK_FLAG_SRC}" alt="">`)
        }
        setHtml(next)
      })
      .catch(() => {
        if (!gone) setHtml("")
      })
    return () => {
      gone = true
    }
  }, [name])

  return (
    <div
      ref={rootRef}
      className={asPage ? "postal-file-spread" : "postal-file"}
      onClick={(event) => {
        const node = event.target as HTMLElement
        const specimen = node.closest<HTMLElement>("[data-specimen]")
        if (specimen?.dataset.specimen) {
          sessionStorage.setItem("postmark-open-plate", specimen.dataset.specimen)
          window.dispatchEvent(new CustomEvent("postmark-open-plate", { detail: specimen.dataset.specimen }))
          window.dispatchEvent(new CustomEvent("postmark-spread", { detail: "museum" }))
          return
        }
        const button = node.closest("button")
        const label = button?.textContent ?? ""
        if (label.includes("Back to Analytics")) onClose()
        if (label.includes("Stamp Guide")) window.dispatchEvent(new CustomEvent("postmark-spread", { detail: "primer" }))
      }}
    >
      {asPage ? <FlagMemoStrip active={name} onPick={(next) => window.dispatchEvent(new CustomEvent("postmark-country", { detail: next }))} /> : null}
      {asPage ? (
        <div className="postal-file postal-file-page">
          {html == null ? <p className="text-sm text-muted">Opening the postal file…</p> : null}
          {html === "" ? <p className="text-sm text-muted">This flag has no postal file in the supplied archive.</p> : null}
          {html ? <div className="postal-file-grid" dangerouslySetInnerHTML={{ __html: html }} /> : null}
        </div>
      ) : (
        <>
          {html == null ? <p className="text-sm text-muted">Opening the postal file…</p> : null}
          {html === "" ? <p className="text-sm text-muted">This flag has no postal file in the supplied archive.</p> : null}
          {html ? <div className="postal-file-grid" dangerouslySetInnerHTML={{ __html: html }} /> : null}
          <button type="button" className="postal-back" onClick={onClose}>
            ← Back to Analytics
          </button>
        </>
      )}
    </div>
  )
}

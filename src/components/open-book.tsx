import { useState, type ReactNode } from "react"
import { tx, useLang } from "@/lib/lang"

const PLATES = [
  { src: "/assets/danmark.png", en: "Denmark", zh: "丹麥" },
  { src: "/assets/sverige.png", en: "Sweden", zh: "瑞典" },
  { src: "/assets/france.png", en: "France", zh: "法國" },
  { src: "/assets/italia.png", en: "Italy", zh: "意大利" },
] as const

const TABS = [
  { en: "Index", zh: "目錄" },
  { en: "Note", zh: "這一頁" },
  { en: "Plates", zh: "原版" },
  { en: "Inside", zh: "書裡" },
] as const

const CHAPTERS = [
  { href: "#cabinet", en: "Museum", zh: "博物館" },
  { href: "#atlas", en: "Map", zh: "地圖" },
  { href: "#anatomy", en: "How to read a stamp", zh: "怎麼看一枚郵票" },
  { href: "#studio", en: "Self-design", zh: "自己做一枚" },
  { href: "#kept", en: "Album", zh: "收藏冊" },
] as const

export function Ledger({ facts }: { facts: ReactNode }) {
  const { lang } = useLang()
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [turn, setTurn] = useState<"next" | "prev" | null>(null)

  function go(next: number) {
    const target = Math.max(0, Math.min(TABS.length - 1, next))
    if (target === page) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) {
      setPage(target)
      return
    }
    setTurn(target > page ? "next" : "prev")
    window.setTimeout(() => {
      setPage(target)
      setTurn(null)
    }, 640)
  }

  return (
    <section className="mx-auto max-w-6xl px-4 pb-16">
      <div className={open ? "grid gap-8" : "grid items-stretch gap-6 lg:grid-cols-[17.5rem_1fr]"}>
        {open ? (
          <div className="book-row">
            <div className="book-case">
              <div className="book-spread">
                {turn ? <div className={`book-leaf book-leaf-${turn}`} /> : null}
                <div className="book-sheet">
                  <Spread page={page} onClose={() => setOpen(false)} />
                </div>
                <button type="button" className="book-curl book-curl-left" aria-label={tx(lang, "Previous page", "上一頁")} onClick={() => go(page - 1)} disabled={page === 0 || turn != null} />
                <button type="button" className="book-curl book-curl-right" aria-label={tx(lang, "Next page", "下一頁")} onClick={() => go(page + 1)} disabled={page === TABS.length - 1 || turn != null} />
              </div>
              <p className="book-folio">
                {page + 1} / {TABS.length}
              </p>
            </div>
            <nav className="book-tabs" aria-label={tx(lang, "Book pages", "書頁")}>
              {TABS.map((tab, index) => (
                <button key={tab.en} type="button" className={index === page ? "is-on" : ""} onClick={() => go(index)}>
                  0{index + 1} {tx(lang, tab.en, tab.zh)}
                </button>
              ))}
            </nav>
          </div>
        ) : (
          <button type="button" className="ledger-closed h-full min-h-64 text-left" onClick={() => setOpen(true)}>
            <span className="book-cover">
              <span className="book-cover-edge" aria-hidden="true" />
              <span className="block font-display text-4xl text-ink italic">Postmark</span>
              <span className="mt-6 block font-sans text-xs tracking-[0.18em] text-muted uppercase">
                {tx(lang, "Click to open", "點開")}
              </span>
            </span>
          </button>
        )}
        <div className={open ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-4" : "grid gap-3 sm:grid-cols-2"}>{facts}</div>
      </div>
    </section>
  )
}

function Spread({ page, onClose }: { page: number; onClose: () => void }) {
  const { lang } = useLang()
  if (page === 0) {
    return (
      <div className="grid h-full gap-6 md:grid-cols-2">
        <div>
          <p className="font-sans text-[10px] tracking-[0.18em] text-vermilion uppercase">01</p>
          <h2 className="mt-3 font-display text-4xl italic">Postmark</h2>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            {tx(lang, "Four pages. The longer sections stay on this page, under the book.", "四頁。較長的部分仍在這條頁面上，書的下面。")}
          </p>
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {CHAPTERS.map((item, index) => (
            <li key={item.href}>
              <a href={item.href} className="flex items-baseline justify-between py-3 font-display text-xl">
                <span>{tx(lang, item.en, item.zh)}</span>
                <span className="font-sans text-xs text-muted">0{index + 2}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  if (page === 1) {
    return (
      <div className="grid h-full gap-6 md:grid-cols-2">
        <div>
          <p className="font-sans text-[10px] tracking-[0.18em] text-vermilion uppercase">
            {tx(lang, "A note on this page", "寫在這一頁上")}
          </p>
          <p className="mt-4 max-w-sm font-display text-3xl leading-tight">
            {tx(
              lang,
              "30 December 2025. PostNord delivered its last letter in Denmark.",
              "2025 年 12 月 30 日。PostNord 送出在丹麥的最後一封信。",
            )}
          </p>
        </div>
        <div className="flex flex-col justify-between">
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            {tx(lang, "Written here, not taken from the stamp catalogue.", "寫在這裡，不是從郵票目錄取出來的。")}
          </p>
          <button type="button" className="mt-8 h-11 self-start border border-ink px-4 font-sans text-sm" onClick={onClose}>
            {tx(lang, "Close the book", "合上")}
          </button>
        </div>
      </div>
    )
  }
  if (page === 2) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {PLATES.map((plate) => (
          <figure key={plate.src}>
            <img src={plate.src} alt={tx(lang, `${plate.en} plate`, `${plate.zh}原版`)} width={760} height={1140} className="w-full border border-line bg-card" />
            <figcaption className="mt-2 font-sans text-[10px] tracking-wide text-muted uppercase">{tx(lang, plate.en, plate.zh)}</figcaption>
          </figure>
        ))}
      </div>
    )
  }
  return (
    <div>
      <p className="font-sans text-[10px] tracking-[0.18em] text-vermilion uppercase">{tx(lang, "Continue on this page", "接著看這一頁")}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {CHAPTERS.map((item) => (
          <li key={item.href}>
            <a href={item.href} className="block border border-line bg-card px-4 py-5 font-display text-2xl">
              {tx(lang, item.en, item.zh)}
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="mt-6 h-11 border border-ink px-4 font-sans text-sm" onClick={onClose}>
        {tx(lang, "Close the book", "合上")}
      </button>
    </div>
  )
}

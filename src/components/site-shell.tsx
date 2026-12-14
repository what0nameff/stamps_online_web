import { useEffect, useState, type ReactNode } from "react"
import { AccountPanel } from "@/components/account-panel"
import { signOut } from "@/lib/auth/client"
import { useCurrentUserState } from "@/lib/auth/use-current-user"
import { tx, useLang, type Lang } from "@/lib/lang"

export function SiteFrame({ children, book = false }: { children: ReactNode; book?: boolean }) {
  const { lang } = useLang()

  return (
    <div className="page-rise relative z-10 bg-transparent text-ink">
      <SiteHeader book={book} />
      <main>{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm leading-relaxed text-muted md:grid-cols-2">
          <p>
            {tx(
              lang,
              "Europe’s postal figures: European Commission, DG GROW, updated 26 March 2026. Income groups are the World Bank’s current classification, retrieved 12 October 2026. Developed and developing follow UN M49 regions, not income. Regional letter totals are UPU estimates for 2024, in billion items.",
              "歐洲郵政數字：歐盟委員會 DG GROW，2026 年 3 月 26 日更新。收入組是世界銀行現時分類，2026 年 10 月 12 日取回。發達與發展中跟聯合國 M49 地區，不是收入。地區信件合計是萬國郵聯 2024 年的估計，單位是十億件。",
            )}
          </p>
          <p>
            {tx(
              lang,
              "The Danish ending is a reported event, not a cell in that table: PostNord’s last letter, 30 December 2025, now with the Enigma museum; DAO from 1 January 2026. Hong Kong entries are a design chronology, not volumes. The stamp pictures are old public-domain issues: Denmark 1854, Sweden 1858, France 1849, Italy 1863, and a United States airmail stamp of 1926.",
              "丹麥的結束是一則報道，不是表裡的一格：PostNord 最後一封信，2025 年 12 月 30 日，現存 Enigma 博物館；DAO 自 2026 年 1 月 1 日。香港部分是設計年表，不是件數。郵票圖是已進入公有領域的舊票：丹麥 1854、瑞典 1858、法國 1849、意大利 1863，以及 1926 年的美國航空郵票。",
            )}{" "}
            <a className="text-ink underline" href="https://www.postnord.dk/en/postnord-will-deliver-its-final-letter-at-the-end-of-2025/">
              PostNord
            </a>
            {" · "}
            <a
              className="text-ink underline"
              href="https://webgate.ec.europa.eu/grow/redisstat/databrowser/view/POST_CUBE1_X$POST_DTR_1/default/table?category=GROW_CURRENT"
            >
              DG GROW
            </a>
            {" · "}
            <a className="text-ink underline" href="https://stamps.hongkongpost.hk/">
              Hongkong Post
            </a>
            {" · "}
            <a
              className="text-ink underline"
              href="http://pls.upu.int/pls/ap/ssp_report.main2020?p_language=AN&p_choice=BROWSE"
            >
              UPU
            </a>
          </p>
        </div>
      </footer>
    </div>
  )
}

function SiteHeader({ book = false }: { book?: boolean }) {
  const { lang, setLang } = useLang()
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const links = navLinks(lang)

  useEffect(() => {
    const openAccount = () => setAccountOpen(true)
    window.addEventListener("postmark-open-account", openAccount)
    if (window.location.hash === "#account") setAccountOpen(true)
    return () => window.removeEventListener("postmark-open-account", openAccount)
  }, [])

  return (
    <header className="desk-bar sticky top-0 z-40">
      <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-2 px-2 py-2 text-[11px] text-[#526570]">
        <a href="/#top" className="flex min-w-0 items-center gap-2.5">
          <span className="desk-dot inline-block h-2 w-2 shrink-0 rounded-full bg-[#335c67]" />
          <span className="desk-brand tracking-[0.04em]">STAMPEDIA / THE PHILATELIC ARCHIVE</span>
        </a>
        <div className="ml-auto flex items-center gap-3">
          {book ? (
            <span className="hidden items-center gap-1 sm:inline-flex">
              {tx(lang, "Use", "用")}
              <kbd className="desk-key">←</kbd>
              <kbd className="desk-key">→</kbd>
              {tx(lang, "keys or click page corners to turn pages", "鍵或點頁角翻頁")}
            </span>
          ) : null}
          {/* v27: EN / 中文 language switch hidden at the user's request (default stays English). */}
          <span className="lang-switch hidden items-center gap-1" hidden>
            <LangButton current={lang} id="en" onPick={setLang}>EN</LangButton>
            <LangButton current={lang} id="zh" onPick={setLang}>中文</LangButton>
          </span>
          <AccountSlot onOpen={() => setAccountOpen(true)} />
          <button
            type="button"
            className={`desk-pill md:hidden ${book ? "hidden" : ""}`}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? tx(lang, "Close", "關閉") : tx(lang, "Menu", "選單")}
          </button>
        </div>
      </div>
      {open && !book ? (
        <nav className="mx-auto flex w-full max-w-[1360px] flex-col px-2 pb-2 md:hidden">
          {links.map((item) => (
            <a key={item.hash} href={`/#${item.hash}`} className="flex h-10 items-center text-sm" onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
        </nav>
      ) : null}
      {accountOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#283b49]/45 p-4 backdrop-blur-[2px]">
          <div className="relative w-full max-w-sm rounded-2xl border border-[#cdd8d8] bg-[#fafbf7] p-6 shadow-2xl">
            <button type="button" aria-label={tx(lang, "Close", "關閉")} className="absolute top-4 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-[#e5ebe6] text-xs hover:bg-[#9e2a2b] hover:text-white" onClick={() => setAccountOpen(false)}>
              ✕
            </button>
            <AccountPanel onDone={() => setAccountOpen(false)} />
          </div>
        </div>
      ) : null}
    </header>
  )
}

function navLinks(lang: Lang) {
  return [
    { hash: "picks", label: tx(lang, "Today", "今日") },
    { hash: "anatomy", label: tx(lang, "Stamp", "郵票") },
    { hash: "cabinet", label: tx(lang, "Museum", "博物館") },
    { hash: "archive", label: tx(lang, "Archive", "檔案") },
    { hash: "workshop", label: tx(lang, "Workshop", "工作室") },
    { hash: "kept", label: tx(lang, "Kept", "保留") },
  ]
}

function AccountSlot({ onOpen }: { onOpen: () => void }) {
  const { lang } = useLang()
  const { user, isPending } = useCurrentUserState()

  if (isPending) return <span className="inline-block h-11 w-16" aria-hidden="true" />
  if (!user || user.isDevFallback) {
    return (
      <button type="button" onClick={onOpen} className="desk-pill desk-collector">
        <span className="collector-avatar" aria-hidden="true" />
        <span className="collector-status-label">{tx(lang, "Guest Collector", "訪客收藏者")}</span>
      </button>
    )
  }
  const label = user.displayName || tx(lang, "Account", "帳號")
  return (
    <>
      <button type="button" onClick={onOpen} className="desk-pill">
        Ex-Libris: {label}
      </button>
      <SignOut className="desk-quiet" />
    </>
  )
}

function SignOut({ className }: { className: string }) {
  const { lang } = useLang()
  const { user } = useCurrentUserState()
  const [busy, setBusy] = useState(false)
  if (!user || user.isDevFallback) return null
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true)
        void signOut("/").catch(() => setBusy(false))
      }}
      className={className}
    >
      {busy ? "…" : tx(lang, "Sign out", "登出")}
    </button>
  )
}

function LangButton({
  current,
  id,
  onPick,
  children,
}: {
  current: Lang
  id: Lang
  onPick: (lang: Lang) => void
  children: string
}) {
  const active = current === id
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onPick(id)}
      className={`desk-key ${active ? "is-on" : ""}`}
    >
      {children}
    </button>
  )
}

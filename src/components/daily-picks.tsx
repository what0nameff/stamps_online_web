import { useEffect, useState, type ReactNode } from "react"
import type { Plate } from "@/lib/archive"
import { loadPlatesPreferPostgres } from "@/lib/plates-cache"
import { tx, useLang } from "@/lib/lang"

const NEWS = [
  {
    when: "01 DEC 2026 · ROYAL MAIL",
    titleEn: "Football — Season One",
    titleZh: "足球 · 第一季",
    en: "Royal Mail’s special-issue calendar lists a football-themed release for 1 December, its final scheduled issue of 2026.",
    zh: "皇家郵政的特別郵票日程列出 12 月 1 日一套足球題材。這是 2026 年日程上的最後一套。",
    href: "https://shop.royalmail.com/stamp-calendar",
    linkEn: "Issue calendar ↗",
    linkZh: "發行日程 ↗",
  },
  {
    when: "11 NOV 2026 · ROYAL MAIL",
    titleEn: "Remembering through stamps",
    titleZh: "以郵票紀念",
    en: "A six-stamp Remembrance issue marks the traditions of remembrance, accompanied by first-day covers.",
    zh: "一套六枚的紀念日郵票，連同首日封，記的是紀念的傳統。",
    href: "https://shop.royalmail.com/remembrance-first-day-cover-with-london-sw1-postmark",
    linkEn: "Official issue ↗",
    linkZh: "正式發行 ↗",
  },
  {
    when: "09 NOV 2026 · USPS",
    titleEn: "A first look at 2027",
    titleZh: "先看 2027",
    en: "The US Postal Service announced a preliminary selection of next year’s subjects, spanning sport, mythical creatures and celebrations.",
    zh: "美國郵政公布明年題材的初步名單，包括體育、神話生物和節日。",
    href: "https://about.usps.com/newsroom/national-releases/2026/1109-usps-announces-stamp-subjects-for-2027.pdf",
    linkEn: "Official announcement ↗",
    linkZh: "正式公布 ↗",
  },
] as const

export function DailyPicks({ facts }: { facts?: ReactNode }) {
  const { lang } = useLang()
  const [plate, setPlate] = useState<Plate | null>(null)

  useEffect(() => {
    let gone = false
    async function open() {
      let rows: Plate[] = []
      try {
        rows = await loadPlatesPreferPostgres()
      } catch {
        rows = []
      }
      const usable = rows.filter((row) => row.front_thumb_url && row.title)
      if (gone || usable.length === 0) return
      const start = new Date(new Date().getFullYear(), 0, 0)
      const day = Math.floor((Date.now() - start.getTime()) / 86_400_000)
      setPlate(usable[day % usable.length] ?? null)
    }
    void open()
    return () => {
      gone = true
    }
  }, [])

  return (
    <section id="picks" className="folio">
      <div className="folio-spread">
        <article className="folio-page">
          <header className="folio-running">
            <span>FOLIO 01 — DAILY PICKS</span>
            <span>P. 001</span>
          </header>
          <p className="folio-kicker">THE PHILATELIC DISPATCH</p>
          <h2 className="folio-title">Daily Picks</h2>
          <p className="folio-lead">{tx(lang, "Small stories from the world of postage.", "郵票世界裡的短記。")}</p>
          <div className="daily-edition"><span>EDITORIAL EDITION</span><span>05 DEC 2026</span></div>
          <div className="daily-news">
            {NEWS.map((item) => (
              <article key={item.href}>
                <time>{item.when}</time>
                <h3>{lang === "zh" ? item.titleZh : item.titleEn}</h3>
                <p>{lang === "zh" ? item.zh : item.en}</p>
                <a href={item.href} target="_blank" rel="noreferrer">{lang === "zh" ? item.linkZh : item.linkEn}</a>
              </article>
            ))}
          </div>
          <footer className="daily-foot">
            <span>{tx(lang, "Curated news · Updated 5 December 2026", "選稿 · 2026 年 12 月 5 日更新")}</span>
            <button type="button" onClick={() => document.getElementById("book-tab-cover")?.click()}>
              {tx(lang, "← Prev Spread", "← 上一跨頁")}
            </button>
          </footer>
        </article>
        <article className="folio-page">
          <header className="folio-running">
            <span>FROM THE COLLECTION</span>
            <span>P. 002</span>
          </header>
          <p className="folio-kicker">ONE STAMP, ONE STORY</p>
          <h2 className="folio-title">Stamp of the Day</h2>
          <p className="folio-lead">
            {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · Daily archive selection
          </p>
          {plate ? (
            <div className="daily-specimen">
              <div className="daily-mount">
                <img src={plate.front_thumb_url} alt="" className="daily-stamp" />
              </div>
              <h3>{plate.title}</h3>
              <p className="daily-meta">
                {plate.region}
                {plate.issued_on ? ` · ${plate.issued_on}` : plate.year ? ` · ${plate.year}` : ""}
              </p>
              <p>
                {plate.id === "ST-7c8d885b7cb2"
                  ? "A miniature journey along Hong Kong’s MacLehose Trail, from Pak Tam Chung to Long Ke. The issue turns a familiar hiking route into a portable image of landscape and place. Look at how the design compresses a real environment into the small frame of a stamp."
                  : `This ${plate.region || "postal"} issue, released on ${plate.issued_on || plate.year || "an unrecorded date"}, belongs to the ${plate.series || "general"} series. Its archive theme is ${plate.theme || "Other & General"}. Notice how the motif, lettering and face value share the miniature composition.`}
              </p>
              <dl>
                <div>
                  <dt>{tx(lang, "Face value", "面值")}</dt>
                  <dd>{plate.denomination || "—"}</dd>
                </div>
                <div>
                  <dt>{tx(lang, "Printing", "印刷")}</dt>
                  <dd>{plate.printing || "—"}</dd>
                </div>
              </dl>
              <a
                className="daily-inspect"
                href="#cabinet"
                onClick={() => {
                  if (plate.id) sessionStorage.setItem("postmark-open-plate", plate.id)
                }}
              >
                {tx(lang, "Open in the museum", "到博物館裡看")}
              </a>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">{tx(lang, "Opening today’s stamp…", "正在取出今日這一枚…")}</p>
          )}
          {facts ? <div className="mt-6 grid gap-3 sm:grid-cols-2">{facts}</div> : null}
          <footer className="daily-foot">
            <span>STAMPEDIA · ARCHIVE SPECIMEN</span>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("postmark-spread", { detail: "museum" }))}>
              {tx(lang, "Next Spread →", "下一跨頁 →")}
            </button>
          </footer>
        </article>
      </div>
    </section>
  )
}

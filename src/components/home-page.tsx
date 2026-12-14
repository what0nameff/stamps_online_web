import { useEffect, useState } from "react"
import { Anatomy } from "@/components/anatomy"
import { ArchiveFolio } from "@/components/archive-folio"
import { BookStage, type SpreadId } from "@/components/book-stage"
import { PostalFile } from "@/components/postal-file"
import { Cabinet } from "@/components/cabinet"
import { DailyPicks } from "@/components/daily-picks"
import { MyStamps } from "@/components/my-stamps"
import { SiteFrame } from "@/components/site-shell"
import { SpatialField } from "@/components/spatial-field"
import { Studio } from "@/components/studio"
import { tx, useLang } from "@/lib/lang"
import { endpoints, formatMetric, formatPct, MEASURES, ROWS, series } from "@/lib/model"

const HASH: Record<string, SpreadId> = {
  top: "daily",
  picks: "daily",
  daily: "daily",
  cabinet: "museum",
  museum: "museum",
  archive: "archive",
  map: "archive",
  country: "country",
  postal: "country",
  journey: "primer",
  anatomy: "primer",
  stamp: "primer",
  workshop: "studio",
  kept: "kept",
  brief: "kept",
}

export function HomePage() {
  const { lang } = useLang()
  // Bare / opens the spatial field (星野), matching the prototype's #orbHome.
  // Deep links (#cabinet, #archive, …) still open the album via the hash effect below.
  const [album, setAlbum] = useState(false)
  const [open, setOpen] = useState(false)
  const [spread, setSpread] = useState<SpreadId>("daily")
  const [country, setCountry] = useState("Hong Kong")
  const sweden = endpoints(series("SE", "lettersPerPerson"))
  const germany = endpoints(series("DE", "lettersPerPerson"))
  const boxes = endpoints(series("DK", "letterBoxes"))
  const offices = endpoints(series("DK", "offices"))

  useEffect(() => {
    document.body.classList.toggle("album-on", album)
    return () => document.body.classList.remove("album-on")
  }, [album])

  useEffect(() => {
    function read() {
      const id = HASH[window.location.hash.replace("#", "")]
      if (!id) return
      setSpread(id)
      setOpen(true)
      setAlbum(true)
    }
    read()
    window.addEventListener("hashchange", read)
    function onSpread(event: Event) {
      const id = (event as CustomEvent<SpreadId>).detail
      if (id) openAt(id)
    }
    function onCountry(event: Event) {
      const name = (event as CustomEvent<string>).detail
      if (!name) return
      setCountry(name)
      openAt("country")
    }
    window.addEventListener("postmark-spread", onSpread)
    window.addEventListener("postmark-country", onCountry)
    return () => {
      window.removeEventListener("hashchange", read)
      window.removeEventListener("postmark-spread", onSpread)
      window.removeEventListener("postmark-country", onCountry)
    }
  }, [])

  function openAt(id: SpreadId) {
    setSpread(id)
    setOpen(true)
    setAlbum(true)
    const hash =
      id === "museum"
        ? "cabinet"
        : id === "primer"
          ? "anatomy"
          : id === "studio"
            ? "workshop"
            : id === "daily"
              ? "picks"
              : id === "country"
                ? "country"
                : id
    window.history.replaceState(null, "", `/#${hash}`)
  }

  const facts = (
    <>
      <Fact
        kicker={tx(lang, "Sweden · letters / person", "瑞典 · 每人信件")}
        now={sweden?.to ? formatMetric(sweden.to.value, "lettersPerPerson") : "—"}
        line={
          sweden?.from && sweden.to
            ? `${sweden.from.year} ${formatMetric(sweden.from.value, "lettersPerPerson")} → ${sweden.to.year}${sweden.pct != null ? ` · ${formatPct(sweden.pct)}` : ""}`
            : ""
        }
      />
      <Fact
        kicker={tx(lang, "Germany · letters / person", "德國 · 每人信件")}
        now={germany?.to ? formatMetric(germany.to.value, "lettersPerPerson") : "—"}
        line={
          germany?.from && germany.to
            ? `${germany.from.year} ${formatMetric(germany.from.value, "lettersPerPerson")} → ${germany.to.year}${germany.pct != null ? ` · ${formatPct(germany.pct)}` : ""}`
            : ""
        }
      />
      <Fact
        kicker={tx(lang, "Denmark · letter boxes", "丹麥 · 郵筒")}
        now={boxes?.to ? formatMetric(boxes.to.value, "letterBoxes") : "—"}
        line={boxes?.from && boxes.to ? `${boxes.from.year} ${formatMetric(boxes.from.value, "letterBoxes")} → ${boxes.to.year}` : ""}
      />
      <Fact
        kicker={tx(lang, "Denmark · offices", "丹麥 · 網點")}
        now={offices?.to ? formatMetric(offices.to.value, "offices") : "—"}
        line={
          offices?.from && offices.to
            ? `${offices.from.year} ${formatMetric(offices.from.value, "offices")} → ${offices.to.year}`
            : ""
        }
      />
    </>
  )

  if (!album) return <SpatialField onOpen={() => setAlbum(true)} />

  return (
    <SiteFrame book>
      <BookStage
        open={open}
        spread={spread}
        onClose={() => {
          setOpen(false)
          window.history.replaceState(null, "", "/#top")
        }}
        onOpen={() => openAt("daily")}
        onSpread={openAt}
        cover={
          <section id="top" className="px-5 py-8 md:px-2 md:py-4">
            <p className="font-sans text-xs tracking-[0.22em] text-vermilion uppercase">01 — 30.12.2025 · Copenhagen</p>
            <h1 className="mt-3 font-display text-4xl leading-[0.95] text-balance md:text-6xl">
              {tx(lang, "After the last letter", "最後一封信之後")}
            </h1>
            <p className="mt-4 max-w-xl font-display text-lg leading-snug text-pretty md:text-2xl">
              {tx(
                lang,
                "On 30 December 2025 PostNord delivered its last letter in Denmark and left the letter business. DAO carried letters on the next day. The boxes had already thinned.",
                "2025 年 12 月 30 日，PostNord 送出在丹麥的最後一封信，退出信件業務。次日 DAO 繼續送信。郵筒在那之前已經變少。",
              )}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-pretty text-muted">
              {tx(
                lang,
                `Open the book. The pages still read the European Commission’s postal table — ${ROWS.length} country-years, ${MEASURES.length} measures, 2012 to 2024 — and the stamp you design stays on your account.`,
                `打開這本書。裡面仍是歐盟委員會的郵政表——${ROWS.length} 個國家－年、${MEASURES.length} 個指標、2012 到 2024——你設計的郵票留在自己的帳號。`,
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => openAt("daily")} className="inline-flex h-11 items-center bg-ink px-4 font-sans text-sm text-paper">
                {tx(lang, "Open the book", "打開書")}
              </button>
              <button type="button" onClick={() => setAlbum(false)} className="inline-flex h-11 items-center border border-line bg-card px-4 font-sans text-sm">
                {tx(lang, "Back to the field", "回到星野")}
              </button>
            </div>
          </section>
        }
      >
        {spread === "daily" ? <DailyPicks /> : null}
        {spread === "museum" ? <Cabinet /> : null}
        {spread === "archive" ? <ArchiveFolio /> : null}
        {spread === "country" ? (
          <PostalFile
            name={country}
            asPage
            onClose={() => openAt("archive")}
          />
        ) : null}
        {spread === "primer" ? <Anatomy /> : null}
        {spread === "studio" ? <Studio /> : null}
        {spread === "kept" ? <MyStamps /> : null}
      </BookStage>
      <button type="button" className="spatial-back" onClick={() => setAlbum(false)}>
        {tx(lang, "← Home Page", "← 主頁")}
      </button>
    </SiteFrame>
  )
}

function Fact({ kicker, now, line }: { kicker: string; now: string; line: string }) {
  return (
    <article className="flex h-full min-h-36 flex-col justify-between border border-line bg-card px-4 py-4">
      <p className="font-sans text-[10px] tracking-[0.16em] text-muted uppercase">{kicker}</p>
      <p className="mt-6 font-display text-4xl leading-none tabular-nums">{now}</p>
      <p className="mt-3 font-sans text-xs text-vermilion tabular-nums">{line}</p>
    </article>
  )
}

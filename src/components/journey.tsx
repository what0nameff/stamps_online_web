import { useState } from "react"
import { Inbox, Mail, MapPin, PenLine, Stamp } from "lucide-react"
import { StampFrame } from "@/components/stamp-frame"
import { tx, useLang } from "@/lib/lang"
import { endpoints, formatMetric, series } from "@/lib/model"

const STEPS = ["paper", "pen", "stamp", "box", "office", "door"] as const

export function Journey() {
  const { lang } = useLang()
  const [step, setStep] = useState(0)
  const boxes = endpoints(series("DK", "letterBoxes"))
  const offices = endpoints(series("DK", "offices"))
  const sweden = endpoints(series("SE", "lettersPerPerson"))

  const steps = [
    {
      icon: Mail,
      en: "Paper",
      zh: "信紙",
      bodyEn:
        "In this table a domestic letter is cleared, sorted, carried and delivered inside one country. Parcels are not letters. Unaddressed mail is not a letter. Sweden is the clean long series: letters per person fall hard, and the line is published all the way to 2024.",
      bodyZh:
        "這張表裡的國內信件，是在同一國家清關、分揀、運送、投遞的郵件。包裹不是信，無址郵件也不是信。瑞典是最完整的長序列：每人信件跌得很深，而且一直公布到 2024。",
      fact:
        sweden?.pct != null
          ? tx(
              lang,
              `Sweden ${formatMetric(sweden.from.value, "lettersPerPerson")} (${sweden.from.year}) → ${formatMetric(sweden.to.value, "lettersPerPerson")} (${sweden.to.year})`,
              `瑞典 ${formatMetric(sweden.from.value, "lettersPerPerson")}（${sweden.from.year}）→ ${formatMetric(sweden.to.value, "lettersPerPerson")}（${sweden.to.year}）`,
            )
          : null,
    },
    {
      icon: PenLine,
      en: "Pen",
      zh: "鋼筆",
      bodyEn:
        "Fountain-pen sales are not in the European postal table, and this page will not invent them. The pen is the part of the ritual a chart cannot see: pressure, ink, the decision to take longer than a message. You put that back in the studio, as a mark, not a fake market size.",
      bodyZh:
        "鋼筆銷量不在歐洲郵政表裡，這一頁不會編一個數字。筆是圖表看不見的部分：力道、墨水、比傳訊息更慢的決定。它回到工作室裡，是一個印記，不是一個假的市場規模。",
      fact: null,
    },
    {
      icon: Stamp,
      en: "Stamp",
      zh: "郵票",
      bodyEn:
        "A stamp is a small contract: a picture, a price, a country name, a perforated edge. The price does not measure how much the picture matters. Click through the anatomy next — image, denomination, holes, country, paper — the same parts a collector checks, in that order.",
      bodyZh:
        "郵票是一份很小的契約：圖、價格、國名、齒孔。價格並不衡量圖案有多重要。下一節按收藏者的順序看解剖：圖案、面值、齒孔、國名、紙。",
      fact: null,
    },
    {
      icon: Inbox,
      en: "Box",
      zh: "郵筒",
      bodyEn:
        "Denmark’s domestic letters per person stop being published after 2013. The street furniture does not. Letter boxes are counted further. Fewer mouths on the pavement is the part of the story you can still walk past.",
      bodyZh:
        "丹麥的每人國內信件，2013 年之後就不再公布。街上的物件還在被計數。郵筒變少，是你走過還看得見的那一部分。",
      fact:
        boxes?.from && boxes.to
          ? tx(
              lang,
              `Denmark letter boxes ${formatMetric(boxes.from.value, "letterBoxes")} (${boxes.from.year}) → ${formatMetric(boxes.to.value, "letterBoxes")} (${boxes.to.year})`,
              `丹麥郵筒 ${formatMetric(boxes.from.value, "letterBoxes")}（${boxes.from.year}）→ ${formatMetric(boxes.to.value, "letterBoxes")}（${boxes.to.year}）`,
            )
          : null,
    },
    {
      icon: MapPin,
      en: "Counter",
      zh: "櫃檯",
      bodyEn:
        "Do not read a rising office count as a healthy letter habit. Denmark’s counted offices and agencies move the other way from its letter boxes. A parcel counter and a letter box are not the same promise. Check the definition before the triumph.",
      bodyZh:
        "不要把網點變多讀成寫信的習慣還很健康。丹麥被計入的郵局與代辦點，和郵筒走的是相反方向。收包裹的櫃檯，和街角郵筒，不是同一個承諾。先看定義，再看成績。",
      fact:
        offices?.from && offices.to
          ? tx(
              lang,
              `Denmark offices ${formatMetric(offices.from.value, "offices")} (${offices.from.year}) → ${formatMetric(offices.to.value, "offices")} (${offices.to.year})`,
              `丹麥網點 ${formatMetric(offices.from.value, "offices")}（${offices.from.year}）→ ${formatMetric(offices.to.value, "offices")}（${offices.to.year}）`,
            )
          : null,
    },
    {
      icon: Mail,
      en: "Door",
      zh: "門口",
      bodyEn:
        "On 30 December 2025 PostNord delivered its last letter in Denmark, a service it traces to 1624, and left letters for parcels. The next day DAO took nationwide letter delivery. Sweden’s PostNord still carries letters. The ending was a company and a country, not the death of paper everywhere.",
      bodyZh:
        "2025 年 12 月 30 日，PostNord 送出在丹麥的最後一封信。這項服務他們追溯到 1624 年，之後改做包裹。次日 DAO 承接全國送信。瑞典的 PostNord 仍在送信。結束的是一家公司和一個國家的國家信件，不是所有紙。",
      fact: tx(lang, "30.12.2025 · Copenhagen · Enigma", "2025.12.30 · 哥本哈根 · Enigma"),
    },
  ]

  const current = steps[step]
  if (!current) return null
  const Icon = current.icon

  return (
    <section id="journey" className="mx-auto max-w-6xl px-4 py-16 md:py-24">
      <p className="font-sans text-xs tracking-[0.22em] text-vermilion uppercase">02 — Objects</p>
      <h2 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-balance md:text-6xl">
        {tx(lang, "Six things a letter still touches", "一封信還會碰到的六樣東西")}
      </h2>
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
        {steps.map((item, index) => (
          <button
            key={STEPS[index]}
            type="button"
            aria-pressed={step === index}
            onClick={() => setStep(index)}
            className={`h-11 shrink-0 px-3 font-sans text-sm ${step === index ? "bg-vermilion text-on-vermilion" : "border border-line bg-card"}`}
          >
            0{index + 1} {item[lang === "zh" ? "zh" : "en"]}
          </button>
        ))}
      </div>
      <div className="mt-4 grid items-stretch gap-4 md:grid-cols-[180px_1fr]">
        <StampFrame className="ink-offset" faceClassName="flex min-h-44 flex-col justify-between p-4">
          <Icon strokeWidth={1.25} />
          <p className="font-display text-3xl">{current[lang === "zh" ? "zh" : "en"]}</p>
        </StampFrame>
        <div className="border border-line bg-card p-5 md:p-8">
          <p className="max-w-2xl font-display text-xl leading-snug text-pretty md:text-2xl">
            {lang === "zh" ? current.bodyZh : current.bodyEn}
          </p>
          {current.fact && (
            <p className="mt-6 font-sans text-sm tabular-nums text-vermilion">{current.fact}</p>
          )}
        </div>
      </div>
    </section>
  )
}

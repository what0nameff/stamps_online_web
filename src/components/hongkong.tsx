import { tx, useLang } from "@/lib/lang"

const MARKS = [
  {
    year: "1862",
    en: "A profile becomes a route",
    zh: "一個側面，變成一條路",
    bodyEn:
      "The first Hong Kong postage stamps put Queen Victoria on paper. A young port uses a face to say: this letter can leave.",
    bodyZh: "香港第一套郵票把維多利亞女王印在紙上。一個年輕的港口用一張臉說：這封信可以離開。",
  },
  {
    year: "1891",
    en: "An overprint is the event",
    zh: "加蓋本身就是事件",
    bodyEn:
      "The Jubilee overprint sits on an older value. Collectors still hunt it because the object is the anniversary, not a new drawing.",
    bodyZh: "銀禧加蓋印在舊面值上。收藏者至今還在找，因為事件就是這枚物件，不是一幅新圖。",
  },
  {
    year: "1941",
    en: "A centenary on the edge of war",
    zh: "戰爭邊緣的百年",
    bodyEn:
      "A commemorative issue tied to 1841, printed into a city about to be occupied. The design outlived the year it was asked to celebrate.",
    bodyZh: "一套與 1841 有關的紀念郵票，印在即將被佔領的城市裡。圖案活過了它被要求慶祝的那一年。",
  },
  {
    year: "1962",
    en: "The stamp looks at itself",
    zh: "郵票回頭看自己",
    bodyEn:
      "A century after the first issue, postal history becomes a subject a stamp can picture. The territory starts collecting its own paper.",
    bodyZh: "第一套郵票一百年後，郵政史變成郵票可以畫的題材。這個地方開始收藏自己的紙。",
  },
  {
    year: "1997",
    en: "The name changes",
    zh: "名字換了",
    bodyEn:
      "SAR definitives carry the bauhinia. The country line on a stamp is a political sentence. Do not confuse that picture with a volume of letters.",
    bodyZh: "特區普通郵票帶上洋紫荊。郵票上的國名一行，是一句政治的話。不要把這張圖看成信件的數量。",
  },
  {
    year: "New Year",
    en: "A ritual, not a single year",
    zh: "一個儀式，不是單獨一年",
    bodyEn:
      "Lunar New Year issues became something families buy and keep, and rarely post. The stamp survives as a gift.",
    bodyZh: "農曆新年郵票變成家裡會買、會留、很少寄出的東西。郵票以禮物的方式活下來。",
  },
  {
    year: "2008",
    en: "A city borrows a world event",
    zh: "一座城借來一個世界事件",
    bodyEn:
      "The Olympic equestrian events were held in Hong Kong. A global meeting pressed into a small rectangle.",
    bodyZh: "奧運馬術在香港舉行。一個全球的聚會，被壓進一個小長方形。",
  },
  {
    year: "Now",
    en: "Still designed. Not in this table.",
    zh: "還在設計。不在這張表裡。",
    bodyEn:
      "Hongkong Post still releases special stamps. Letter volumes for Hong Kong are not in the European extract on this page. Do not borrow Sweden’s line to describe Sha Tin.",
    bodyZh:
      "香港郵政仍在發行特別郵票。香港的信件量不在這一頁的歐洲摘錄裡。不要用瑞典的折線去形容沙田。",
  },
]

export function HongKong() {
  const { lang } = useLang()
  return (
    <section id="hongkong" className="folio folio-aged">
      <div className="folio-spread">
        <article className="folio-page">
          <header className="folio-running">
            <span>COUNTRY FILE 01 · HONG KONG</span>
            <span>HK. 01</span>
          </header>
          <p className="folio-kicker">Hong Kong</p>
          <h2 className="folio-title">Hong Kong</h2>
          <p className="folio-lead">
            {tx(
              lang,
              "A public chronology of how the picture changed. Not a price list, and not a volume chart.",
              "下面是圖案如何改變的年表。不是價目，也不是件數圖。",
            )}
          </p>
          <img src="/assets/hongkong.png" alt="" className="mx-auto mt-6 w-40 bg-card" />
        </article>
        <article className="folio-page">
          <header className="folio-running">
            <span>{tx(lang, "Chronology", "年表")}</span>
            <span>{tx(lang, "P. 10", "第 10 頁")}</span>
          </header>
          <ol className="mt-3 divide-y divide-line border-y border-line">
            {MARKS.map((mark) => (
              <li key={mark.year} className="grid gap-1 py-3 sm:grid-cols-[4.5rem_1fr]">
                <p className="font-sans text-sm text-vermilion tabular-nums">{mark.year}</p>
                <div>
                  <h3 className="font-display text-xl">{lang === "zh" ? mark.zh : mark.en}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{lang === "zh" ? mark.bodyZh : mark.bodyEn}</p>
                </div>
              </li>
            ))}
          </ol>
        </article>
      </div>
    </section>
  )
}

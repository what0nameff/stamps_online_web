import { tx, useLang } from "@/lib/lang"
import { MEASURES, ROWS } from "@/lib/model"

export function Brief() {
  const { lang } = useLang()
  return (
    <section id="brief" className="mx-auto max-w-6xl px-4 py-16 md:py-24">
      <p className="font-sans text-xs tracking-[0.22em] text-vermilion uppercase">
        {tx(lang, "For the Future", "對末來")}
      </p>
      <h2 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-balance md:text-5xl">
        {tx(lang, "What already meets thing, and what is still need to do", "哪些方面已經滿足，哪些方面還需要做")}
      </h2>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <article className="border border-line bg-card p-5">
          <h3 className="font-display text-2xl">{tx(lang, "Already on this page", "這一頁已經有")}</h3>
          <ul className="mt-4 grid gap-3 text-sm leading-relaxed">
            <li>
              {tx(
                lang,
                `Open data, not a drawing of data: European Commission DG GROW postal tables. ${ROWS.length} country-years, ${MEASURES.length} measures, 33 countries, 2012–2024. Above the 100-row and 4-variable floor.`,
                `公開數據，不是畫出來的數據：歐盟委員會 DG GROW 郵政表。${ROWS.length} 個國家－年，${MEASURES.length} 個指標，33 國，2012–2024。超過 100 行、4 個變數的下限。`,
              )}
            </li>
            <li>
              {tx(
                lang,
                "Four views, three families: a choropleth map, a line with a year brush, a ranked bar, and a scatter of letter-change against parcel-change.",
                "四個視圖、三類圖：分級地圖、可刷選年份的折線、排名長條、信件變化對包裹變化的散點。",
              )}
            </li>
            <li>
              {tx(
                lang,
                "Interaction: region filter, measure select, year slider, country click on the map and the bars, pin to compare, hover tooltips, brush, and the raw rows.",
                "互動：地區篩選、指標、年份、地圖和長條上的點選、釘選比較、懸停提示、時間刷選，以及原表。",
              )}
            </li>
            <li>
              {tx(
                lang,
                "Reader: someone who has almost never queued for a stamp, and still might write one letter. The call to action is the name on the stamp.",
                "讀者：幾乎沒排過隊買郵票、但也許還會寫一封信的人。行動呼籲就是郵票上的那個名字。",
              )}
            </li>
          </ul>
        </article>
        <article className="border border-ink bg-ink p-5 text-paper">
          <h3 className="font-display text-2xl text-paper">{tx(lang, "Still needs improvement", "仍需改進")}</h3>
          <ul className="mt-4 grid gap-3 text-sm leading-relaxed text-paper">
            <li>
              {tx(
                lang,
                "Three tables, three units. postmark-dg-grow.csv is Europe, per person and thousand items. country-class.csv is World Bank income and the UN developed or developing region, with no letter volumes. upu-region-2024.csv is UPU’s 2024 regional estimates in billion items. Load each as its own Postgres table. Do not paste them together.",
                "三張表，三種單位。postmark-dg-grow.csv 是歐洲，每人與千件。country-class.csv 是世界銀行收入組和聯合國發達／發展中地區，沒有信件件數。upu-region-2024.csv 是萬國郵聯 2024 年的地區估計，單位是十億件。各建一張 Postgres 表。不要貼在一起。",
              )}
            </li>
            <li>
              {tx(
                lang,
                "Hong Kong letter volumes are still not in the table. Take them from Hongkong Post annual reports, as new rows with their own source. Do not scale Europe’s rates onto Hong Kong.",
                "香港的信件量仍然不在表裡。用香港郵政年報另起幾行，自己的來源。不要把歐洲的比率套到香港身上。",
              )}
            </li>
          </ul>
        </article>
      </div>
    </section>
  )
}

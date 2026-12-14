import { useState } from "react"
import { tx, useLang } from "@/lib/lang"

type Angle = {
  id: string
  group: string
  groupEn: string
  groupZh: string
  en: string
  zh: string
  specimen: "portrait" | "botanical"
  loupe: { top: string; left: string; size: string }
  lookEn: string
  lookZh: string
  bodyEn: string
  bodyZh: string
}

const ANGLES: Angle[] = [
  { id: "texture", group: "form", groupEn: "Form & rhythm", groupZh: "形式與節奏", en: "Texture", zh: "質地", specimen: "portrait", loupe: { top: "46%", left: "34%", size: "84px" }, lookEn: "Inspect the fine engraved hatching on the neck, cheek and draped collar.", lookZh: "看頸、臉頰和衣領上細密的刻線。", bodyEn: "Texture is where printing becomes tactile. Engraved lines, layered ink and paper tooth create a surface rhythm that can suggest touch, pressure and craft even on a very small image.", bodyZh: "質地是印刷摸得到的地方。刻線、疊墨和紙紋，讓很小的圖也有觸感。" },
  { id: "movement", group: "form", groupEn: "Form & rhythm", groupZh: "形式與節奏", en: "Movement", zh: "動向", specimen: "botanical", loupe: { top: "26%", left: "32%", size: "96px" }, lookEn: "Follow the diagonal path from the bird to the blossom and out through the curved stem.", lookZh: "沿著鳥、花、彎莖這條斜線看過去。", bodyEn: "Movement is the path your eye travels. Directional lines, angled stems and flight gestures keep a stamp from feeling static.", bodyZh: "動向是視線走的路。斜線、彎莖和飛姿，讓郵票不至於停住。" },
  { id: "rhythm", group: "form", groupEn: "Form & rhythm", groupZh: "形式與節奏", en: "Rhythm", zh: "節奏", specimen: "portrait", loupe: { top: "12%", left: "12%", size: "76px" }, lookEn: "Notice the repeated lace-like loops along the border and the recurring letterforms.", lookZh: "看邊框上重複的花紋，和一再出現的字母。", bodyEn: "Rhythm comes from repetition. Borders, guilloché patterns and recurring ornaments give the design a visual beat.", bodyZh: "節奏來自重複。邊飾、網紋和重複的字母，讓畫面有節拍。" },
  { id: "balance", group: "form", groupEn: "Form & rhythm", groupZh: "形式與節奏", en: "Balance", zh: "平衡", specimen: "portrait", loupe: { top: "34%", left: "34%", size: "92px" }, lookEn: "Observe how the portrait, inscriptions and corner letters settle around a central axis.", lookZh: "看人像、文字和角上的字母怎麼圍著中軸站穩。", bodyEn: "Balance is the distribution of weight. Portrait, value, lettering and border hold one another in check.", bodyZh: "平衡是重量怎麼分。人像、面值、文字和邊框互相拉住。" },
  { id: "emphasis", group: "form", groupEn: "Form & rhythm", groupZh: "形式與節奏", en: "Emphasis", zh: "強調", specimen: "portrait", loupe: { top: "24%", left: "36%", size: "86px" }, lookEn: "Compare the pale engraved figure against the dark surrounding ground.", lookZh: "看淺色人像和深色底怎麼分開。", bodyEn: "Emphasis creates hierarchy. Contrast in tone or scale makes one area dominate first.", bodyZh: "強調是先看哪裡。明暗或大小一拉開，視線就過去了。" },
  { id: "color", group: "form", groupEn: "Form & rhythm", groupZh: "形式與節奏", en: "Color", zh: "顏色", specimen: "botanical", loupe: { top: "22%", left: "46%", size: "88px" }, lookEn: "Read the restrained conversation between sage greens, warm coral and pale paper.", lookZh: "看灰綠、暖珊瑚和淺紙色怎麼說話。", bodyEn: "Color shapes mood and clarity. Historically it also helped with rate coding and security printing.", bodyZh: "顏色管氣氛，也管是否看得清。從前還用來標郵資和防偽。" },
  { id: "setting", group: "space", groupEn: "Space & narrative", groupZh: "空間與敘事", en: "Setting", zh: "場景", specimen: "botanical", loupe: { top: "36%", left: "26%", size: "96px" }, lookEn: "Look behind the subject to find the secondary setting that anchors the image.", lookZh: "看主體後面，有沒有把圖固定在某個地方的背景。", bodyEn: "Setting gives the motif a world. Even a simplified coastline or field sits a stamp between emblem and scene.", bodyZh: "場景給圖案一個世界。哪怕只是一條海岸或一片地，郵票就不只是徽章。" },
  { id: "objects", group: "space", groupEn: "Space & narrative", groupZh: "空間與敘事", en: "Objects", zh: "物件", specimen: "botanical", loupe: { top: "22%", left: "54%", size: "76px" }, lookEn: "Notice the blossom, leaves and supporting motifs that operate as narrative clues.", lookZh: "看花、葉子和旁邊的小東西，它們在講什麼。", bodyEn: "Objects are compressed props. They can signal place, labour, ceremony or ecology beyond the main subject.", bodyZh: "物件是壓縮過的道具。地方、勞動、儀式或生態，都可以藏在一件小東西裡。" },
  { id: "scale", group: "space", groupEn: "Space & narrative", groupZh: "空間與敘事", en: "Scale", zh: "尺度", specimen: "botanical", loupe: { top: "28%", left: "34%", size: "94px" }, lookEn: "Compare the large geometric leaves with the tiny moving figure of the bird.", lookZh: "拿大葉子和很小的鳥比一比。", bodyEn: "Scale is monumental clarity in miniature. Major elements still have to read at a very small size.", bodyZh: "尺度是把很大的東西縮小後仍然看得清。主要的形狀必須在很小的紙上成立。" },
  { id: "text", group: "space", groupEn: "Space & narrative", groupZh: "空間與敘事", en: "Text", zh: "文字", specimen: "portrait", loupe: { top: "76%", left: "28%", size: "92px" }, lookEn: "Inspect how the inscription, face value and corner letters form a typographic order.", lookZh: "看銘文、面值和角上的字母怎麼排成一組。", bodyEn: "Text on a stamp is part of the composition. Spacing and placement set the institutional tone.", bodyZh: "郵票上的字也是畫面的一部分。間距和位置決定它像公告還是像標題。" },
  { id: "style", group: "style", groupEn: "Artistic style", groupZh: "風格", en: "Artistic style", zh: "藝術風格", specimen: "portrait", loupe: { top: "28%", left: "34%", size: "92px" }, lookEn: "Read the whole stamp as a historical design language, not only a message.", lookZh: "把整枚郵票當成一種時代的設計，而不只是一句話。", bodyEn: "Engraving, Art Nouveau, modernist geometry or a photograph all timestamp the issue culturally.", bodyZh: "凹版、新藝術、幾何現代，或一張照片，都會把發行的年代寫在風格裡。" },
  { id: "pose", group: "portrait", groupEn: "Portraiture", groupZh: "肖像", en: "Pose", zh: "姿態", specimen: "portrait", loupe: { top: "30%", left: "36%", size: "92px" }, lookEn: "Observe the disciplined side profile and its formal, almost sculptural calm.", lookZh: "看側面輪廓怎麼收住，像一尊很安靜的雕像。", bodyEn: "Pose establishes authority. A profile, a frontal gaze or a turn each makes a different public presence.", bodyZh: "姿態建立權威。側面、正面或轉頭，公共形象都不一樣。" },
  { id: "clothing", group: "portrait", groupEn: "Portraiture", groupZh: "肖像", en: "Clothing", zh: "服裝", specimen: "portrait", loupe: { top: "54%", left: "32%", size: "86px" }, lookEn: "Look at the draped collar and folds that turn line into fabric.", lookZh: "看衣領和摺線怎麼把線變成布。", bodyEn: "Clothing signals period and ceremony. Tiny changes in line weight can suggest cloth and regalia.", bodyZh: "服裝標出時代和禮儀。線的粗細一變，就能像布，也能像徽飾。" },
  { id: "hair", group: "portrait", groupEn: "Portraiture", groupZh: "肖像", en: "Hair style", zh: "髮式", specimen: "portrait", loupe: { top: "22%", left: "26%", size: "80px" }, lookEn: "Inspect the contour lines building the hair and the crown-like upper silhouette.", lookZh: "看勾出頭髮的輪廓，和上面像冠的外沿。", bodyEn: "Hair style is a compact historical code. On a portrait stamp it has to be recognised at once.", bodyZh: "髮式是很短的歷史記號。肖像郵票上，它必須一眼就被認出來。" },
  { id: "face", group: "portrait", groupEn: "Portraiture", groupZh: "肖像", en: "Facial expression", zh: "神情", specimen: "portrait", loupe: { top: "32%", left: "42%", size: "74px" }, lookEn: "Look at the mouth, brow and eye for the smallest emotional register.", lookZh: "看嘴、眉和眼睛，那一點點表情。", bodyEn: "Even a neutral stamp portrait carries expression. The eye or the mouth can shift a face from serene to severe.", bodyZh: "就算很平的肖像也有表情。眼睛或嘴角一動，就從安靜變成嚴厲。" },
]

const GROUPS = ["form", "space", "style", "portrait"] as const

const PARTS = [
  { en: "Image", zh: "圖案", bodyEn: "The picture is the stamp’s subject: a person, a plant, a place. The frame around it is what makes it an official issue, not just a drawing.", bodyZh: "圖案是這枚郵票在講的事。外面的框，才把它變成正式發行，而不只是一張圖。" },
  { en: "Denomination", zh: "面值", bodyEn: "The number is the postage. It says what the stamp can pay for. Colour was once used so sorters could read the rate at a glance.", bodyZh: "數字是郵資。它說明這枚郵票能付什麼。從前也用顏色，讓分揀的人一眼看出資費。" },
  { en: "Perforation", zh: "齒孔", bodyEn: "The holes let one stamp leave the sheet cleanly. Count the teeth and you are reading how it was made, not only what it shows.", bodyZh: "齒孔讓郵票能從整張上撕下來。數齒孔，是在看它怎麼做，不只是看它畫了什麼。" },
  { en: "Country", zh: "國名", bodyEn: "The name, or a portrait that stands in for it, says who issued the stamp. The United Kingdom is the exception: no country name, only the monarch.", bodyZh: "國名，或一張代替國名的肖像，說明是誰發行的。英國是例外：不印國名，只印君主。" },
  { en: "Paper and print", zh: "紙張與印刷", bodyEn: "Micro-inscriptions along the bottom margin credit the engraver, security printer, and issue year, while cotton-rag paper grain, watermarks, and gum finish reveal the tactile printing method (intaglio vs. lithography).", bodyZh: "下邊的小字寫著雕刻者、防偽印刷廠和年份。紙紋、水印和背膠則說明這是凹版還是平版。", encoding: "Material Metadata & Provenance" },
] as const

const ENCODING = ["Nominal / Categorical Visual Signifier", "Quantitative Ratio Variable (Postage Tariff)", "Physical Gauge & Authentication Metric", "Nominal Geographic Signifier", "Material Metadata & Provenance"] as const

export function Anatomy() {
  const { lang } = useLang()
  const [index, setIndex] = useState(0)
  const [study, setStudy] = useState<"portrait" | "botanical">("portrait")
  const [mode, setMode] = useState<"anatomy" | "visual">("visual")
  const angle = ANGLES[index] ?? ANGLES[0]!
  const part = PARTS[index] ?? PARTS[0]
  const shown = study

  function pickStudy(next: "portrait" | "botanical") {
    setStudy(next)
    const found = ANGLES.findIndex((item) => item.specimen === next)
    if (found >= 0) setIndex(found)
  }

  return (
    <section id="anatomy" className={`folio primer-fill ${mode === "anatomy" ? "primer-dark" : "folio-aged"}`}>
      <div className="folio-spread">
        <article className="folio-page">
          <header className="folio-running">
            <span>FOLIO 06 — STAMP GUIDE</span>
            <span>P. 011</span>
          </header>
          {mode === "anatomy" ? (
            <>
              <p className="folio-kicker">TECHNICAL BLUEPRINT</p>
              <h2 className="folio-title">{tx(lang, "How to read a stamp", "怎麼看一枚郵票")}</h2>
              <p className="folio-lead">Select a postal element to trace its structure and meaning.</p>
              <Blueprint part={index} />
              <footer className="folio-foot">
                <button
                  type="button"
                  onClick={() => document.querySelector<HTMLButtonElement>(".book-curl-left")?.click()}
                >
                  {tx(lang, "← Prev Spread", "← 上一頁")}
                </button>
                <span>Technical Blueprint · illustrated study</span>
              </footer>
            </>
          ) : (
            <>
          <p className="folio-kicker">{tx(lang, "Optical loupe", "放大鏡")}</p>
          <h2 className="folio-title">{tx(lang, "How to read a stamp", "怎麼看一枚郵票")}</h2>
          <p className="folio-lead">{tx(lang, "Choose a detail on the right to focus the optical loupe.", "在右邊選一個細節，放大鏡會移過去。")}</p>
          <div className="folio-pills">
            <button type="button" className={study === "portrait" ? "is-on" : ""} onClick={() => pickStudy("portrait")}>
              1987 · Portrait
            </button>
            <button type="button" className={study === "botanical" ? "is-on" : ""} onClick={() => pickStudy("botanical")}>
              2006 · Sea Eagle
            </button>
          </div>
          <div className="loupe-stage">
            {shown === "portrait" ? (
              <img className="study-stamp" src="/book/final/hong-kong-definitive-stamp-1987-figc-a324787b6a.webp" alt="1987 Hong Kong portrait definitive" />
            ) : (
              <img className="study-stamp" src="/book/final/hong-kong-definitive-stamp-2006-figc-2c8984f908.webp" alt="2006 Hong Kong sea eagle" />
            )}
            {angle.specimen === shown ? (
              <span className="loupe-ring" style={{ top: angle.loupe.top, left: angle.loupe.left, width: angle.loupe.size, height: angle.loupe.size }}>
                {tx(lang, angle.en, angle.zh)}
              </span>
            ) : null}
          </div>
          <footer className="folio-foot">
            <button type="button" disabled={index === 0} onClick={() => setIndex((value) => Math.max(0, value - 1))}>
              {tx(lang, "← Prev", "← 上一則")}
            </button>
            <span>{tx(lang, "Optical Loupe · Hong Kong definitives", "圖解")}</span>
          </footer>
            </>
          )}
        </article>
        <article className="folio-page folio-page-right">
          <header className="folio-running">
            <span>{mode === "anatomy" ? "ANATOMY & ENCODING" : "VISUAL READING"}</span>
            <span>P. {String((mode === "anatomy" ? index : index) + 1).padStart(2, "0")}</span>
          </header>
          <div className="primer-switch" role="group" aria-label="Reading mode">
            <button type="button" aria-pressed={mode === "anatomy"} onClick={() => { setMode("anatomy"); setIndex(0) }}>
              01 · Anatomy & Encoding (5)
            </button>
            <button type="button" aria-pressed={mode === "visual"} onClick={() => { setMode("visual"); setIndex(0) }}>
              02 · Visual Connoisseurship (15)
            </button>
          </div>
          {mode === "anatomy" ? (
            <>
              <div className="folio-pills primer-parts">
                {PARTS.map((item, at) => (
                  <button key={item.en} type="button" className={at === index ? "is-on" : ""} onClick={() => setIndex(at)}>
                    {tx(lang, item.en, item.zh)}
                  </button>
                ))}
              </div>
              <p className="folio-kicker">POSTAL ANATOMY · {String(index + 1).padStart(2, "0")} / 05</p>
              <h3 className="folio-title folio-title-sm">{tx(lang, part.en, part.zh)}</h3>
              <p className="folio-body">{tx(lang, part.bodyEn, part.bodyZh)}</p>
              <div className="encode-box">
                <span>DATA VISUALIZATION ENCODING</span>
                <strong>{ENCODING[index] ?? ENCODING[0]}</strong>
              </div>
            </>
          ) : (
            <>
          <div className="angle-board">
            {GROUPS.map((group) => {
              const items = ANGLES.filter((item) => item.group === group)
              const label = items[0]
              return (
                <div key={group} className="angle-row">
                  <p>{label ? tx(lang, label.groupEn, label.groupZh) : group}</p>
                  <div>
                    {items.map((item) => {
                      const at = ANGLES.indexOf(item)
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={at === index ? "is-on" : ""}
                          onClick={() => {
                            setIndex(at)
                            setStudy(item.specimen)
                          }}
                        >
                          {tx(lang, item.en, item.zh)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <p className="folio-kicker">
            {tx(lang, angle.groupEn, angle.groupZh)} · {String(index + 1).padStart(2, "0")} / {ANGLES.length}
          </p>
          <h3 className="folio-title folio-title-sm">{tx(lang, angle.en, angle.zh)}</h3>
          <p className="folio-body">{tx(lang, angle.bodyEn, angle.bodyZh)}</p>
          <div className="look-box">
            <p>{tx(lang, "What to look for", "看哪裡")}</p>
            <p>{tx(lang, angle.lookEn, angle.lookZh)}</p>
          </div>
            </>
          )}
          <footer className="folio-foot">
            <span>{tx(lang, "Stampedia visual literacy", "看郵票")}</span>
            <span>
              {mode === "anatomy"
                ? String(index + 1) + " / " + String(PARTS.length) + " Elements"
                : String(index + 1) + " / " + String(ANGLES.length) + " Angles"}
            </span>
            <button
              type="button"
              disabled={index === (mode === "anatomy" ? PARTS.length : ANGLES.length) - 1}
              onClick={() => setIndex((value) => Math.min((mode === "anatomy" ? PARTS.length : ANGLES.length) - 1, value + 1))}
            >
              {tx(lang, "Next Spread →", "下一頁 →")}
            </button>
          </footer>
        </article>
      </div>
    </section>
  )
}

function Blueprint({ part }: { part: number }) {
  const zones = ["12,18,96,28", "18,52,84,22", "8,8,104,120", "28,118,64,16", "18,138,84,18"]
  const box = zones[part] ?? zones[0]
  const [x, y, w, h] = box.split(",").map(Number)
  return (
    <div className="blueprint">
      <svg viewBox="0 0 120 170" aria-hidden="true">
        <rect x="8" y="8" width="104" height="154" fill="#f7f3ea" stroke="#335c67" strokeDasharray="2 2" />
        <text x="18" y="36" fontSize="14" fill="#283b49">2.20</text>
        <text x="70" y="28" fontSize="5" fill="#6e685f">Q / VALUE</text>
        <path d="M28 78 Q60 52 92 78" fill="none" stroke="#335c67" />
        <rect x="30" y="82" width="14" height="28" fill="none" stroke="#335c67" />
        <rect x="50" y="70" width="14" height="40" fill="none" stroke="#335c67" />
        <rect x="70" y="86" width="14" height="24" fill="none" stroke="#335c67" />
        <text x="60" y="128" textAnchor="middle" fontSize="7" letterSpacing="1" fill="#283b49">HONG KONG</text>
        <rect x="22" y="140" width="76" height="12" fill="none" stroke="#283b49" />
        <text x="60" y="148" textAnchor="middle" fontSize="4" fill="#6e685f">PRINTER / ISSUE YEAR</text>
        <rect className="blueprint-hot" x={x} y={y} width={w} height={h} fill="none" stroke="#9e2a2b" strokeWidth="1.4" />
      </svg>
    </div>
  )
}

function PennyBlack() {
  return <div className="study-stamp" dangerouslySetInnerHTML={{ __html: '<svg viewBox="0 0 240 292" class="study-stamp" xmlns="http://www.w3.org/2000/svg">\n                      <!-- Deep Intaglio Charcoal-Black Ground -->\n                      <rect width="240" height="292" fill="#23201E"/>\n                      <!-- Engine-Turned Guilloché Border Pattern (Charles Whiting Rose Engine) -->\n                      <defs>\n                        <pattern id="primer-guilloche" width="12" height="12" patternUnits="userSpaceOnUse">\n                          <circle cx="6" cy="6" r="5" fill="none" stroke="#EAE4D7" stroke-width="0.55" opacity="0.45"/>\n                          <path d="M0 6 Q6 0 12 6 Q6 12 0 6 Z" fill="none" stroke="#EAE4D7" stroke-width="0.45" opacity="0.35"/>\n                        </pattern>\n                      </defs>\n                      <rect x="8" y="8" width="224" height="276" fill="url(#primer-guilloche)" stroke="#EAE4D7" stroke-width="1.2"/>\n                      <!-- Inner Portrait Medallion Field -->\n                      <rect x="34" y="42" width="172" height="206" fill="#1B1917" stroke="#EAE4D7" stroke-width="1"/>\n\n                      <!-- Top Corner Maltese Cross Ornaments -->\n                      <g fill="#EAE4D7" opacity="0.9">\n                        <path d="M16 16 L24 20 L20 24 L24 28 L16 32 L20 24 Z"/>\n                        <path d="M224 16 L216 20 L220 24 L216 28 L224 32 L220 24 Z"/>\n                      </g>\n\n                      <!-- Top Inscription: POSTAGE (No country name — UK UPU exemption!) -->\n                      <text x="120" y="30" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="14" font-weight="700" letter-spacing="3.5" fill="#EAE4D7">POSTAGE</text>\n\n                      <!-- Engraved Profile Portrait (Inspired by William Wyon\'s 1837 Medallion) -->\n                      <g transform="translate(18, 12)">\n                        <!-- Diadem / Crown -->\n                        <path d="M84 62 L90 50 L98 60 L106 48 L113 61 L120 53 L122 66 L83 66 Z" fill="none" stroke="#EAE4D7" stroke-width="1.5"/>\n                        <circle cx="90" cy="48" r="1.8" fill="#EAE4D7"/>\n                        <circle cx="106" cy="46" r="1.8" fill="#EAE4D7"/>\n                        <circle cx="120" cy="51" r="1.8" fill="#EAE4D7"/>\n\n                        <!-- Sculpted Hair Contour Lines & Braided Chignon -->\n                        <path d="M84 66 C76 76, 76 102, 84 118 C72 122, 64 114, 66 100 C68 88, 76 76, 84 66 Z" fill="#EAE4D7" opacity="0.9"/>\n                        <path d="M86 68 Q104 64 118 74 C106 72 94 76 86 86 Z" fill="#EAE4D7"/>\n                        <!-- Fine Engraved Hair Hatching -->\n                        <g stroke="#1B1917" stroke-width="1">\n                          <path d="M72 95 Q76 106 72 115"/>\n                          <path d="M77 88 Q81 102 77 115"/>\n                          <path d="M92 67 Q104 67 112 72"/>\n                        </g>\n\n                        <!-- Classical Numismatic Side Profile (Forehead, Nose, Lips, Chin) -->\n                        <path d="M116 74 L123 94 L128 103 L122 106 L124 111 L120 114 L122 119 L115 124 L106 125 L104 146 L82 146 L86 118 C82 104, 84 82, 96 74 Z"\n                          fill="#EAE4D7"/>\n                        <!-- Delicate Engraved Eye & Brow -->\n                        <path d="M112 88 Q116 86 119 88" fill="none" stroke="#1B1917" stroke-width="1.2"/>\n                        <circle cx="115" cy="91" r="1.4" fill="#1B1917"/>\n                        <!-- Subtle Shading Hatch Lines on Cheek & Neck -->\n                        <g stroke="#1B1917" stroke-width="0.75" opacity="0.55">\n                          <line x1="94" y1="106" x2="104" y2="108"/>\n                          <line x1="93" y1="111" x2="103" y2="113"/>\n                          <line x1="92" y1="116" x2="102" y2="118"/>\n                          <line x1="88" y1="130" x2="101" y2="132"/>\n                          <line x1="87" y1="135" x2="100" y2="137"/>\n                        </g>\n\n                        <!-- Draped Classical Bust & Collar Fold -->\n                        <path d="M62 178 C66 156, 80 146, 94 146 C108 146, 122 156, 128 178 L134 214 L56 214 Z" fill="#EAE4D7"/>\n                        <path d="M76 150 Q94 168 112 150" fill="none" stroke="#1B1917" stroke-width="1.6"/>\n                        <path d="M70 166 Q94 186 118 166" fill="none" stroke="#1B1917" stroke-width="1.3"/>\n                        <path d="M65 184 Q94 202 123 184" fill="none" stroke="#1B1917" stroke-width="1.1"/>\n                      </g>\n\n                      <!-- Bottom Check Letters (A / A) & Value Tablet: ONE PENNY -->\n                      <rect x="12" y="254" width="22" height="24" fill="#1B1917" stroke="#EAE4D7" stroke-width="1"/>\n                      <text x="23" y="271" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="#EAE4D7">A</text>\n\n                      <text x="120" y="271" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="13" font-weight="700" letter-spacing="2.2" fill="#EAE4D7">ONE PENNY</text>\n\n                      <rect x="206" y="254" width="22" height="24" fill="#1B1917" stroke="#EAE4D7" stroke-width="1"/>\n                      <text x="217" y="271" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="#EAE4D7">A</text>\n                    </svg>' }} />
}

function Botanical() {
  return <div className="study-stamp" dangerouslySetInnerHTML={{ __html: '<svg viewBox="0 0 240 292" class="study-stamp" xmlns="http://www.w3.org/2000/svg">\n                      <rect width="240" height="292" fill="#F4EDE0"/>\n                      <rect x="12" y="12" width="216" height="268" fill="none" stroke="#335C67" stroke-width="2"/>\n                      <rect x="18" y="18" width="204" height="256" fill="none" stroke="#335C67" stroke-width="0.8" stroke-dasharray="3 2"/>\n                      <text x="28" y="44" font-family="Playfair Display, Georgia, serif" font-size="22" font-weight="700" fill="#2A2622">5¢</text>\n                      <text x="212" y="40" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" letter-spacing="1.5" fill="#2A2622">HONG KONG</text>\n                      <!-- Architectural Pagoda & Botanical Branch -->\n                      <g transform="translate(24, 52)">\n                        <circle cx="96" cy="92" r="72" fill="#E4F1EE" stroke="#335C67" stroke-width="1.2"/>\n                        <!-- Distant Peak (Scale & Setting) -->\n                        <polygon points="34,132 86,58 134,132" fill="#335C67" opacity="0.28"/>\n                        <!-- Hummingbird in Flight (Movement) -->\n                        <path d="M62 72 Q42 36 82 54 Q102 72 94 98 Q78 90 62 72 Z" fill="#9E2A2B"/>\n                        <line x1="96" y1="64" x2="132" y2="56" stroke="#2A2622" stroke-width="2"/>\n                        <!-- Hibiscus Blossom (Objects & Rhythm) -->\n                        <circle cx="142" cy="54" r="16" fill="#335C67"/>\n                        <circle cx="142" cy="54" r="6" fill="#E09F3E"/>\n                        <!-- Wave Lines -->\n                        <path d="M30 138 Q64 130 98 138 T162 138" stroke="#335C67" stroke-width="2.5" fill="none"/>\n                      </g>\n                      <text x="120" y="264" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1.4" fill="#6E685F">ENGRAVED • WATERLOW &amp; SONS 1903</text>\n                    </svg>' }} />
}

import { useEffect, useState, type ReactNode } from "react"
import { StampFrame } from "@/components/stamp-frame"
import { askSignIn, asStamp, packFinish, type Ground, type Motif, type Perf } from "@/lib/keeps"
import { tx, useLang } from "@/lib/lang"
import { useKeeps } from "@/lib/use-keeps"

type Design = {
  id: string
  to: string
  value: string
  place: string
  ground: Ground
  motif: Motif
  perf: Perf
}

const PRESS_COLORS = {
  cobalt: { bg: "#e7eeea", ink: "#24343a", line: "#335c67" },
  coral: { bg: "#f6ebe4", ink: "#3a2420", line: "#9e2a2b" },
  teal: { bg: "#e4eeea", ink: "#1e3330", line: "#335c67" },
  ochre: { bg: "#f3d7a1", ink: "#3a2a14", line: "#8a6230" },
  indigo: { bg: "#243044", ink: "#f4efe6", line: "#9fd3c7" },
  cream: { bg: "#fbf7ef", ink: "#1c1612", line: "#1c1612" },
  wine: { bg: "#f3e4d8", ink: "#4a1014", line: "#6e1d22" },
  kraft: { bg: "#d7c4a3", ink: "#2c2418", line: "#6b5436" },
  periwinkle: { bg: "#d9d6ea", ink: "#2a2740", line: "#4c4670" },
  botanical: { bg: "#e7f0df", ink: "#243428", line: "#3d5c45" },
  vanilla: { bg: "#f6edd6", ink: "#3a2e16", line: "#8a6230" },
  rosewood: { bg: "#f0d5d2", ink: "#4a2422", line: "#8a3d3a" },
} as const

type PressColor = keyof typeof PRESS_COLORS
type PressEdge = "classic" | "fine" | "scallop" | "straight" | "deckle" | "burnt"
type PressFrame = "double" | "single" | "dotted" | "none" | "ornate" | "oval"
type PressFormat = "portrait" | "landscape" | "square"

const empty = (): Design => ({
  id: "",
  to: "",
  value: "2.20",
  place: "HONG KONG",
  ground: "card",
  motif: "harbour",
  perf: "fine",
})

export function Studio() {
  const { lang } = useLang()
  const { signedIn, stamps, problem, keep } = useKeeps()
  const [design, setDesign] = useState<Design>(empty)
  const [picture, setPicture] = useState("")
  const [pictureNote, setPictureNote] = useState<"type" | "size" | "">("")
  const [press, setPress] = useState({
    color: "cream" as PressColor,
    edge: "classic" as PressEdge,
    frame: "double" as PressFrame,
    material: "cotton",
    format: "portrait" as PressFormat,
    paper: "#fbf7ef",
    ink: "#1c1612",
    cancel: "wave",
    cancelInk: "#540b0e",
    opacity: "65",
    markText: "HONG KONG",
  })
  const look = { bg: press.paper, ink: press.ink, line: press.ink }

  useEffect(() => {
    const open = (event: Event) => {
      const next = asStamp((event as CustomEvent).detail)
      if (!next) return
      setDesign({ ...next, id: "" })
    }
    window.addEventListener("postmark-edit-stamp", open)
    return () => window.removeEventListener("postmark-edit-stamp", open)
  }, [])

  async function onKeep() {
    if (!signedIn) {
      askSignIn()
      return
    }
    await keep({
      ...design,
      id: "",
      ground: press.color === "indigo" ? "ink" : press.color === "coral" || press.color === "wine" || press.color === "ochre" ? "vermilion" : "card",
      perf: press.edge === "straight" ? "none" : "fine",
      picture,
      finish: packFinish({
        bg: look.bg,
        ink: look.ink,
        line: look.line,
        frame: press.frame,
        edge: press.edge,
        material: press.material,
        format: press.format,
        cancel: press.cancel,
        cancelInk: press.cancelInk,
        opacity: press.opacity,
        markText: press.markText,
      }),
    })
  }

  async function download() {
    const landscape = press.format === "landscape"
    const square = press.format === "square"
    const w = square ? 720 : landscape ? 900 : 640
    const h = square ? 720 : landscape ? 640 : 800
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.fillStyle = look.bg
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = look.line
    ctx.lineWidth = press.frame === "none" ? 0 : press.frame === "double" || press.frame === "ornate" ? 6 : 3
    if (press.frame !== "none") {
      if (press.frame === "oval") {
        ctx.beginPath()
        ctx.ellipse(w / 2, h / 2, w * 0.38, h * 0.4, 0, 0, Math.PI * 2)
        ctx.stroke()
      } else {
        ctx.setLineDash(press.frame === "dotted" ? [2, 8] : [])
        ctx.strokeRect(28, 28, w - 56, h - 56)
        if (press.frame === "double" || press.frame === "ornate") ctx.strokeRect(42, 42, w - 84, h - 84)
        ctx.setLineDash([])
      }
    }
    if (picture) {
      const img = new Image()
      img.src = picture
      try {
        await img.decode()
        const iw = w * 0.46
        const ih = h * 0.36
        ctx.drawImage(img, (w - iw) / 2, h * 0.28, iw, ih)
      } catch {
        /* the picture is optional */
      }
    }
    ctx.fillStyle = look.ink
    ctx.font = "64px Georgia, serif"
    ctx.textAlign = "left"
    ctx.fillText(design.value || "—", 52, 110)
    ctx.font = "22px sans-serif"
    ctx.textAlign = "right"
    ctx.fillText((design.place || "—").slice(0, 24), w - 52, 96)
    ctx.font = "40px Georgia, serif"
    ctx.textAlign = "center"
    ctx.fillText((design.to || "For someone").slice(0, 42), w / 2, h - 96)
    ctx.font = "16px sans-serif"
    ctx.fillText(press.material.toUpperCase(), w / 2, h - 62)
    if (press.cancel !== "none") {
      ctx.save()
      ctx.globalAlpha = Number(press.opacity) / 100
      ctx.strokeStyle = press.cancelInk
      ctx.fillStyle = press.cancelInk
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(w * 0.68, h * 0.48, 78, 0, Math.PI * 2)
      if (press.cancel === "round" || press.cancel === "date") ctx.arc(w * 0.68, h * 0.48, 58, 0, Math.PI * 2)
      ctx.stroke()
      if (press.cancel === "wave" || press.cancel === "lines" || press.cancel === "airmail") {
        ctx.beginPath()
        for (let i = 0; i < 4; i += 1) {
          ctx.moveTo(w * 0.28, h * 0.42 + i * 18)
          ctx.lineTo(w * 0.92, h * 0.42 + i * 18)
        }
        ctx.stroke()
      }
      ctx.font = "18px sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(press.markText.slice(0, 22), w * 0.68, h * 0.5)
      ctx.restore()
    }
    const url = canvas.toDataURL("image/png")
    const a = document.createElement("a")
    a.href = url
    a.download = `${(design.to || design.place || "stamp").replace(/[^\w.-]+/g, "-").slice(0, 24) || "stamp"}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  return (
    <section id="studio" className="folio folio-aged">
      <div className="folio-spread">
        <article className="folio-page atelier-scroll">
          <header className="folio-running">
            <span>FOLIO 07 — STAMP SELF-DESIGN</span>
            <span>{tx(lang, "P. 13", "第 13 頁")}</span>
          </header>
          <h2 className="folio-title studio-self-design-title">{tx(lang, "Stamp Self-Design", "Stamp Self-Design")}</h2>
          <form
            className="mt-3 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              void onKeep()
            }}
          >
            <fieldset className="atelier-section">
              <legend>01 / {tx(lang, "Paper & ink", "紙與油墨")}</legend>
              <div className="atelier-fields">
                <Choice
                  label={tx(lang, "Material", "紙料")}
                  value={press.material}
                  onChange={(material) => setPress({ ...press, material })}
                  options={[
                    ["cotton", tx(lang, "Cotton", "棉紙")],
                    ["linen", tx(lang, "Linen", "亞麻")],
                    ["vellum", tx(lang, "Vellum", "仿羊皮")],
                    ["kraft", tx(lang, "Kraft", "牛皮")],
                    ["recycled", tx(lang, "Recycled", "再生")],
                    ["gloss", tx(lang, "Gloss", "光面")],
                    ["parchment", tx(lang, "Parchment", "羊皮紙")],
                    ["watercolour", tx(lang, "Watercolour", "水彩紙")],
                  ]}
                />
                <Choice
                  label={tx(lang, "Colour collection", "配色")}
                  value={press.color}
                  onChange={(color) => {
                    const next = PRESS_COLORS[color as PressColor]
                    setPress({ ...press, color: color as PressColor, paper: next.bg, ink: next.ink })
                  }}
                  options={[
                    ["cobalt", tx(lang, "Blue grey", "藍灰")],
                    ["coral", tx(lang, "Auburn", "赤褐")],
                    ["teal", tx(lang, "Police blue", "警藍")],
                    ["ochre", tx(lang, "Golden ochre", "赭金")],
                    ["indigo", tx(lang, "Midnight", "午夜")],
                    ["periwinkle", tx(lang, "Iris", "鳶尾")],
                    ["botanical", tx(lang, "Botanical", "植物")],
                    ["wine", tx(lang, "French puce", "酒紅")],
                    ["vanilla", tx(lang, "Vanilla", "香草")],
                    ["rosewood", tx(lang, "Dusty rose", "灰玫瑰")],
                    ["cream", tx(lang, "Cream", "奶油")],
                    ["kraft", tx(lang, "Kraft", "牛皮色")],
                  ]}
                />
                <Field label={tx(lang, "Custom paper", "自訂紙色")}>
                  <input type="color" value={press.paper} onChange={(event) => setPress({ ...press, paper: event.target.value })} />
                </Field>
                <Field label={tx(lang, "Custom ink", "自訂油墨")}>
                  <input type="color" value={press.ink} onChange={(event) => setPress({ ...press, ink: event.target.value })} />
                </Field>
              </div>
            </fieldset>
            <fieldset className="atelier-section">
              <legend>02 / {tx(lang, "Frame & illustration", "邊框與圖案")}</legend>
              <div className="atelier-fields">
                <Choice
                  label={tx(lang, "Paper edge", "紙邊")}
                  value={press.edge}
                  onChange={(edge) => setPress({ ...press, edge: edge as PressEdge })}
                  options={[
                    ["classic", tx(lang, "Classic perforation", "齒孔")],
                    ["fine", tx(lang, "Fine perforation", "細齒")],
                    ["scallop", tx(lang, "Large scallops", "大扇齒")],
                    ["straight", tx(lang, "Straight cut", "裁切")],
                    ["deckle", tx(lang, "Deckled paper", "毛邊")],
                    ["burnt", tx(lang, "Aged / burnt edge", "舊邊")],
                  ]}
                />
                <Choice
                  label={tx(lang, "Printed border", "印刷邊框")}
                  value={press.frame}
                  onChange={(frame) => setPress({ ...press, frame: frame as PressFrame })}
                  options={[
                    ["double", tx(lang, "Double line", "雙線")],
                    ["single", tx(lang, "Single line", "單線")],
                    ["ornate", tx(lang, "Decorative corners", "角飾")],
                    ["oval", tx(lang, "Oval vignette", "橢圓")],
                    ["dotted", tx(lang, "Dotted border", "點線")],
                    ["none", tx(lang, "Borderless", "無框")],
                  ]}
                />
                <Choice
                  label={tx(lang, "Illustration", "圖案")}
                  value={design.motif}
                  onChange={(motif) => setDesign({ ...design, motif: motif as Motif })}
                  options={[
                    ["hummingbird", tx(lang, "Hummingbird", "蜂鳥")],
                    ["rose", tx(lang, "Camellia rose", "茶花")],
                    ["harbour", tx(lang, "HK skyline", "港景")],
                    ["ship", tx(lang, "Clipper ship", "帆船")],
                    ["spires", tx(lang, "Twin spires", "雙塔")],
                    ["kangaroo", tx(lang, "Kangaroo", "袋鼠")],
                    ["moon", tx(lang, "Moon & stars", "月亮")],
                    ["mountain", tx(lang, "Mountain", "山")],
                    ["butterfly", tx(lang, "Butterfly", "蝴蝶")],
                    ["leaf", tx(lang, "Botanical leaf", "葉子")],
                    ["sun", tx(lang, "Sunburst", "太陽")],
                    ["envelope", tx(lang, "Air mail", "航空")],
                    ["pen", tx(lang, "Pen", "鋼筆")],
                    ["rings", tx(lang, "Postmark", "郵戳")],
                    ["petals", tx(lang, "Five petals", "五瓣")],
                  ]}
                />
                <Choice
                  label={tx(lang, "Format", "版式")}
                  value={press.format}
                  onChange={(format) => setPress({ ...press, format: format as PressFormat })}
                  options={[
                    ["portrait", tx(lang, "Portrait", "直式")],
                    ["landscape", tx(lang, "Landscape", "橫式")],
                    ["square", tx(lang, "Square", "方")],
                  ]}
                />
                <label className="grid gap-1 font-sans text-xs tracking-wide text-muted uppercase sm:col-span-2">
                  {tx(lang, "Your picture", "自己的圖")}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="font-sans text-xs normal-case tracking-normal"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      event.target.value = ""
                      void readPicture(file).then(
                        (data) => {
                          setPicture(data)
                          setPictureNote("")
                        },
                        (reason: unknown) => setPictureNote(reason === "type" ? "type" : "size"),
                      )
                    }}
                  />
                </label>
                {picture ? (
                  <button type="button" className="font-sans text-xs text-vermilion normal-case underline" onClick={() => setPicture("")}>
                    {tx(lang, "Use the drawn motif instead", "改回線稿")}
                  </button>
                ) : null}
                {pictureNote ? (
                  <p className="font-sans text-xs text-vermilion normal-case">
                    {pictureNote === "type"
                      ? tx(lang, "Use a JPG, PNG, or WebP.", "請用 JPG、PNG 或 WebP。")
                      : tx(lang, "That picture is still too large after shrinking.", "縮小之後仍然太大。")}
                  </p>
                ) : null}
              </div>
            </fieldset>
            <fieldset className="atelier-section">
              <legend>03 / {tx(lang, "Inscription", "文字")}</legend>
              <div className="atelier-fields">
                <Field label={tx(lang, "Issuing territory", "發行地")}>
                  <input value={design.place} maxLength={24} onChange={(event) => setDesign({ ...design, place: event.target.value })} className="h-9 w-full border border-line bg-card px-2" />
                </Field>
                <Field label={tx(lang, "Denomination", "面值")}>
                  <input value={design.value} maxLength={12} onChange={(event) => setDesign({ ...design, value: event.target.value })} className="h-9 w-full border border-line bg-card px-2" />
                </Field>
              </div>
            </fieldset>
            <fieldset className="atelier-section">
              <legend>04 / {tx(lang, "Cancellation mark", "郵戳")}</legend>
              <div className="atelier-fields">
                <Choice
                  label={tx(lang, "Postmark pattern", "戳記")}
                  value={press.cancel}
                  onChange={(cancel) => setPress({ ...press, cancel })}
                  options={[
                    ["wave", tx(lang, "Circle & waves", "圓與波線")],
                    ["round", tx(lang, "Double ring", "雙圈")],
                    ["date", tx(lang, "Date stamp", "日期戳")],
                    ["airmail", tx(lang, "Air mail", "航空")],
                    ["star", tx(lang, "Star seal", "星章")],
                    ["flower", tx(lang, "Floral seal", "花章")],
                    ["lines", tx(lang, "Parallel bars", "平行線")],
                    ["none", tx(lang, "No postmark", "不加戳")],
                  ]}
                />
                <Field label={tx(lang, "Postmark ink", "戳色")}>
                  <input type="color" value={press.cancelInk} onChange={(event) => setPress({ ...press, cancelInk: event.target.value })} />
                </Field>
                <Field label={tx(lang, "Ink opacity", "深淺")}>
                  <input type="range" min={15} max={100} value={press.opacity} onChange={(event) => setPress({ ...press, opacity: event.target.value })} />
                </Field>
                <Field label={tx(lang, "Postmark text", "戳上的字")}>
                  <input value={press.markText} maxLength={22} onChange={(event) => setPress({ ...press, markText: event.target.value })} className="h-9 w-full border border-line bg-card px-2" />
                </Field>
              </div>
            </fieldset>
            <button type="button" className="atelier-reset justify-self-start font-sans text-xs text-vermilion underline" onClick={() => { setDesign(empty()); setPicture(""); setPress({ color: "cream", edge: "classic", frame: "double", material: "cotton", format: "portrait", paper: "#fbf7ef", ink: "#1c1612", cancel: "wave", cancelInk: "#540b0e", opacity: "65", markText: "HONG KONG" }) }}>
              {tx(lang, "Reset design", "重設")} ↺
            </button>
          </form>
        </article>
        <article className="folio-page">
          <header className="folio-running">
            <span>{tx(lang, "Plate proof", "樣張")}</span>
            <span>{tx(lang, "P. 14", "第 14 頁")}</span>
          </header>
          <div className={`proof-stamp mx-auto mt-6 w-full ${press.format === "landscape" ? "max-w-[320px]" : "max-w-[240px]"}`}>
            <div key={`${design.motif}-${press.paper}-${press.edge}`} className="stamp-slam">
              <StampFrame
                ground="card"
                perforated={press.edge === "classic" || press.edge === "fine"}
                className={press.edge === "fine" ? "ink-offset" : undefined}
                style={{ backgroundColor: look.bg }}
                faceClassName={`relative flex flex-col p-4 ${press.format === "landscape" ? "aspect-[5/4]" : press.format === "square" ? "aspect-square" : "aspect-[4/5]"}`}
              >
                <div
                  className="relative flex h-full flex-col"
                  style={{
                    background: look.bg,
                    color: look.ink,
                    border:
                      press.frame === "none"
                        ? "0"
                        : press.frame === "dotted"
                          ? `2px dotted ${look.line}`
                          : press.frame === "double" || press.frame === "ornate"
                            ? `4px double ${look.line}`
                            : `1px solid ${look.line}`,
                    borderRadius: press.frame === "oval" ? "50%" : press.edge === "scallop" ? "18px" : press.edge === "deckle" || press.edge === "burnt" ? "2px 10px 4px 12px" : 0,
                    padding: "1rem",
                  }}
                >
                  <div className="flex items-start justify-between font-display text-2xl">
                    <span>{design.value || "—"}</span>
                    <span className="font-sans text-[10px] tracking-[0.2em] uppercase">{design.place || "—"}</span>
                  </div>
                  <div className="flex flex-1 items-center justify-center py-4">
                    {picture ? <img src={picture} alt="" className="max-h-28 w-full object-contain" /> : <MotifMark motif={design.motif} />}
                  </div>
                  <p className="text-center font-display text-xl leading-tight">{design.to || tx(lang, "For someone", "給某人")}</p>
                  <p className="mt-2 text-center font-sans text-[10px] tracking-[0.16em] uppercase">{press.material}</p>
                  {press.cancel !== "none" ? (
                    <span className={`cancel-mark cancel-${press.cancel}`} style={{ color: press.cancelInk, opacity: Number(press.opacity) / 100 }}>
                      {press.markText}
                    </span>
                  ) : null}
                </div>
              </StampFrame>
            </div>
          </div>
          <div className="proof-actions mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button type="button" className="rounded-full bg-vermilion px-4 py-2 font-sans text-xs font-semibold text-on-vermilion shadow-sm" onClick={() => void onKeep()}>
              {signedIn ? tx(lang, "Keep on this account", "留在這個帳號") : tx(lang, "Sign in to keep it", "登入後才留下")}
            </button>
            <button type="button" onClick={() => void download()} className="rounded-full border border-line bg-card px-3.5 py-2 font-sans text-xs font-semibold text-ink">
              {tx(lang, "Download PNG", "下載 PNG")}
            </button>
          </div>
          {problem ? <p className="mt-3 text-center text-sm text-vermilion">{tx(lang, "Could not save.", "沒有存成。")}</p> : null}
        </article>
      </div>
    </section>
  )
}
function readPicture(file: File | undefined) {
  if (!file) return Promise.reject("type")
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return Promise.reject("type")
  return new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 480 / Math.max(img.width, img.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject("size")
        return
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = canvas.toDataURL("image/jpeg", 0.72)
      URL.revokeObjectURL(url)
      if (!data.startsWith("data:image/jpeg;base64,") || data.length > 280000) reject("size")
      else resolve(data)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject("type")
    }
    img.src = url
  })
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 font-sans text-xs tracking-wide text-muted uppercase">
      {label}
      {children}
    </label>
  )
}

function Choice<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: [T, string][]
}) {
  return (
    <label className="grid gap-1 font-sans text-[11px] text-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-9 w-full border border-line bg-card px-2 font-sans text-sm text-ink"
      >
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function MotifMark({ motif }: { motif: Motif }) {
  return (
    <svg viewBox="0 0 120 80" className="h-24 w-full" aria-hidden="true">
      {motif === "harbour" && (
        <>
          <path d="M8 62 H112 M18 62 V38 H38 V62 M46 62 V26 H72 V62 M80 62 V44 H104 V62" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 34 C40 16 80 16 108 34" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </>
      )}
      {motif === "petals" &&
        [0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="60"
            cy="28"
            rx="8"
            ry="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            transform={`rotate(${deg} 60 42)`}
          />
        ))}
      {motif === "pen" && (
        <path d="M28 64 L78 18 L88 28 L38 74 Z M78 18 L96 10 L90 24" fill="none" stroke="currentColor" strokeWidth="1.5" />
      )}
      {motif === "envelope" && (
        <path d="M16 24 H104 V64 H16 Z M16 24 L60 48 L104 24" fill="none" stroke="currentColor" strokeWidth="1.5" />
      )}
      {motif === "rings" && (
        <>
          <circle cx="60" cy="40" r="26" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="60" cy="40" r="18" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M28 40 H92" stroke="currentColor" strokeWidth="1" />
        </>
      )}
      {motif === "hummingbird" && <path d="M20 48 C40 20 70 28 96 18 C78 36 86 52 70 58 C58 70 36 64 20 48 Z M70 58 L108 70" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {motif === "rose" && <path d="M60 70 V40 M60 40 C48 28 48 16 60 18 C72 16 72 28 60 40 C46 36 40 24 50 20 M60 40 C74 36 80 24 70 20" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {motif === "ship" && <path d="M18 52 H102 L88 64 H32 Z M60 52 V18 L96 46 H60" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {motif === "spires" && <path d="M30 68 L42 16 L54 68 M66 68 L78 22 L90 68" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {motif === "kangaroo" && <path d="M28 58 C40 30 58 28 70 40 C82 28 96 40 88 58 C76 52 64 62 48 58 Z M70 40 L78 18" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {motif === "moon" && (
        <>
          <path d="M70 16 A24 24 0 1 0 70 64 A16 16 0 1 1 70 16" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="34" cy="22" r="1.5" fill="currentColor" />
          <circle cx="26" cy="36" r="1.2" fill="currentColor" />
        </>
      )}
      {motif === "mountain" && <path d="M8 64 L40 24 L58 46 L78 18 L112 64 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {motif === "butterfly" && <path d="M60 20 V64 M60 32 C40 16 22 28 34 42 C22 52 40 64 60 46 C80 64 98 52 86 42 C98 28 80 16 60 32" fill="none" stroke="currentColor" strokeWidth="1.4" />}
      {motif === "leaf" && <path d="M28 64 C28 28 70 12 96 16 C80 40 60 52 28 64 Z M36 58 C52 46 70 32 90 20" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      {motif === "sun" && (
        <>
          <circle cx="60" cy="40" r="12" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M60 14 V22 M60 58 V66 M34 40 H42 M78 40 H86 M42 22 L48 28 M72 52 L78 58 M42 58 L48 52 M72 28 L78 22" stroke="currentColor" strokeWidth="1.4" />
        </>
      )}
    </svg>
  )
}

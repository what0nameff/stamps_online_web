import { tx, useLang } from "@/lib/lang"

export const ISSUED = [
  { src: "/assets/danmark.png", en: "Denmark 1854", zh: "丹麥 1854", line: "4 sk" },
  { src: "/assets/hongkong.png", en: "Hong Kong", zh: "香港", line: "$2.20" },
  { src: "/assets/sverige.png", en: "Sweden 1858", zh: "瑞典 1858", line: "5 öre" },
  { src: "/assets/france.png", en: "France 1849", zh: "法國 1849", line: "20c" },
  { src: "/assets/italia.png", en: "Italy 1863", zh: "意大利 1863", line: "15c" },
  { src: "/assets/airmail.png", en: "Airmail 1926", zh: "航空 1926", line: "15¢" },
] as const

export function IssuedRail() {
  const { lang } = useLang()
  const loop = [...ISSUED, ...ISSUED]

  return (
    <div className="rail-mask">
      <div className="rail-track">
        {loop.map((stamp, index) => (
          <figure key={`${stamp.src}-${index}`} className="w-36 shrink-0 md:w-44">
            <img
              src={stamp.src}
              alt={index < ISSUED.length ? `${stamp.en} postage stamp` : ""}
              width={760}
              height={1140}
              className="stamp-photo"
            />
            <figcaption className="mt-2 flex items-baseline justify-between font-sans text-[10px] tracking-[0.16em] text-muted uppercase">
              <span>{tx(lang, stamp.en, stamp.zh)}</span>
              <span className="tabular-nums">{stamp.line}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

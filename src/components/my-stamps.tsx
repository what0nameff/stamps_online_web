import { useEffect, useState } from "react"
import { MotifMark } from "@/components/studio"
import { StampFrame } from "@/components/stamp-frame"
import { loadKeptPlates, removeKeptPlate, type KeptPlate } from "@/lib/cabinet-fn"
import { askSignIn, readFinish } from "@/lib/keeps"
import { tx, useLang } from "@/lib/lang"
import { useKeeps } from "@/lib/use-keeps"

export function MyStamps() {
  const { lang } = useLang()
  const { signedIn, stamps, diary, diaryNote, problem, canImport, remove, writeDiary, copyFromThisBrowser } = useKeeps()
  const [plates, setPlates] = useState<KeptPlate[]>([])
  const [pin, setPin] = useState("")

  useEffect(() => {
    if (!signedIn) {
      setPlates([])
      return
    }
    let gone = false
    const refresh = () => {
      loadKeptPlates()
        .then((rows) => {
          if (!gone) setPlates(rows)
        })
        .catch(() => {
          if (!gone) setPlates([])
        })
    }
    refresh()
    window.addEventListener("postmark-plates-changed", refresh)
    return () => {
      gone = true
      window.removeEventListener("postmark-plates-changed", refresh)
    }
  }, [signedIn])

  function pinNote() {
    const line = pin.trim()
    if (!line || !signedIn) return
    writeDiary(`${diary ? `${diary}\n` : ""}${line}`.slice(0, 600))
    setPin("")
  }

  const mounted = stamps.length + plates.length

  return (
    <section id="kept" className="folio folio-aged">
      <div className="folio-spread">
        <article className="folio-page kept-page">
          <span className="kept-bow" aria-hidden="true" />
          <span className="kept-tape" aria-hidden="true" />
          <header className="folio-running">
            <span>FOLIO 04 — PERSONAL COLLECTION</span>
            <span>P. 007</span>
          </header>
          <div className="folio-head-row">
            <h2 className="folio-title">{tx(lang, "My Stamps Museum", "My Stamps Museum")}</h2>
            <span className="mounted-pill">{mounted} {tx(lang, "mounted", "已貼上")}</span>
          </div>
          <a className="photo-add" href="#workshop">{tx(lang, "+ Create a photo stamp", "＋ 做一枚相片郵票")}</a>
          {!signedIn ? (
            <p className="folio-lead">
              {tx(lang, "Sign in, then the stamps you keep stay on the account.", "先登入。留下的郵票才會存在這個帳號。")}{" "}
              <button type="button" className="underline" onClick={askSignIn}>{tx(lang, "Sign in", "登入")}</button>
            </p>
          ) : mounted === 0 ? (
            <p className="folio-lead">{tx(lang, "Nothing is mounted yet.", "還沒有貼上的郵票。")}</p>
          ) : (
            <ul className="mount-grid">
              {stamps.map((item) => {
                const look = readFinish(item)
                return (
                <li key={item.id}>
                  <StampFrame ground={item.ground} perforated={look ? look.edge !== "straight" : item.perf === "fine"} style={look ? { backgroundColor: look.bg } : undefined} faceClassName="flex aspect-[4/5] flex-col p-2">
                    <div
                      className="flex h-full flex-col"
                      style={look ? {
                        background: look.bg,
                        color: look.ink,
                        border: look.frame === "none" ? "0" : look.frame === "dotted" ? `2px dotted ${look.line}` : look.frame === "double" ? `3px double ${look.line}` : `1px solid ${look.line}`,
                        borderRadius: look.edge === "scallop" ? "14px" : look.edge === "deckle" ? "2px 8px" : 0,
                        padding: "0.35rem",
                      } : undefined}
                    >
                      <span className="font-display text-sm">{item.value || "—"}</span>
                      <span className="grid flex-1 place-items-center">
                        {item.picture ? <img src={item.picture} alt="" className="max-h-24 w-full object-contain" /> : <MotifMark motif={item.motif} />}
                      </span>
                      <span className="font-sans text-[10px] uppercase">{item.place || "—"}</span>
                    </div>
                  </StampFrame>
                  <button type="button" className="unmount" onClick={() => void remove(item.id)}>{tx(lang, "Unmount", "取下")}</button>
                </li>
                )
              })}
              {plates.map((item) => (
                <li key={item.id}>
                  {item.thumbUrl ? (
                    <span className="mount-photo-wrap">
                      <img src={item.thumbUrl} alt="" referrerPolicy="no-referrer" className="mount-photo" />
                    </span>
                  ) : (
                    <span className="mount-photo-wrap mount-photo grid place-items-center text-xs text-muted">{item.title}</span>
                  )}
                  <button
                    type="button"
                    className="unmount"
                    onClick={() => {
                      void removeKeptPlate({ data: { id: item.id } }).then((rows) => {
                        setPlates(rows)
                        window.dispatchEvent(new Event("postmark-plates-changed"))
                      })
                    }}
                  >
                    {tx(lang, "Unmount", "取下")}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {canImport ? (
            <button type="button" className="photo-add" onClick={() => void copyFromThisBrowser()}>
              {tx(lang, "Copy this browser’s stamps", "抄入這台瀏覽器的郵票")}
            </button>
          ) : null}
          <p className="mount-more">
            <span className="mount-mark" aria-hidden="true" />
            <span>
              <strong>{tx(lang, "Mount more specimens", "再貼幾枚")}</strong>
              {tx(lang, "Add from the", "也可以從")}{" "}
              <a href="#cabinet" className="underline">{tx(lang, "museum", "博物館")}</a>
              {" "}{tx(lang, "or", "或")}{" "}
              <a href="#workshop" className="underline">{tx(lang, "workshop", "工作室")}</a>.
            </span>
          </p>
          {problem ? <p className="text-sm text-vermilion">{tx(lang, "The save failed.", "這次沒有存成。")}</p> : null}
        </article>
        <article className="folio-page folio-page-ruled kept-notes">
          <span className="kept-tape kept-tape-right" aria-hidden="true" />
          <header className="folio-running">
            <span>{tx(lang, "Field notes", "筆記")}</span>
            <span>{tx(lang, "P. 08", "第 8 頁")}</span>
          </header>
          <h2 className="folio-title">{tx(lang, "Stamp Diary", "Stamp Diary")}</h2>
          <form
            className="pin-row"
            onSubmit={(event) => {
              event.preventDefault()
              pinNote()
            }}
          >
            <input
              value={pin}
              maxLength={160}
              disabled={!signedIn}
              onChange={(event) => setPin(event.target.value)}
              placeholder={tx(lang, "Write a stamp memory…", "寫一句和郵票有關的話…")}
            />
            <button type="submit" disabled={!signedIn || pin.trim().length === 0}>{tx(lang, "Pin note", "釘上")}</button>
          </form>
          <label className="diary-sheet diary-ruled">
            <textarea
              value={signedIn ? diary : ""}
              maxLength={600}
              disabled={!signedIn}
              onChange={(event) => writeDiary(event.target.value)}
              rows={12}
              placeholder={signedIn ? tx(lang, "The longer note stays on the account.", "長一點的筆記會留在帳號裡。") : tx(lang, "Sign in to write.", "登入後才寫。")}
            />
          </label>
          <p className="folio-foot">
            <span className="ny-pin" aria-hidden="true">I ♥ NY</span>
            <span>
              {diaryNote === "saving"
                ? tx(lang, "Writing…", "寫入中…")
                : diaryNote === "saved"
                  ? tx(lang, "Saved.", "已存。")
                  : signedIn
                    ? `${diary.length}/600`
                    : tx(lang, "Sign in to keep the note.", "登入後才會留下。")}
            </span>
          </p>
        </article>
      </div>
    </section>
  )
}

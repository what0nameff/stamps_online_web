import { useEffect, useRef, useState } from "react"
import { useCurrentUserState } from "@/lib/auth/use-current-user"
import { readLocalDiary, readLocalStamps, type KeptStamp } from "@/lib/keeps"
import { importKeeps, loadKeeps, removeKept, saveDiary, saveKept } from "@/lib/keeps-fn"

export function useKeeps() {
  const { user, isPending } = useCurrentUserState()
  const signedIn = Boolean(user && !user.isDevFallback)
  const [stamps, setStamps] = useState<KeptStamp[]>([])
  const [diary, setDiary] = useState("")
  const [problem, setProblem] = useState<"schema" | "save" | null>(null)
  const [canImport, setCanImport] = useState(false)
  const [diaryNote, setDiaryNote] = useState<"idle" | "saving" | "saved">("idle")

  useEffect(() => {
    if (isPending || !signedIn) {
      setStamps([])
      setDiary("")
      setCanImport(false)
      return
    }
    let cancel = false
    loadKeeps()
      .then((payload) => {
        if (cancel) return
        setStamps(payload.stamps)
        setDiary(payload.diary)
        setProblem(null)
        const localStamps = readLocalStamps()
        const localDiary = readLocalDiary()
        setCanImport(payload.stamps.length === 0 && payload.diary === "" && (localStamps.length > 0 || localDiary !== ""))
      })
      .catch(() => {
        if (!cancel) setProblem("schema")
      })
    const refresh = () => {
      loadKeeps()
        .then((payload) => {
          setStamps(payload.stamps)
          setDiary(payload.diary)
        })
        .catch(() => setProblem("schema"))
    }
    window.addEventListener("postmark-keeps-changed", refresh)
    return () => {
      cancel = true
      window.removeEventListener("postmark-keeps-changed", refresh)
    }
  }, [isPending, signedIn])

  async function keep(stamp: KeptStamp) {
    setProblem(null)
    try {
      const payload = await saveKept({ data: { ...stamp, id: stamp.id || crypto.randomUUID() } })
      setStamps(payload.stamps)
      setDiary(payload.diary)
      window.dispatchEvent(new Event("postmark-keeps-changed"))
    } catch {
      setProblem("save")
    }
  }

  async function remove(id: string) {
    setProblem(null)
    try {
      const payload = await removeKept({ data: { id } })
      setStamps(payload.stamps)
      setDiary(payload.diary)
      window.dispatchEvent(new Event("postmark-keeps-changed"))
    } catch {
      setProblem("save")
    }
  }

  const diaryTimer = useRef(0)

  function writeDiary(next: string) {
    const body = next.slice(0, 600)
    setDiary(body)
    if (!signedIn) return
    setDiaryNote("saving")
    window.clearTimeout(diaryTimer.current)
    diaryTimer.current = window.setTimeout(() => {
      void saveDiary({ data: { body } })
        .then(() => setDiaryNote("saved"))
        .catch(() => setProblem("save"))
    }, 500)
  }

  async function copyFromThisBrowser() {
    setProblem(null)
    try {
      const payload = await importKeeps({ data: { stamps: readLocalStamps(), diary: readLocalDiary() } })
      setStamps(payload.stamps)
      setDiary(payload.diary)
      setCanImport(false)
      window.dispatchEvent(new Event("postmark-keeps-changed"))
    } catch {
      setProblem("save")
    }
  }

  return { signedIn, isPending, stamps, diary, diaryNote, problem, canImport, keep, remove, writeDiary, copyFromThisBrowser }
}

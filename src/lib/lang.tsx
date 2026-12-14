import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

export type Lang = "en" | "zh"

type LangValue = { lang: Lang; setLang: (lang: Lang) => void }

const LangContext = createContext<LangValue>({ lang: "en", setLang: () => {} })
const KEY = "postmark.lang"

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en")

  // v27: the EN / 中文 switch is hidden and the default language is English,
  // so a previously saved "zh" is not restored; every visit opens in English.
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "zh") localStorage.setItem(KEY, "en")
    } catch {
      /* storage unavailable */
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en"
  }, [lang])

  function setLang(next: Lang) {
    setLangState(next)
    localStorage.setItem(KEY, next)
  }

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}

export function useLang() {
  return useContext(LangContext)
}

export function tx(lang: Lang, en: string, zh: string) {
  return lang === "zh" ? zh : en
}

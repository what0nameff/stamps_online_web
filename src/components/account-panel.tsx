import { useState, type FormEvent, type ReactNode } from "react"
import { authClient } from "@/lib/auth/client"
import { useCurrentUserState } from "@/lib/auth/use-current-user"
import { accountEmail } from "@/lib/keeps"
import { tx, useLang } from "@/lib/lang"

type Mode = "in" | "up"

export function AccountPanel({ onDone }: { onDone: () => void }) {
  const { lang } = useLang()
  const { user } = useCurrentUserState()
  const signedIn = Boolean(user && !user.isDevFallback)
  if (signedIn) return <PasswordForm onDone={onDone} />
  return <SignForm onDone={onDone} />
}

function SignForm({ onDone }: { onDone: () => void }) {
  const { lang } = useLang()
  const [mode, setMode] = useState<Mode>("in")
  const [account, setAccount] = useState("")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [again, setAgain] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError("")
    const email = accountEmail(account)
    if (!email) {
      setError(tx(lang, "Use 3–32 letters or numbers. No spaces, no email address.", "請用 3 到 32 個字母或數字。不要空格，也不要電郵。"))
      return
    }
    if (password.length < 8) {
      setError(tx(lang, "Password needs at least 8 characters.", "密碼至少 8 個字。"))
      return
    }
    if (mode === "up" && password !== again) {
      setError(tx(lang, "The two passwords do not match.", "兩次密碼不一致。"))
      return
    }
    setBusy(true)
    try {
      if (mode === "up") {
        const { error: signUpError } = await authClient.signUp.email({
          email,
          password,
          name: name.trim() || account.trim(),
          callbackURL: "/",
        })
        if (signUpError) {
          setError(signUpError.message || tx(lang, "Could not create the account.", "沒有建成這個帳號。"))
          setBusy(false)
          return
        }
      } else {
        const { error: signInError } = await authClient.signIn.email({
          email,
          password,
          callbackURL: "/",
        })
        if (signInError) {
          setError(signInError.message || tx(lang, "That account or password is wrong.", "帳號或密碼不對。"))
          setBusy(false)
          return
        }
      }
      onDone()
      window.location.assign("/")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : tx(lang, "Could not reach the account service.", "帳號服務沒有回應。"))
      setBusy(false)
    }
  }

  return (
    <div>
      <p className="font-sans text-[10px] font-bold tracking-[0.18em] text-[#335c67] uppercase">Ex-libris bookplate</p>
      <h2 className="mt-1 font-sans text-2xl font-bold text-[#283b49]">{mode === "in" ? "Archivist Sign-In" : "Inscribe a new name"}</h2>
      <p className="mt-1 text-xs leading-relaxed text-[#526570]">
        {tx(lang, "Inscribe your name onto this Stampedia volume. No mail is sent.", "把名字寫進這一冊。不會寄信。")}
      </p>
      <div className="mt-4 flex border border-line">
        <button type="button" aria-pressed={mode === "in"} onClick={() => { setMode("in"); setError("") }} className={`h-11 flex-1 font-sans text-sm ${mode === "in" ? "bg-ink text-paper" : "bg-card"}`}>
          {tx(lang, "Sign in", "登入")}
        </button>
        <button type="button" aria-pressed={mode === "up"} onClick={() => { setMode("up"); setError("") }} className={`h-11 flex-1 font-sans text-sm ${mode === "up" ? "bg-ink text-paper" : "bg-card"}`}>
          {tx(lang, "Register", "註冊")}
        </button>
      </div>
      <form className="mt-4 grid gap-3" onSubmit={submit}>
        {mode === "up" && (
          <Field label={tx(lang, "Name on the stamp", "郵票上的名字")}>
            <input value={name} maxLength={40} onChange={(event) => setName(event.target.value)} className={fieldClass} />
          </Field>
        )}
        <Field label={tx(lang, "Account", "帳號")}>
          <input value={account} autoComplete="username" maxLength={32} required onChange={(event) => setAccount(event.target.value)} className={fieldClass} />
        </Field>
        <Field label={tx(lang, "Password", "密碼")}>
          <input value={password} type="password" autoComplete={mode === "up" ? "new-password" : "current-password"} minLength={8} required onChange={(event) => setPassword(event.target.value)} className={fieldClass} />
        </Field>
        {mode === "up" && (
          <Field label={tx(lang, "Password again", "再輸入密碼")}>
            <input value={again} type="password" autoComplete="new-password" minLength={8} required onChange={(event) => setAgain(event.target.value)} className={fieldClass} />
          </Field>
        )}
        {error ? <p className="text-sm text-vermilion">{error}</p> : null}
        <button type="submit" disabled={busy} className="h-10 rounded-full bg-[#283b49] font-sans text-xs font-semibold text-[#f0f3ef] hover:bg-[#9e2a2b] disabled:opacity-60">
          {busy ? tx(lang, "Working…", "處理中…") : mode === "in" ? tx(lang, "Sign in", "登入") : tx(lang, "Create the account", "建立帳號")}
        </button>
      </form>
    </div>
  )
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const { lang } = useLang()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [again, setAgain] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError("")
    if (next.length < 8) {
      setError(tx(lang, "Password needs at least 8 characters.", "密碼至少 8 個字。"))
      return
    }
    if (next !== again) {
      setError(tx(lang, "The two passwords do not match.", "兩次密碼不一致。"))
      return
    }
    setBusy(true)
    const client = authClient as typeof authClient & {
      changePassword: (input: { newPassword: string; currentPassword: string; revokeOtherSessions?: boolean }) => Promise<{ error?: { message?: string } | null }>
    }
    const { error: changeError } = await client.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    })
    setBusy(false)
    if (changeError) {
      setError(changeError.message || tx(lang, "The current password is wrong.", "現在的密碼不對。"))
      return
    }
    setDone(true)
    window.setTimeout(onDone, 700)
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <p className="font-sans text-xs tracking-[0.22em] text-vermilion uppercase">{tx(lang, "Account", "帳號")}</p>
      <h2 className="font-display text-3xl">{tx(lang, "Change password", "改密碼")}</h2>
      <p className="text-sm text-muted">{tx(lang, "You must know the current password. No letter is sent.", "要知道現在的密碼。不會寄信。")}</p>
      <Field label={tx(lang, "Current password", "現在的密碼")}>
        <input value={current} type="password" autoComplete="current-password" required onChange={(event) => setCurrent(event.target.value)} className={fieldClass} />
      </Field>
      <Field label={tx(lang, "New password", "新密碼")}>
        <input value={next} type="password" autoComplete="new-password" minLength={8} required onChange={(event) => setNext(event.target.value)} className={fieldClass} />
      </Field>
      <Field label={tx(lang, "New password again", "再輸入新密碼")}>
        <input value={again} type="password" autoComplete="new-password" minLength={8} required onChange={(event) => setAgain(event.target.value)} className={fieldClass} />
      </Field>
      {error ? <p className="text-sm text-vermilion">{error}</p> : null}
      {done ? <p className="text-sm">{tx(lang, "Changed.", "已改。")}</p> : null}
      <button type="submit" disabled={busy} className="h-10 rounded-full bg-[#283b49] font-sans text-xs font-semibold text-[#f0f3ef] hover:bg-[#9e2a2b] disabled:opacity-60">
        {busy ? tx(lang, "Working…", "處理中…") : tx(lang, "Change password", "改密碼")}
      </button>
    </form>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 font-sans text-xs tracking-wide text-muted uppercase">
      {label}
      {children}
    </label>
  )
}

const fieldClass = "h-10 rounded-lg border border-[#cdd8d8] bg-[#e5ebe6]/70 px-3 font-sans text-xs text-[#283b49] normal-case outline-none focus:border-[#335c67]"

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LockKeyhole } from 'lucide-react'
import { closeGameSession, openGameSession, request, RequestError } from './api'
import { LightingProvider, LightingTrigger } from './Appearance'
import { LanguageProvider, storeLanguage, useLanguage } from './i18n'
import { languageLabels, type Language } from './copy'
import { createInviteLanguageChoice } from './inviteLanguage'
import './access-gate.css'

interface AccessStatus {
  required: boolean
  authenticated: boolean
  player: string | null
}

type Operation = 'status' | 'login' | 'logout'
interface GameAccess {
  saveScope: string | null
  isActive: () => boolean
  logout?: () => void
}

type GateState =
  | { view: 'pending'; operation: Operation }
  | { view: 'invite'; error?: 'invalid' | 'connection' | 'limited' }
  | { view: 'error'; operation: 'status' | 'logout'; saveScope?: string }
  | ({ view: 'game'; sessionVersion: number; inviteLanguage: Language | null } & GameAccess)

export function AccessGate({ children }: { children: (props: GameAccess) => ReactNode }) {
  const [state, setState] = useState<GateState>({ view: 'pending', operation: 'status' })
  const [languageChoice] = useState(() => createInviteLanguageChoice(() => window.sessionStorage))
  const sessionVersion = useRef(0)
  const current = useRef<AbortController | null>(null)
  const channel = useRef<BroadcastChannel | null>(null)

  const run = useCallback(async function run(operation: Operation, value?: string) {
    current.current?.abort()
    closeGameSession()
    const controller = new AbortController()
    current.current = controller
    const { signal } = controller
    setState({ view: 'pending', operation })
    try {
      const result = await request<AccessStatus>('/auth/' + operation, {
        cache: 'no-store',
        signal,
        method: operation === 'status' ? 'GET' : 'POST',
        ...(operation === 'login' ? {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: value }),
        } : operation === 'logout' && value ? { headers: { 'X-Hutao-Player': value } } : {}),
      })
      if (signal.aborted) return
      if (typeof result.required !== 'boolean' || typeof result.authenticated !== 'boolean' ||
          (result.required && result.authenticated && !result.player)) {
        throw new Error('Invalid access status')
      }
      if (operation !== 'status') channel.current?.postMessage('changed')
      if (result.required && !result.authenticated) {
        setState({ view: 'invite' })
        return
      }
      const saveScope = result.required ? result.player : null
      // A login in another tab replaces this access screen. Discard any
      // unfinished choice here so it can't leak to an unrelated future login.
      const selectedLanguage = languageChoice.consume()
      const inviteLanguage = operation === 'login' && saveScope ? selectedLanguage : null
      if (inviteLanguage && saveScope) storeLanguage(inviteLanguage, saveScope)
      const isActive = openGameSession(saveScope, () => void run('status'))
      setState({
        view: 'game',
        sessionVersion: ++sessionVersion.current,
        inviteLanguage,
        saveScope,
        isActive,
        logout: saveScope ? () => { if (isActive()) void run('logout', saveScope) } : undefined,
      })
    } catch (error) {
      if (signal.aborted) return
      if (operation === 'login') {
        setState({ view: 'invite', error: error instanceof RequestError && error.status === 401 ? 'invalid' : error instanceof RequestError && error.status === 429 ? 'limited' : 'connection' })
      } else if (operation === 'logout' && error instanceof RequestError && error.status === 401) {
        void run('status')
      } else {
        setState({ view: 'error', operation, saveScope: operation === 'logout' ? value : undefined })
      }
    }
  }, [languageChoice])

  useEffect(() => {
    const connection = typeof BroadcastChannel === 'function' ? new BroadcastChannel('hutao-access') : null
    channel.current = connection
    if (connection) connection.onmessage = () => void run('status')
    void run('status')
    return () => {
      connection?.close()
      channel.current = null
      current.current?.abort()
      closeGameSession()
    }
  }, [run])

  if (state.view === 'game') {
    const { isActive, saveScope, logout } = state
    return <LanguageProvider key={state.sessionVersion} isSessionActive={isActive} saveScope={saveScope} inviteLanguage={state.inviteLanguage}>
      <LightingProvider>{children({ isActive, saveScope, logout })}</LightingProvider>
    </LanguageProvider>
  }
  return <LanguageProvider localOnly rememberLocal>
    <LightingProvider><AccessPanel state={state} run={run} selectLanguage={languageChoice.select} /></LightingProvider>
  </LanguageProvider>
}

const invitationCopy = {
  en: {
    title: 'Friends beta', prompt: 'Enter your invitation code to open your save.',
    code: 'Invitation code', enter: 'Enter', invalid: 'That invitation code is invalid or has been revoked.',
    limited: 'Too many attempts. Please wait a minute before trying again.',
    connection: 'Could not reach the access service. Please try again.',
    checking: 'Checking access…', signingIn: 'Opening your save…', signingOut: 'Signing out…',
  },
  zh: {
    title: '好友内测', prompt: '输入你的邀请码，即可打开自己的存档。',
    code: '邀请码', enter: '进入', invalid: '邀请码无效或已被撤销。',
    limited: '尝试次数过多，请等一分钟再试。',
    connection: '暂时无法连接访问服务，请重试。',
    checking: '正在检查访问权限…', signingIn: '正在打开存档…', signingOut: '正在退出…',
  },
}

function AccessPanel({ state, run, selectLanguage }: {
  state: Exclude<GateState, { view: 'game' }>
  run: (operation: Operation, value?: string) => Promise<void>
  selectLanguage: (language: Language) => void
}) {
  const { copy, language, setLanguage } = useLanguage()
  const labels = invitationCopy[language]
  const error = state.view === 'error' ? labels.connection : state.view === 'invite' && state.error ? labels[state.error] : null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code') ?? '').trim()
    if (code) void run('login', code)
  }

  return (
    <main className="access-screen">
      <section className="surface access-card" aria-labelledby="access-heading">
        <div className="access-card-top">
          <span className="access-emblem"><LockKeyhole size={22} aria-hidden="true" /></span>
          <LightingTrigger />
          <button className="language-switch" type="button" aria-label={copy.header.switchLanguage}
            onClick={() => {
              const nextLanguage = language === 'en' ? 'zh' : 'en'
              selectLanguage(nextLanguage)
              setLanguage(nextLanguage)
            }}>
            <span lang="en" className={language === 'en' ? 'language-active' : undefined}>{languageLabels.en}</span>
            <span aria-hidden="true">/</span>
            <span lang="zh-CN" className={language === 'zh' ? 'language-active' : undefined}>{languageLabels.zh}</span>
          </button>
        </div>
        <p className="access-brand">{copy.brand}</p>
        <h1 id="access-heading">{labels.title}</h1>
        {state.view === 'pending' && <p role="status">{state.operation === 'login' ? labels.signingIn : state.operation === 'logout' ? labels.signingOut : labels.checking}</p>}
        {state.view === 'invite' && (
          <form className="access-form" onSubmit={submit}>
            <p>{labels.prompt}</p>
            <label htmlFor="access-code">{labels.code}</label>
            <input id="access-code" name="code" type="password" required maxLength={256} autoFocus
              autoComplete="off" autoCapitalize="none" spellCheck={false}
              aria-invalid={state.error === 'invalid' || undefined} aria-describedby={error ? 'access-error' : undefined} />
            {error && <p className="access-error" id="access-error" role="alert">{error}</p>}
            <button className="primary-button" type="submit">{labels.enter}</button>
          </form>
        )}
        {state.view === 'error' && (
          <>
            <p className="access-error" role="alert">{error}</p>
            <button className="primary-button" type="button" onClick={() => void run(state.operation, state.saveScope)}>{copy.common.retry}</button>
          </>
        )}
      </section>
    </main>
  )
}

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowUp, MessageCircle, Sparkles } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { type ChatEntry, errorMessage, request, sendChat } from './api'
import type { GameControls } from './App'
import { CharacterArt } from './art/CharacterArt'
import { useLanguage } from './i18n'
import Poetry from './Poetry'

export default function Chat({ game }: { game: GameControls }) {
  const { copy, language, number, time } = useLanguage()
  const chat = copy.chat
  const [messages, setMessages] = useState<ChatEntry[]>([])
  const { state } = useLocation()
  const [draft, setDraft] = useState<string>(() => typeof state?.topic === 'string' ? state.topic : '')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<{ cause: unknown } | null>(null)
  const [loading, setLoading] = useState(true)
  const scroll = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const activeSend = useRef<AbortController>()
  const initialLanguage = useRef(language)
  const chatCooldown = game.cooldown('chat')

  useEffect(() => {
    const controller = new AbortController()
    request<ChatEntry[]>('/chat/history', { signal: controller.signal, language: initialLanguage.current })
      .then(history => { if (!controller.signal.aborted) setMessages(history) })
      .catch(cause => { if (!controller.signal.aborted) setError({ cause }) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => {
      controller.abort()
      activeSend.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [messages, sending])

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    const text = draft.trim()
    if (!text || activeSend.current || loading || chatCooldown) return
    const controller = new AbortController()
    activeSend.current = controller
    setError(null)
    setDraft('')
    const optimisticId = 'pending-' + Date.now()
    setMessages(current => [...current, { id: optimisticId, role: 'user', content: text, created_at: new Date().toISOString() }])
    setSending(true)
    try {
      const done = await sendChat(text, controller.signal, language)
      if (controller.signal.aborted) return
      setMessages(current => [...current, { id: done.id, role: 'assistant', content: done.text, created_at: done.created_at }])
      game.accept(done.character, language)
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError({ cause })
        setDraft(current => current || text)
        try {
          const history = await request<ChatEntry[]>('/chat/history', { signal: controller.signal, language })
          if (!controller.signal.aborted) setMessages(history)
        } catch {
          if (!controller.signal.aborted) setMessages(current => current.filter(message => message.id !== optimisticId))
        }
      }
    } finally {
      activeSend.current = undefined
      if (!controller.signal.aborted) {
        setSending(false)
        input.current?.focus()
      }
    }
  }

  function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void submit()
    }
  }

  function avatar() {
    return <span className="avatar chat-avatar"><CharacterArt outfit={game.character?.outfit || 'default'} /></span>
  }

  return (
    <>
      <div className="room-heading"><div><h1>{chat.title}</h1><p>{chat.subtitle}</p></div></div>
      <section className="surface chat-panel" aria-label={chat.conversation}>
        <div className="chat-header">
          {avatar()}
          <div className="chat-identity"><h2>{copy.characterName}</h2><span><i aria-hidden="true" />{chat.online}</span></div>
          <MessageCircle size={21} aria-hidden="true" />
        </div>
        <Poetry />
        <div className="chat-scroll" ref={scroll} role="log" aria-label={chat.history}>
          {!messages.length && !sending && !loading && <div className="chat-welcome"><Sparkles size={28} aria-hidden="true" /><strong>{chat.welcome}</strong><p>{chat.suggestionHint}</p></div>}
          {loading && <div className="chat-welcome" role="status">{chat.loading}</div>}
          {messages.map(message => (
            <div className={'message message-' + message.role} key={message.id}>
              {message.role === 'assistant' && avatar()}
              <div><p>{message.content}</p><time dateTime={message.created_at}>{time(message.created_at)}</time></div>
            </div>
          ))}
          {sending && <div className="message message-assistant">{avatar()}<p role="status" className="thinking-bubble">{chat.thinking}</p></div>}
        </div>
        <div className="chat-composer">
          {error && <p className="inline-error" role="alert">{errorMessage(error.cause, language)}</p>}
          {!messages.length && !loading && <div className="suggestion-row">
            {chat.suggestions.map(suggestion => <button key={suggestion} type="button" onClick={() => { setDraft(suggestion); input.current?.focus() }}>{suggestion}</button>)}
          </div>}
          <form onSubmit={submit} className="composer-form">
            <textarea ref={input} aria-label={chat.input} placeholder={chat.placeholder} value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} rows={2} onKeyDown={submitOnEnter} />
            <button type="submit" className="primary-button send-button" disabled={!draft.trim() || loading || sending || chatCooldown > 0} aria-label={chatCooldown ? chat.cooldown(number(chatCooldown), chatCooldown === 1) : chat.send}>
              {chatCooldown ? copy.common.secondsShort(number(chatCooldown)) : <ArrowUp size={22} />}
            </button>
          </form>
          <small className="composer-hint">{chat.keys}</small>
        </div>
      </section>
    </>
  )
}

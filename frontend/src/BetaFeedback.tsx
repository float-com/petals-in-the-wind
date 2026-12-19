import { type FormEvent, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, MessageSquarePlus, Send, X } from 'lucide-react'
import { version } from '../package.json'
import { post, RequestError } from './api'
import { useLanguage } from './i18n'
import './beta-feedback.css'

const feedbackPages = new Set([
  '/', '/chat', '/games', '/quests', '/story', '/shop', '/wardrobe', '/diary',
  '/outing', '/garden', '/kitchen', '/work', '/album', '/collection',
])
const categories = ['bug', 'idea', 'other'] as const
type Category = typeof categories[number]
const messageLimit = 1000

const wording = {
  zh: {
    title: '内测反馈', version: '好友内测', changes: '在回忆册拼一张梅花诗笺。高等级阿飘会提灯、衔花瓣，好友还可在门前挂双语祝福。',
    category: '反馈类型', options: { bug: '问题', idea: '建议', other: '其他' }, message: '反馈内容',
    placeholder: '例如发生了什么、在哪一步遇到问题，或希望增加什么。',
    privacy: '请勿填写访问码、联系方式或其他个人信息。',
    limited: '10 分钟内最多提交 5 条反馈。内容已保留，请稍后重试。',
    send: '提交反馈', sending: '提交中…', retry: '重试', close: '关闭',
    error: '未能提交反馈，内容已保留，可以重试。', success: '谢谢你的反馈！', receipt: '反馈编号',
  },
  en: {
    title: 'Beta feedback', version: 'Friends beta', changes: 'Make a keepsake in Our memories. Wisp brings a lantern or petals at higher levels. Leave a bilingual wish on the plum branch with friends.',
    category: 'Feedback type', options: { bug: 'Bug', idea: 'Suggestion', other: 'Other' }, message: 'Your feedback',
    placeholder: 'Tell us what happened, how to reproduce it, or what you would like to see.',
    privacy: 'Please leave out access codes, contact details, and other personal information.',
    limited: 'Up to 5 reports per 10 minutes. Your draft is here. Please try again later.',
    send: 'Send feedback', sending: 'Sending…', retry: 'Retry', close: 'Close',
    error: 'Feedback could not be sent. Your draft is still here. You can try again.', success: 'Thanks for your feedback!', receipt: 'Feedback number',
  },
}

export function BetaFeedback({ pathname, onOpen, restoreFocus }: {
  pathname: string
  onOpen: () => void
  restoreFocus: () => void
}) {
  const { language, number } = useLanguage()
  const copy = wording[language]
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const inFlight = useRef(false)
  const lastAttempt = useRef<{ fingerprint: string; requestId: string }>()
  const [page, setPage] = useState('/')
  const [category, setCategory] = useState<Category>('bug')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<'error' | 'limited'>()
  const [receipt, setReceipt] = useState<number | null>(null)
  const trimmedMessage = message.trim()
  const length = [...trimmedMessage].length
  const canSend = length > 0 && length <= messageLimit

  function open() {
    if (!dialog.current) return
    if (!message && !inFlight.current && receipt === null) {
      const path = pathname.replace(/\/$/, '').toLowerCase() || '/'
      setPage(feedbackPages.has(path) ? path : '/')
    }
    dialog.current.showModal()
    onOpen()
  }

  function closed() {
    if (receipt !== null) {
      setReceipt(null)
      setCategory('bug')
    }
    if (trigger.current?.getClientRects().length) trigger.current.focus()
    else restoreFocus()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSend || inFlight.current || receipt !== null) return
    inFlight.current = true
    setSending(true)
    setFailed(undefined)
    const payload = { category, message: trimmedMessage, page, version }
    const fingerprint = JSON.stringify(payload)
    try {
      if (lastAttempt.current?.fingerprint !== fingerprint) {
        const bytes = crypto.getRandomValues(new Uint8Array(16))
        const requestId = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
        lastAttempt.current = { fingerprint, requestId }
      }
      const result = await post<{ id: number }>('/feedback', {
        ...payload,
        request_id: lastAttempt.current.requestId,
      }, language)
      if (!Number.isSafeInteger(result.id) || result.id < 1) throw new Error('Invalid feedback receipt')
      setReceipt(result.id)
      setMessage('')
      lastAttempt.current = undefined
    } catch (error) {
      setFailed(error instanceof RequestError && error.status === 429 ? 'limited' : 'error')
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  return <>
    <button ref={trigger} className="beta-feedback-trigger" type="button" aria-haspopup="dialog"
      aria-controls="beta-feedback" aria-label={copy.title} title={copy.title} onClick={open}>
      <MessageSquarePlus size={17} aria-hidden="true" /><span>{copy.title}</span>
    </button>
    {createPortal(<dialog ref={dialog} id="beta-feedback" className="beta-feedback" aria-labelledby="beta-feedback-title" onClose={closed}>
      <div className="beta-feedback-heading">
        <div>
          <p className="beta-feedback-version">{copy.version} · v{version}</p>
          <h2 id="beta-feedback-title">{copy.title}</h2>
        </div>
        <button className="beta-feedback-close" type="button" aria-label={copy.close} onClick={() => dialog.current?.close()}>
          <X size={21} aria-hidden="true" />
        </button>
      </div>
      <p className="beta-feedback-changes">{copy.changes}</p>
      {receipt !== null ? <div className="beta-feedback-receipt" role="status">
        <CheckCircle2 size={24} aria-hidden="true" />
        <div><strong>{copy.success}</strong><p>{copy.receipt} #{receipt}</p></div>
      </div> : <form className="beta-feedback-form" autoComplete="off" onSubmit={submit}>
        <label htmlFor="beta-feedback-category">{copy.category}</label>
        <select id="beta-feedback-category" value={category} disabled={sending} onChange={event => setCategory(event.target.value as Category)}>
          {categories.map(option => <option key={option} value={option}>{copy.options[option]}</option>)}
        </select>
        <label htmlFor="beta-feedback-message">{copy.message}</label>
        <textarea id="beta-feedback-message" value={message} rows={4} required disabled={sending}
          aria-describedby="beta-feedback-privacy beta-feedback-length" aria-invalid={length > messageLimit || undefined}
          placeholder={copy.placeholder} onChange={event => setMessage(event.target.value)} />
        <div className="beta-feedback-details">
          <p id="beta-feedback-privacy">{copy.privacy}</p>
          <span id="beta-feedback-length" data-over-limit={length > messageLimit}>{number(length)} / {number(messageLimit)}</span>
        </div>
        {failed && <p className="beta-feedback-error" role="alert">{copy[failed]}</p>}
        <button className="beta-feedback-submit primary-button" type="submit" disabled={!canSend || sending}>
          <Send size={16} aria-hidden="true" />
          <span role="status">{sending ? copy.sending : failed ? copy.retry : copy.send}</span>
        </button>
      </form>}
    </dialog>, document.body)}
  </>
}

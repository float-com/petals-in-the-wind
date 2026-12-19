import { useEffect, useRef } from 'react'
import { Check, ChevronDown, MoonStar, Sparkles, X } from 'lucide-react'
import { engineBadge, type Availability, type Engine } from './chatEngine'
import { useLanguage } from './i18n'

const words = {
  zh: {
    title: '选择聊天方式', local: '仅用本地', deepseek: '优先 AI', fallback: '本地接话', close: '关闭',
    localHint: '从本地台词和共同回忆里找一句回答。聊天内容留在这台游戏服务器上。',
    share: '选用 AI 后，游戏服务器会把本次消息、最近至多 8 条聊天、昵称和游戏回忆摘要发送给配置的 DeepSeek 兼容服务。请勿输入私密信息。',
    consent: '选择只在当前标签页的这份存档生效。服务超时或次数用完，会自动改用本地回答。',
    left: '今日剩余', disabled: '服务器未启用 AI。现在可以照常聊天。', fee: '服务商可能向服务器所有者计费，发起请求即使用一次额度。',
    localShort: '本地', fallbackShort: '本地', deepseekShort: 'AI',
  },
  en: {
    title: 'Chat preferences', local: 'Local only', deepseek: 'Prefer AI', fallback: 'Local reply', close: 'Close',
    localHint: 'Replies draw on local lines and shared memories. Conversation stays on the game server.',
    share: 'Choosing AI sends your message, up to eight recent messages, nickname and a summary of game memories to the configured DeepSeek-compatible service. Leave out private details.',
    consent: 'Your choice applies to this save in this tab. If the service times out or reaches its limit, local replies take over.',
    left: 'Left today', disabled: 'AI is off on this server. You can still chat here.', fee: 'The provider may bill the server owner. Each attempt uses one slot.',
    localShort: 'Local', fallbackShort: 'Local', deepseekShort: 'AI',
  },
}

export function EnginePicker({ status, prefer, choose, last, busy, refresh }: {
  status?: Availability; prefer: boolean; choose: (option: boolean) => void
  last?: Engine; busy: boolean; refresh: () => void
}) {
  const { language } = useLanguage()
  const t = words[language]
  const dialog = useRef<HTMLDialogElement>(null)
  const badge = engineBadge(prefer, status, last)
  useEffect(() => {
    const sheet = dialog.current!
    return () => sheet.close()
  }, [])
  function select(next: boolean) {
    choose(next)
    dialog.current?.close()
  }
  return <>
    <button className="engine-badge" data-engine={badge} type="button" aria-haspopup="dialog"
      aria-label={t.title + ' · ' + t[badge]} disabled={busy} onClick={() => { refresh(); dialog.current?.showModal() }}>
      {badge === 'deepseek' ? <Sparkles size={15}/> : <MoonStar size={15}/>}
      <span>{t[badge]}</span><b>{t[(badge + 'Short') as 'localShort' | 'fallbackShort' | 'deepseekShort']}</b><ChevronDown size={13}/>
    </button>
    <dialog className="surface engine-picker" ref={dialog} aria-labelledby="chat-engine-title">
      <header><h2 id="chat-engine-title">{t.title}</h2><button aria-label={t.close} onClick={() => dialog.current?.close()}><X size={20}/></button></header>
      <button className="engine-choice" type="button" data-select="local" aria-pressed={!prefer} onClick={() => select(false)}>
        <strong><MoonStar size={18}/>{t.local}{!prefer && <Check size={19}/>}</strong>
        <span>{t.localHint}</span>
      </button>
      <button className="engine-choice" type="button" data-select="deepseek" aria-pressed={prefer}
        disabled={!status?.available} onClick={() => select(true)}>
        <strong><Sparkles size={18}/>{t.deepseek}{prefer && <Check size={19}/>}</strong>
        <span>{status?.available ? t.share : t.disabled}</span>
      </button>
      {status?.available && <p><strong>{t.left} · {status.remaining} / {status.limit}</strong>　{t.fee}</p>}
      <p>{t.consent}</p>
    </dialog>
  </>
}

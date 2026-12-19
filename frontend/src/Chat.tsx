import { ChatVoice } from './ChatVoice'
import { EnginePicker } from './EnginePicker'
import { poses, type Emotion } from './chatEngine'
import { CharacterArt } from './art/CharacterArt'
import { memo, useState, type KeyboardEvent } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { errorMessage, type ChatEntry, type OutfitId } from './api'
import type { GameControls } from './App'
import { outfitArt } from './expansion'
import { useLanguage } from './i18n'
import Poetry from './Poetry'
import { useConversation } from './useConversation'
import './chat.css'

const words = {
  en: {
    earlier: 'Earlier messages', later: 'More recent messages', latest: 'Latest',
    topics: 'Pick a topic', more: 'Other topics', follow: 'Tell me more',
    next: 'Back to the latest messages to reply',
    themes: [
      ['A travel tale', 'Lantern Rite', 'Pick a topic'],
      ['Wisp', 'I can’t sleep', 'Study together'],
      ['Chenyu Vale', 'Fontaine', 'Mondstadt'],
      ['Plum garden', 'Photo album', 'Your hat'],
      ['Dragonspine', 'Inazuma', 'Natlan'],
      ['Sumeru', 'The Chasm', 'Snezhnaya'],
    ],
  },
  zh: {
    earlier: '更早的消息', later: '之后的消息', latest: '回到最新',
    topics: '挑个话题', more: '换一组话题', follow: '然后呢？',
    next: '回到最新消息继续聊',
    themes: [
      ['旅途见闻', '海灯节', '你来开头'],
      ['阿飘', '我睡不着', '一起自习'],
      ['沉玉谷', '枫丹', '蒙德'],
      ['梅花园', '相册', '你的帽子'],
      ['龙脊雪山', '稻妻', '纳塔'],
      ['须弥', '层岩巨渊', '至冬'],
    ],
  },
}

function Postcard() {
  return <svg className="chat-map" viewBox="0 0 172 96" fill="none" aria-hidden="true" stroke="#713f36" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="88" cy="84" rx="61" ry="5" fill="currentColor" opacity=".15" stroke="none"/>
    <path d="M21 27 64 12 108 24 145 13 151 74 111 85 64 73 16 84Z" fill="#f1c884"/>
    <path d="M64 12 108 24 111 85 64 73Z" fill="#ffe6b5"/>
    <path d="M26 49 40 29 52 42 58 36 63 48M114 51 126 34 141 46" fill="#78a192"/>
    <path d="M35 36 40 29 46 36 41 35 39 38ZM122 40 126 34 134 40" fill="#fff7db"/>
    <path d="M28 70C71 45 102 80 93 56S58 60 75 32" strokeDasharray="3 5" stroke="#a54338"/>
    <path d="M76 36C74 33 65 24 66 19A11 11 0 0 1 88 20Q88 26 76 36Z" fill="#da644c"/>
    <circle cx="77" cy="20" r="4" fill="#fff1b6"/>
    <path d="M133 55C123 40 145 35 143 52 157 42 164 62 148 63 162 77 140 83 138 69 127 86 114 69 128 63 109 61 119 45 133 55Z" fill="#f18a7a"/>
    <circle cx="137" cy="60" r="5" fill="#ffdd82"/>
    <path d="M14 9Q15 17 22 18 15 19 14 26 13 19 6 18 13 16 14 9ZM157 17 159 12 161 17 159 22Z" fill="#f2b348" stroke="#bc762f"/>
  </svg>
}

function Avatar({ outfit, emotion }: { outfit: OutfitId; emotion?: Emotion | null }) {
  if (emotion) return <span className="avatar chat-avatar" data-emotion={emotion} aria-hidden="true">
    <CharacterArt outfit={outfit} pose={poses[emotion]}/>
  </span>
  return <span className="avatar chat-avatar"><img alt="" src={outfitArt[outfit]} decoding="async" /></span>
}

const Bubble = memo(function Bubble({ message, outfit }: { message: ChatEntry; outfit: OutfitId }) {
  const { time, date } = useLanguage()
  return <div className={'message message-' + message.role} data-message={message.id}>
    {message.role === 'assistant' && <Avatar outfit={outfit} emotion={message.emotion}/>}
    <div><p>{message.content}</p><time dateTime={message.created_at} title={date(message.created_at)}>{time(message.created_at)}{message.engine === 'deepseek' && ' · AI'}</time></div>
  </div>
})

function Topics({ cue, choose }: { cue: ChatEntry['cue']; choose: (text: string) => void }) {
  const { language, copy } = useLanguage()
  const ui = words[language]
  const themes = [...ui.themes, copy.chat.suggestions]
  const [page, setPage] = useState(0)
  const options = [...themes[page]]
  if (cue === 'follow') options.splice(0, 1, ui.follow)
  if (cue === 'quiet') return null
  return <div className="chat-prompts" role="group" aria-label={ui.topics}>
    <div className="suggestion-row">
      {options.map(value => <button type="button" key={value} onClick={() => choose(value)} data-follow={value === ui.follow || undefined}>
        {value}
      </button>)}
    </div>
    <button type="button" className="chat-swap" title={ui.more} aria-label={ui.more} onClick={() => setPage((page + 1) % themes.length)}>
      <RefreshCw size={16} aria-hidden="true"/>
    </button>
  </div>
}

export default function Chat({ game }: { game: GameControls }) {
  const { copy, language, number } = useLanguage()
  const { state } = useLocation()
  const ui = words[language]
  const chat = copy.chat
  const {
    engine, draft, setDraft, feed, reading, outbox, error, away, scroll, input, cooldown, read, jump, measure, submit,
  } = useConversation(game, typeof state?.topic === 'string' ? state.topic : '')
  const outfit = game.character?.outfit ?? 'default'
  const busy = !!reading || !!outbox
  const empty = feed.items.length === 0 && !outbox
  const blocked = busy || cooldown > 0 || !draft.trim() || error?.retry === 'latest'

  function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void submit()
    }
  }

  return <>
    <div className="room-heading"><div><h1>{chat.title}</h1><p>{chat.subtitle}</p></div><ChatVoice/></div>
    <section className="surface chat-panel" aria-label={chat.conversation}>
      <div className="chat-header">
        <Avatar outfit={outfit} emotion={outbox ? 'shy' : feed.items.at(-1)?.emotion}/>
        <div className="chat-identity"><h2>{copy.characterName}</h2><span><i aria-hidden="true"/>{chat.online}</span></div>
        <EnginePicker {...engine} busy={busy}/>
        {(away || feed.later) && !empty && <button type="button" className="chat-latest" disabled={busy} onClick={jump}><ArrowDown size={15}/>{ui.latest}</button>
        }
      </div>
      <Poetry fan={game.character?.curios?.carry === 'fan'}/>
      <div className="chat-scroll" ref={scroll} role="log" aria-label={chat.history} onScroll={measure} tabIndex={0}>
        {empty && !busy && !error?.retry && <div className="chat-welcome">
          <Postcard/><strong>{chat.welcome}</strong><p>{chat.suggestionHint}</p>
        </div>}
        {empty && reading && <div className="chat-welcome" role="status">{chat.loading}</div>}
        {feed.earlier && <button className="chat-turn earlier" type="button" disabled={busy} onClick={() => void read('earlier')}>
          <ChevronUp size={15}/>{reading === 'earlier' ? chat.loading : ui.earlier}
        </button>}
        {feed.items.map(message => <Bubble key={message.id} message={message} outfit={outfit}/>)}
        {outbox && <><Bubble message={outbox} outfit={outfit}/>
          <div className="message message-assistant"><Avatar outfit={outfit}/><p role="status" className="thinking-bubble">{chat.thinking}</p></div></>}
        {feed.later && <button className="chat-turn later" type="button" disabled={busy} onClick={() => void read('later')}>
          <ChevronDown size={15}/>{reading === 'later' ? chat.loading : ui.later}
        </button>}
      </div>
      <div className="chat-composer">
        {error && <p className="inline-error" role="alert">{errorMessage(error.cause, language)}{' '}
          {error.retry && <button type="button" onClick={() => void read(error.retry!)}>{copy.common.retry}</button>}</p>}
        {feed.later
          ? <button className="chat-turn" type="button" disabled={busy} onClick={jump}><ArrowDown size={16}/>{ui.next}</button>
          : <>
            <form onSubmit={event => { event.preventDefault(); void submit() }} className="composer-form">
              <textarea ref={input} aria-label={chat.input} placeholder={chat.placeholder} value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} rows={2} onKeyDown={submitOnEnter}/>
              <button type="submit" className="primary-button send-button" disabled={blocked} aria-label={cooldown ? chat.cooldown(number(cooldown), cooldown === 1) : chat.send}>
                {cooldown ? copy.common.secondsShort(number(cooldown)) : <ArrowUp size={22}/>}
              </button>
            </form>
            <div className="chat-under-input">
              {!draft && !busy && !error && feed.items.at(-1)?.cue !== 'quiet'
                ? <Topics cue={feed.items.at(-1)?.cue} choose={value => { setDraft(value); input.current?.focus() }}/>
                : <div className="chat-input-help"><small className="composer-hint">{chat.keys}</small>
                  {!!draft && <small>{number(draft.length)} / {number(500)}</small>}</div>}
            </div>
          </>}
      </div>
    </section>
  </>
}

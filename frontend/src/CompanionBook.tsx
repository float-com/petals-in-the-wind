import { useEffect, useRef, useState, type ComponentType, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRight, Award, BookHeart, Check, ChevronDown, ChevronRight, CloudRain, Feather,
  Flower2, Heart, Images, LockKeyhole, Settings2, X,
} from 'lucide-react'
import { errorMessage, request } from './api'
import type { LifeStatus, Memory } from './companion'
import type { Language } from './copy'
import { useLocalizedData } from './expansion'
import { useLanguage } from './i18n'
import { SoundControls, useSound } from './Sound'
import type { CardPage } from './keepsakeCard'
import './companionBook.css'

const numerals = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ']
const days = [0, 2, 4, 7, 12, 18, 24, 30]
const kinds = [0, 1, 2, 2, 3, 3, 4, 4]
const pictures = ['door', 'market', 'lions', 'rain', 'letter', 'promise', 'hill', 'blossom']
const categories = ['care', 'chat', 'gift', 'cook', 'outing', 'story', 'photo']
const pageNames = ['stages', 'moments', 'card', 'settings'] as const
type Section = typeof pageNames[number]
type Settings = Pick<LifeStatus, 'nickname' | 'autonomy' | 'greetings'>

function bookCopy(language: Language) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  return {
    title: t('我们的回忆', 'Our memories'),
    bond: t('羁绊', 'Our bond'),
    toggle: t('展开回忆册', 'Open scrapbook'),
    fold: t('合上回忆册', 'Close scrapbook'),
    preview: t('重温「雨夜归人」', 'Watch A Rainy Homecoming'),
    tabs: {
      stages: t('羁绊足迹', 'Milestones'),
      moments: t('共同经历', 'Moments'),
      card: t('梅花诗笺', 'Cards'),
      settings: t('陪伴设置', 'Settings'),
    },
    stages: [
      t('初次相遇', 'Our First Hello'), t('渐渐熟悉', 'Familiar Footsteps'),
      t('老朋友', 'Old Friends'), t('心有灵犀', 'In Tune'),
      t('灯火相伴', 'A Light Left On'), t('梅下之约', 'Under the Plum Tree'),
      t('岁岁相逢', 'Year After Year'), t('风中落梅', 'Petals in the Wind'),
    ],
    rewards: [
      t('初见小记', 'A first impression'), t('熟悉的问候', 'A familiar greeting'),
      t('专属称呼与悄悄话', 'A name and a secret'), t('默契的迎接', 'A greeting of our own'),
      t('写给你的第一封信', 'My first letter to you'), t('梅树下的午后', 'An afternoon in bloom'),
      t('藏在袖口的故事', 'The story up my sleeve'), t('特别终章', 'Our epilogue'),
    ],
    counts: (d: string, k: string) => t('相伴 ' + d + ' 天 · ' + k + ' 种经历', d + (d === '1' ? ' day' : ' days') + ' together · ' + k + (k === '1' ? ' activity' : ' activities')),
    dayCount: (d: string) => t('相伴 ' + d + ' 天', d + (d === '1' ? ' day' : ' days') + ' together'),
    needs: t('解锁条件', 'To unlock'),
    note: t('每天一起玩一次，或在房间陪她一分钟，就算相伴一天。无需连续，已点亮的花不会熄灭。',
      'Play together or spend one minute in the room to count a day. Days needn’t be consecutive. Once a flower opens, it stays open.'),
    categories: [t('照顾', 'Care'), t('聊天', 'Chat'), t('送礼', 'Gifts'), t('料理', 'Cooking'), t('散步', 'Outings'), t('剧情', 'Stories'), t('拍照', 'Photos')],
    unlocked: t('已解锁', 'Unlocked'), locked: t('未解锁', 'Locked'),
    reward: t('纪念徽章 · 风中落梅', 'Keepsake · Petals in the Wind'),
    firstGift: t('第一份礼物', 'Your first gift'),
    memoryTypes: {
      gift: t('送给她的礼物', 'A gift for her'), food: t('投喂', 'A treat'), cook: t('亲手做的', 'Homemade'),
      outfit: t('换上新衣', 'Dressing up'), outing: t('一起去过', 'A walk together'), encounter: t('散步奇遇', 'A chance encounter'),
      story: t('主线故事', 'A chapter together'), letter: t('信里的故事', 'Inside the letter'),
      photo: t('镜头里的她', 'A snapshot'), reply: t('回家时的话', 'A homecoming'), milestone: t('纪念日', 'A special date'),
      promise: t('兑现的约定', 'A promise kept'),
    } as Record<string, string>,
    empty: t('等下一次散步、送礼或拍照，这里就会多一段回忆。', 'Our next walk, gift or photo will leave a memory here.'),
    more: t('翻看更多', 'Show more'),
    first: t('最初', 'First'), recent: t('最近', 'Latest'),
    name: t('希望她怎么称呼你？', 'What should she call you?'),
    aliasHelp: t('最多 16 个字符，可以随时清除。成为「老朋友」后，她会在日常问候里叫你的名字。', 'Up to 16 characters. Clear it anytime. She’ll use it in greetings from Old Friends onward.'),
    placeholder: t('填一个你喜欢的昵称', 'Your nickname'),
    clear: t('清除昵称', 'Clear nickname'), save: t('保存设置', 'Save settings'),
    saving: t('正在保存…', 'Saving…'), saved: t('已保存，回到房间即可生效。', 'Saved. You’ll see your changes back in the room.'),
    invalid: t('昵称不能超过 16 个字符。', 'Use at most 16 characters.'),
    autonomy: t('自主生活', 'Life around the room'),
    autonomyHint: t('空闲时，她会自己走动、看书或小睡。', 'Let her wander, read or nap while you’re idle.'),
    greetings: t('回家迎接', 'Welcome me home'),
    greetingHint: t('离开一阵再回来，她会走近你，聊上几句。', 'She’ll greet you when you return after a while.'),
    loading: t('正在翻开回忆册…', 'Opening the scrapbook…'),
  }
}

type Words = ReturnType<typeof bookCopy>

// Each flower opens a complete scene. These pages are independent of the main story rewards.
function keepsakes(language: Language, name: string) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  return [
    [
      t('你第一次走到门前，我正弯腰捡一片花瓣。听见脚步声，就把它藏进了袖子。', 'When you first came to the door, I was picking up a petal. I heard your footsteps and slipped it into my sleeve.'),
      t('为什么藏？万一你是来买花的，我总得有点货。', 'Why hide it? In case you came to buy flowers. I had to have something in stock.'),
      t('后来才知道，你只是来看看我。那片花瓣，就夹在这一页吧。', 'Then I found out you’d just come to see me. I think I’ll leave the petal here, between these pages.'),
    ],
    [
      t('第二回打招呼可比头一回难多了。说「欢迎光临」吧，太客气。说「又是你呀」吧，又怕你转身就走。', 'The second hello is much trickier than the first. “Welcome, dear guest” sounded stiff. “Oh, you again” might have sent you running.'),
      t('我在门口练了半天。等你一出现，嘴巴自己挑了句最短的。', 'I rehearsed at the door for ages. Then you appeared and my mouth picked the shortest one all by itself.'),
      t('「来啦！」', '“You’re here!”'),
    ],
    [
      t('我把「' + name + '」念了三遍。头一遍试试顺不顺口，第二遍听听押不押韵。', 'I said “' + name + '” three times. Once to try the sound of it, twice to find a rhyme.'),
      t('第三遍，你从门外答应了一声。', 'On the third try, you answered from outside.'),
      t('唔，原来名字这么好用。想见你的时候，轻轻一喊就行。', 'Oh, so that’s what a name is for. When I want to see you, all I have to do is call.'),
    ],
    [
      t('屋檐下的雨滴敲了一下窗。你也敲了一下。', 'A drop of rain tapped the window. You tapped once too.'),
      t('我把手藏在背后，在门板上悄悄回了两下。你笑了。', 'Behind my back I tapped the door twice in reply. You smiled.'),
      t('从此以后，就算外头正下着大雨，我也认得出哪一声是你。', 'Ever since then, even in the heaviest rain, I know which sound is yours.'),
    ],
    [
      t('给' + name + '：', 'Dear ' + name + ','),
      t('今晚裁灯芯，剪下来的那一小截，恰好像个问号。我想，它大概也在问，你回来得会不会太晚。', 'I trimmed the wick tonight. The little bit I snipped off looked like a question mark. Maybe it wondered how late you’d be.'),
      t('我告诉它，灯留着就好。走夜路的人，看见远远有扇窗亮着，最后几步就会特别轻快。', 'I told it we’d leave the lamp on. When you see a window glowing at the end of a dark road, those last few steps get lighter.'),
      t('慢慢走呀。灯油管够。', 'Take your time. There’s plenty of oil.'),
      t('——胡桃，写在灯还亮着的时候', 'Hu Tao, by the light of that very lamp'),
    ],
    [
      t('一阵风吹过来，梅枝落了一地的影子。胡桃踮起脚，把一根红线搭在矮枝上。', 'A gust scattered plum shadows at our feet. Hu Tao stood on tiptoe and draped a red thread over a low branch.'),
      t('「咱们约个日子再来？」你问。', '“Shall we pick a day to come back?” you asked.'),
      t('「不用挑日子。哪天你想起这棵树，就来叫我。」', '“No need. Whenever you think of this tree, come and get me.”'),
      t('她把线的另一头系成小小的圈，套在你的指尖。', 'She tied a tiny loop in the other end and slipped it over the tip of your finger.'),
    ],
    [
      t('无妄坡的石阶上，胡桃把袖口翻了过来。里头缝着一只窄得只装得下两根手指的小口袋。', 'On the steps of Wuwang Hill, Hu Tao turned back her cuff. Inside was a pocket barely two fingers wide.'),
      t('「以前我往这里放糖。等人的时候，吃完一颗，就再等一颗。」', '“I used to keep sweets here. When I was waiting for someone, I’d wait for one sweet to melt. Then one more.”'),
      t('「那现在呢？」', '“And now?”'),
      t('她把最后两颗糖摊在掌心里。「现在有人分啦。」', 'She opened her hand to show you two last sweets. “Now I’ve got someone to share with.”'),
    ],
    [
      t('灯下摊着一本旧册子。翻到第一页，那片压得平平整整的花瓣还在。', 'An old scrapbook lies open in the lamplight. On the very first page, a pressed petal is still there.'),
      t('「还记得吗？」她笑着问。你正要开口，一阵风从门缝里溜进来，把册子翻到了最后。', '“Remember?” she asks with a grin. Before you can answer, the wind slips under the door and turns to the very last page.'),
      t('最后一页只写了两个字。「明天」。', 'There’s just one word on it. “Tomorrow.”'),
      t('胡桃把笔往你手里一塞，自己跑去扶窗。窗外的梅花一朵一朵地落了下来。', 'Hu Tao puts the brush in your hand and runs to catch the window. Outside, plum blossoms drift down one by one.'),
      t('「' + name + '，把今天也写进去吧。就写，风起，梅落，我一回头，你还在。」', '“' + name + ', write today down too. Just say the wind rose, the petals fell, and when I turned around, you were still there.”'),
    ],
  ]
}

export function BondEntry({ status }: { status: LifeStatus }) {
  const { language, number } = useLanguage()
  const w = bookCopy(language)
  return <Link to="/diary#memories" className="bond-entry" title={w.title}>
    <span className="bond-mark" aria-hidden="true"><Flower2 size={21}/></span>
    <span className="bond-entry-copy">
      <strong>{w.bond} {numerals[status.stage - 1]} · {w.stages[status.stage - 1]}</strong>
      <span>{w.dayCount(number(status.days))}</span>
    </span>
    <ChevronRight size={16} aria-hidden="true"/>
  </Link>
}

function StagePages({ status, words, selected, select }: {
  status: LifeStatus; words: Words; selected: number; select: (page: number) => void
}) {
  const { language, number } = useLanguage()
  const unlocked = selected < status.stage
  const nickname = status.nickname || (language === 'zh' ? '老朋友' : 'old friend')
  const text = keepsakes(language, nickname)[selected]
  return <div className="bond-pages">
    <div className="bond-path" role="group" aria-label={words.bond}>
      {words.stages.map((label, i) =>
        <button key={i} onClick={() => select(i)} className={i < status.stage ? 'is-open' : ''} aria-pressed={selected === i}
          aria-label={numerals[i] + ' · ' + label + ' · ' + (i < status.stage ? words.unlocked : words.locked)}>
          <span>{i < status.stage ? <Flower2 size={19}/> : <LockKeyhole size={15}/>}<b>{numerals[i]}</b></span>
          <span>{label}</span>
        </button>
      )}
    </div>
    <div className={'bond-spread' + (unlocked ? '' : ' is-locked')} aria-live="polite">
      <img width="1200" height="800" src={'/art/story/' + (unlocked ? pictures[selected] : 'brim') + '.webp'} alt=""/>
      <div className="bond-page">
        <small><Feather size={15}/>{numerals[selected]} · {words.stages[selected]}</small>
        <h3>{words.rewards[selected]}</h3>
        {unlocked ? <>
          {text.map((line, i) => <p key={i}>{line}</p>)}
          {selected === 7 && <strong className="bond-medallion"><Award size={21}/>{words.reward}</strong>}
        </> : <>
          <strong className="bond-needed"><LockKeyhole size={15}/>{words.needs}</strong>
          <p>{words.counts(number(days[selected]), number(kinds[selected]))}</p>
        </>}
      </div>
    </div>
    <div className="bond-categories">
      {categories.map((key, i) => <span key={key} className={status.categories.includes(key) ? 'is-done' : ''}>
        {status.categories.includes(key) && <Check size={13}/>} {words.categories[i]}</span>)}
    </div>
    <p className="bond-note">{words.note}</p>
  </div>
}

function MemoryList({ words }: { words: Words }) {
  const { date, copy, number } = useLanguage()
  const [limit, setLimit] = useState(8)
  const { data, error, refresh } = useLocalizedData<{ memories: Memory[] }>('/life/memories')
  if (error) return <p role="alert" className="inline-error">{error} <button onClick={refresh}>{copy.common.retry}</button></p>
  if (!data) return <p role="status">{words.loading}</p>
  const recent = [...data.memories].sort((a, b) => Date.parse(b.last_at) - Date.parse(a.last_at))
  if (recent.length === 0) return <p className="bond-note">{words.empty}</p>
  const firstGift = recent.filter(m => m.kind === 'gift').sort((a, b) => Date.parse(a.first_at) - Date.parse(b.first_at))[0]
  const memories = firstGift ? [firstGift, ...recent.filter(m => m !== firstGift)] : recent
  return <>
    <ul className="bond-moments">
      {memories.slice(0, limit).map(m => <li key={m.kind + '/' + m.key}>
        <small>{m === firstGift ? <><Heart size={14}/>{words.firstGift}</> : words.memoryTypes[m.kind] ?? words.tabs.moments}</small>
        <h3>{m.label}{m.count > 1 && <span> × {number(m.count)}</span>}</h3>
        <time dateTime={m.first_at}>{m.count > 1 && words.first + ' · '}{date(m.first_at)}</time>
        {m.count > 1 && date(m.first_at) !== date(m.last_at) && <time dateTime={m.last_at}>{words.recent} · {date(m.last_at)}</time>}
      </li>)}
    </ul>
    {limit < memories.length && <button className="secondary-button bond-more" onClick={() => setLimit(limit + 8)}>{words.more}<ChevronDown size={16}/></button>}
  </>
}

function Preferences({ status, words, saved }: { status: LifeStatus; words: Words; saved: (data: LifeStatus) => void }) {
  const { language } = useLanguage()
  const [draft, setDraft] = useState<Settings>({ nickname: status.nickname, autonomy: status.autonomy, greetings: status.greetings })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const length = Array.from(draft.nickname.trim()).length
  const dirty = draft.nickname.trim() !== status.nickname || draft.autonomy !== status.autonomy || draft.greetings !== status.greetings
  function edit(changes: Partial<Settings>) {
    setDraft(d => ({ ...d, ...changes }))
    setNotice('')
    setError('')
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy || length > 16 || !dirty) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const next = await request<LifeStatus>('/life/preferences', {
        method: 'PUT', language, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, nickname: draft.nickname.trim() }),
      })
      setDraft({ nickname: next.nickname, autonomy: next.autonomy, greetings: next.greetings })
      saved(next)
      setNotice(words.saved)
    } catch (cause) {
      setError(errorMessage(cause, language))
    } finally {
      setBusy(false)
    }
  }
  return <form className="bond-prefs" onSubmit={save}>
    <fieldset disabled={busy}>
      <label htmlFor="life-nickname">{words.name}</label>
      <div className="bond-input">
        <input id="life-nickname" type="text" autoComplete="off" aria-describedby="life-hint" aria-invalid={length > 16}
          placeholder={words.placeholder} value={draft.nickname} onChange={e => edit({ nickname: e.target.value })}/>
        {draft.nickname && <button type="button" aria-label={words.clear} title={words.clear} onClick={() => edit({ nickname: '' })}><X size={17}/></button>}
      </div>
      <p className="bond-note" id="life-hint">{words.aliasHelp}</p>
      {(['autonomy', 'greetings'] as const).map(key =>
        <label key={key} className="bond-switch">
          <span>{words[key]}<small>{key === 'autonomy' ? words.autonomyHint : words.greetingHint}</small></span>
          <input type="checkbox" role="switch" checked={draft[key]} name={key} onChange={e => edit({ [key]: e.target.checked })}/>
        </label>
      )}
    </fieldset>
    <SoundControls />
    <div className="bond-submit">
      <button className="primary-button" disabled={!dirty || busy || length > 16}>{busy ? words.saving : words.save}</button>
      {notice && <span role="status">{notice}</span>}
      {(length > 16 || error) && <span role="alert" className="inline-error">{length > 16 ? words.invalid : error}</span>}
    </div>
  </form>
}

function cardPages(status: LifeStatus): CardPage[] {
  const zh = keepsakes('zh', status.nickname || '老朋友')
  const en = keepsakes('en', status.nickname || 'old friend')
  const titles = { zh: bookCopy('zh').stages, en: bookCopy('en').stages }
  return pictures.slice(0, Math.max(0, status.stage)).map((picture, index) => ({
    image: '/art/story/' + picture + '.webp',
    title: { zh: titles.zh[index], en: titles.en[index] },
    lines: zh[index].map((line, i) => ({ zh: line, en: en[index][i] })),
  }))
}

export default function CompanionBook({ Card }: { Card: ComponentType<{ pages: CardPage[]; initialPage: number }> }) {
  const { language, copy, number } = useLanguage()
  const { play } = useSound()
  const words = bookCopy(language)
  const { hash } = useLocation()
  const expanded = hash === '#memories'
  const [section, setSection] = useState<Section>('stages')
  const [page, setPage] = useState<number>()
  const book = useRef<HTMLElement>(null)
  const life = useLocalizedData<LifeStatus>('/life/status')
  const status = life.data
  useEffect(() => {
    if (expanded) book.current?.scrollIntoView({ block: 'start' })
  }, [expanded])
  const icons = [Flower2, BookHeart, Images, Settings2]
  const cardStatus = status ?? life.lastData
  return <section ref={book} id="memories" className="surface companion-book" aria-labelledby="bond-heading">
    <div className="bond-cover">
      <div>
        <h2 id="bond-heading"><BookHeart size={20}/>{words.title}</h2>
        {status && <p>
          <b>{numerals[status.stage - 1]} · {words.stages[status.stage - 1]}</b>
          <span>{words.counts(number(status.days), number(status.categories.length))}</span>
        </p>}
      </div>
      <Link to={expanded ? '/diary' : '/diary#memories'} replace aria-expanded={expanded} className="secondary-button bond-toggle">
        {expanded ? words.fold : words.toggle}{expanded ? <X size={15}/> : <ArrowRight size={15}/>}
      </Link>
    </div>
    {expanded && <div className="bond-book-body">
      <div className="bond-bar">
        <div role="group" aria-label={words.title}>
          {pageNames.map((key, i) => {
            const Icon = icons[i]
            return <button key={key} data-section={key} onClick={() => { if (key !== section) play('page'); setSection(key) }} aria-pressed={section === key}><Icon size={16}/>{words.tabs[key]}</button>
          })}
        </div>
        <Link to="/#rainy-night"><CloudRain size={16}/>{words.preview}</Link>
      </div>
      {life.error && <p role="alert" className="inline-error">{life.error} <button onClick={life.refresh}>{copy.common.retry}</button></p>}
      {section === 'card' && cardStatus ? <Card pages={cardPages(cardStatus)} initialPage={page ?? cardStatus.stage - 1}/>
        : life.error ? null
        : !status ? <p role="status">{words.loading}</p>
        : section === 'stages' ? <StagePages status={status} words={words} selected={page ?? status.stage - 1} select={index => {
          if (index !== (page ?? status.stage - 1)) play('page')
          setPage(index)
        }}/>
        : section === 'moments' ? <MemoryList words={words}/>
        : <Preferences status={status} words={words} saved={life.replace}/>}
    </div>}
  </section>
}

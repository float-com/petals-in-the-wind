import { useState } from 'react'
import { ArrowLeft, BookOpen, Check, LockKeyhole } from 'lucide-react'
import type { GameControls } from './App'
import { storyArt, useLocalizedData, type RewardResult, type StoryCatalog } from './expansion'
import { expansionCopy } from './expansionCopy'
import { useLanguage } from './i18n'
import { useV2 } from './v2'
import type { Character } from './api'
import './album.css'

export default function Story({ game }: { game: GameControls }) {
  const { copy, language, number } = useLanguage()
  const text = expansionCopy[language]
  const story = text.story
  const { data, error, refresh } = useLocalizedData<StoryCatalog>('/story', game.character?.intimacy)
  const [openChapter, setOpenChapter] = useState<number>()
  const [branch, setBranch] = useState<'a' | 'b'>()
  const [revisiting, setRevisiting] = useState(false)
  const paths = useLocalizedData<{ unlocked: number[]; endings: string[]; true_ending: boolean }>('/story/endings', game.character)
  const preset = useV2()
  const ui = preset.albumUI
  const chapterNo = openChapter === 5 ? 5 : 4
  const script = chapterNo === 4 ? preset.story4 : preset.story5
  const offset = (chapterNo - 4) * 2
  // Each path has two opening variants, two exchanges and a shared two-line ending.
  const start = revisiting ? 4 : 0
  const route = branch === 'a' ? 8 : 14
  const exchange = revisiting ? route + 2 : route
  const dialog = script.slice(start, start + 4)
  if (branch) dialog.push(...script.slice(exchange, exchange + 2), ...script.slice(route + 4, route + 6))
  const endingIds = ['4a', '4b', '5a', '5b']
  function open(number?: number, reread = false) {
    setRevisiting(reread)
    setBranch(undefined)
    setOpenChapter(number)
  }
  async function choose(value: 'a' | 'b') {
    const result = await game.mutateWithResult<{ character: Character }>('/story/read', { chapter: chapterNo, branch: value })
    if (result) {
      setBranch(value)
      paths.refresh()
    }
  }
  const chapter = data?.chapters.find(entry => entry.unlocked && entry.chapter === openChapter)

  async function finish(chapterNumber: number) {
    const result = await game.mutateWithResult<RewardResult>('/story/finish', { chapter: chapterNumber })
    if (result) refresh()
  }

  return (
    <>
      <div className="room-heading"><div><h1>{story.title}</h1><p>{story.subtitle}</p></div></div>
      {error && <p className="inline-error" role="alert">{error} <button type="button" onClick={refresh}>{copy.common.retry}</button></p>}
      {!data && !error && <p role="status">{text.loading}</p>}
      {data && chapter && (
        <>
          <button type="button" className="secondary-button story-back" onClick={() => setOpenChapter(undefined)}><ArrowLeft size={16} aria-hidden="true" />{story.back}</button>
          <article className="surface story-reader" aria-labelledby="chapter-title">
            <img className="story-art" src={storyArt[chapter.illustration]} alt="" />
            <div className="story-content">
              <p className="story-chapter-label">{story.chapter(number(chapter.chapter))}</p>
              <h2 id="chapter-title">{chapter.title}</h2>
              <ol className="story-lines">
                {chapter.lines.map(({ speaker, text: line }, index) =>
                  <li key={index} className={speaker === 'you' ? 'story-line-your' : undefined}>
                    <strong>{speaker === 'you' ? story.narrator : copy.characterName}</strong>
                    <p>{line}</p>
                  </li>
                )}
              </ol>
              <div className="story-end">
                {chapter.finished_at
                  ? <span className="completed-tag"><Check size={16} aria-hidden="true" />{story.finished}</span>
                  : <>
                    <span>{story.reward(number(50), number(5))}</span>
                    <button type="button" className="primary-button" disabled={!!game.pending} onClick={() => void finish(chapter.chapter)}>{story.claim}</button>
                  </>}
              </div>
            </div>
          </article>
        </>
      )}
      {paths.error && <button className="secondary-button" onClick={paths.refresh}>{paths.error} · {copy.common.retry}</button>}
      {openChapter === chapterNo && paths.data?.unlocked.includes(chapterNo) && <>
        <button className="secondary-button story-back" disabled={game.pending === '/story/read'} onClick={() => open()}><ArrowLeft size={16}/>{story.back}</button>
        <article className="surface story-reader">
          <img className="story-art" src={chapterNo === 4 ? storyArt.shy : '/assets/hutao/hutao-heart.png'} alt="" />
          <div className="story-content">
            <p className="story-chapter-label">{story.chapter(number(chapterNo))}</p>
            <h2>{ui.chapters[chapterNo - 4]}</h2>
            <ol className="story-lines">
              {dialog.map((line, i) => {
                const you = i < 4 ? i % 2 === (chapterNo === 4 ? 1 : 0) : i === 5
                return <li key={i} className={you ? 'story-line-your' : undefined}><strong>{you ? story.narrator : copy.characterName}</strong>{line}</li>
              })}
            </ol>
            <div className="story-end">
              {branch ? <>
                <span className="completed-tag">{ui.names[offset + Number(branch === 'b')]}</span>
                <button className="secondary-button" onClick={() => open(chapterNo, !revisiting)}>{ui.again}</button>
              </> : (['a', 'b'] as const).map((key, index) =>
                <button key={key} className="primary-button" disabled={!!game.pending} onClick={() => void choose(key)}>
                  {paths.data?.endings.includes(String(chapterNo) + key) && <Check size={15}/>}
                  {ui.choices[offset + index]}
                </button>)}
            </div>
          </div>
        </article>
      </>}
      {data && !openChapter && <div className="feature-grid">
        {data.chapters.map(entry => <article key={entry.chapter} className={'surface feature-card story-card' + (entry.unlocked ? '' : ' story-locked')}>
          <div className="feature-icon">{entry.unlocked ? <BookOpen size={23} aria-hidden="true" /> : <LockKeyhole size={23} aria-hidden="true" />}</div>
          <p className="story-chapter-label">{story.chapter(number(entry.chapter))}</p>
          <h2>{entry.title}</h2>
          {entry.unlocked
            ? <button className="secondary-button" type="button" onClick={() => setOpenChapter(entry.chapter)}>{entry.finished_at ? story.reread : story.read}</button>
            : <p className="feature-description">{story.locked(number(entry.required_intimacy))}</p>}
        </article>)}
        {paths.data && ui.chapters.map((label, index) => {
          const n = index + 4
          const unlocked = paths.data?.unlocked.includes(n)
          const seen = paths.data?.endings.some(key => key.startsWith(String(n)))
          return <article key={n} className={'surface feature-card story-card' + (unlocked ? '' : ' story-locked')}>
            <div className="feature-icon">{unlocked ? <BookOpen size={23}/> : <LockKeyhole size={23}/>}</div>
            <p className="story-chapter-label">{story.chapter(number(n))}</p><h2>{label}</h2>
            {unlocked ? <button className="secondary-button" onClick={() => open(n, seen)}>{seen ? story.reread : story.read}</button>
              : <p className="feature-description">{index ? ui.locked : story.locked(number(100))}</p>}
          </article>
        })}
      </div>}
      {paths.data && <section className="surface ending-wall">
        <h2>{ui.wall}</h2>
        <div>{ui.names.map((label, index) => {
          const unlocked = index === 4 ? paths.data?.true_ending : paths.data?.endings.includes(endingIds[index])
          return <span className={unlocked ? 'revealed' : ''} key={index}>
            {unlocked ? <Check size={15}/> : <LockKeyhole size={15}/>}{unlocked ? label : ui.unknown}
          </span>
        })}</div>
        <p>{paths.data.true_ending ? ui.medal + ' · ' + ui.trueLine : ui.collect}</p>
      </section>}
    </>
  )
}

import type { Shortcut } from './commands'
import { useEffect, useRef, useState } from 'react'
import { BookHeart, Check, ChevronRight, CloudRain, Cookie, Feather, Footprints, Mail, X } from 'lucide-react'
import { errorMessage } from './api'
import { ItemArt } from './art/ItemArt'
import { TripScene } from './art/TripScene'
import type { LifeStatus } from './companion'
import { useLanguage } from './i18n'
import { promiseCopy, promiseKinds, type PromiseKind } from './promiseCopy'
import { useSound } from './Sound'
import './promise.css'

const icons = { cake: Cookie, rain: CloudRain, walk: Footprints, poem: Feather }

export function PromiseScenery({ scene }: { scene?: PromiseKind }) {
  if (!scene) return null
  return <div className={'promise-sketch sketch-' + scene} aria-hidden="true">
    {scene === 'walk' ? <TripScene place="market" /> : scene === 'cake' ? <ItemArt code="plum_cake" /> :
      scene === 'rain' ? <CloudRain strokeWidth={1.5} /> : <Feather strokeWidth={1.5} />}
  </div>
}

type Props = {
  shortcut?: Shortcut
  status: LifeStatus
  makePromise: (kind: PromiseKind) => Promise<void>
}

export function PromisePanel({ status, makePromise, shortcut }: Props) {
  const { language, date } = useLanguage()
  const { play } = useSound()
  const dialog = useRef<HTMLDialogElement>(null)
  const [choice, setChoice] = useState<PromiseKind>()
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<unknown>()
  const words = promiseCopy(language)
  const pending = status.promise?.kind
  const selected = pending ?? choice
  const last = status.memories.find(item => item.kind === 'promise')
  const Mark = pending ? icons[pending] : Mail

  useEffect(() => {
    if (shortcut?.id === 'promise' && shortcut.take()) dialog.current?.showModal()
  }, [shortcut])

  async function confirm() {
    if (pending || !choice || saving) return
    setSaving(true)
    setFailure(undefined)
    try {
      await makePromise(choice)
      setChoice(undefined)
      play('page')
    } catch (error) {
      setFailure(error)
    } finally {
      setSaving(false)
    }
  }

  return <>
    <button type="button" className="promise-entry" data-life-control aria-haspopup="dialog"
      onClick={() => { play('page'); dialog.current?.showModal() }}>
      <span className="promise-mark"><Mark size={19} aria-hidden="true" /></span>
      <span><strong>{words.title}</strong> · {pending ? words.choices[pending] : words.open}</span>
      <ChevronRight size={16} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="promise-sheet" aria-labelledby="promise-heading" data-life-control>
      <header>
        <h2 id="promise-heading"><Mail size={21} aria-hidden="true" />{words.title}</h2>
        <button type="button" aria-label={words.close} onClick={() => dialog.current?.close()}><X size={19} /></button>
      </header>
      {pending ? <p className="promise-signed" role="status">
        <Check size={17} aria-hidden="true" />{words.pending} · {words.choices[pending]}
      </p> : <>
        <p>{words.question}</p>
        <div className="promise-choices" role="group" aria-label={words.question}>
          {promiseKinds.map(kind => {
            const Icon = icons[kind]
            return <button key={kind} type="button" aria-pressed={choice === kind} disabled={saving}
              onClick={() => { setChoice(kind); setFailure(undefined) }}>
              <Icon size={19} aria-hidden="true" />{words.choices[kind]}
            </button>
          })}
        </div>
      </>}
      {selected && <blockquote aria-live="polite">{words.replies[selected]}</blockquote>}
      <p className="promise-hint">{status.greetings ? words.hint : words.quiet}</p>
      {last && <p className="promise-last"><BookHeart size={16} aria-hidden="true" />
        {words.kept} · {last.label} · {date(last.last_at)}</p>}
      {!pending && <>
        {!!failure && <p role="alert" className="inline-error">{errorMessage(failure, language)}</p>}
        <button type="button" className="primary-button" disabled={!choice || saving} onClick={() => void confirm()}>
          {saving ? words.saving : failure ? words.retry : words.confirm}
        </button>
      </>}
    </dialog>
  </>
}

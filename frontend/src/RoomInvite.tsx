import { useEffect, useRef, useState } from 'react'
import { Feather, Flower2, Hand, X } from 'lucide-react'
import { useLanguage } from './i18n'
import { inviteAnswer, inviteWords, type Invitation } from './roomInvites'
import { useSound } from './Sound'
import './room-invite.css'

function PetalSprig({ color }: { color: number }) {
  return <svg viewBox="0 0 44 36" width="42" aria-hidden="true" stroke="#734234" strokeWidth="1.6" strokeLinejoin="round">
    <path fill="#91ae88" d="M4 32Q19 29 28 10M14 28Q11 17 3 19Q7 28 14 28M19 24Q32 22 39 29Q28 32 19 24Z"/>
    <path fill={['#ffa8ad', '#fffdee', '#85415a'][color]} d="M24 7C30 -1 38 6 34 12C45 15 38 26 31 22C31 31 17 31 19 22C9 26 4 13 15 12C10 3 21 0 24 7Z"/>
    <circle cx="24" cy="15" r="4" fill="#ffd585"/>
  </svg>
}

export function RoomInvite({ kind, finish }: { kind: Invitation; finish: () => void }) {
  const { language } = useLanguage()
  const { play } = useSound()
  const t = inviteWords[language]
  const scene = t[kind]
  const Icon = { hands: Hand, verse: Feather, flowers: Flower2 }[kind]
  const [hand] = useState(() => Math.floor(Math.random() * 3))
  const [choice, setChoice] = useState<number>()
  const dialog = useRef<HTMLDialogElement>(null)
  const done = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (choice !== undefined) done.current?.focus() }, [choice])
  return <>
    <button type="button" className="room-invite" aria-haspopup="dialog" data-life-control data-invite={kind}
      onClick={() => { play('page'); dialog.current?.showModal() }}>
      <Icon size={17} aria-hidden="true"/>{scene.title}
    </button>
    <dialog ref={dialog} aria-labelledby="invite-title" className="surface room-invite-card" data-life-control onClose={finish}>
      <header>
        <Icon size={21} aria-hidden="true"/>
        <h2 id="invite-title">{scene.title}</h2>
        <button type="button" aria-label={t.close} onClick={() => dialog.current?.close()}><X size={19}/></button>
      </header>
      {choice === undefined ? <>
        <p>{scene.prompt}</p>
        <div className={'invite-options invite-' + kind}>{scene.choices.map((name, i) =>
          <button type="button" className="secondary-button" key={i} onClick={() => { play('pet'); setChoice(i) }}>
            {kind === 'flowers' && <PetalSprig color={i}/>}{name}
          </button>)}</div>
      </> : <div className="invite-outcome">
        {kind === 'flowers' && <PetalSprig color={choice}/>}
        <strong>{scene.choices[choice]}</strong>
        <p role="status">{kind === 'hands' && t.played + scene.choices[hand] + (language === 'zh' ? '。' : '. ')}
          {scene.replies[inviteAnswer(kind, choice, hand)]}</p>
        <button type="button" ref={done} className="primary-button" onClick={() => dialog.current?.close()}>{t.done}</button>
      </div>}
    </dialog>
  </>
}

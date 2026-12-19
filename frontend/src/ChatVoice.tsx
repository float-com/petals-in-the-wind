import { useRef, useState } from 'react'
import { AudioLines, Music2, Square, X } from 'lucide-react'
import { useLanguage } from './i18n'
import { SoundControls, useSound } from './Sound'

export function ChatVoice() {
  const { language } = useLanguage()
  const { mixer, voice, speaking } = useSound()
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const zh = language === 'zh'
  const title = zh ? '聊天语音' : 'Chat voice'
  const playing = speaking !== 'idle'
  const label = !playing ? title : speaking === 'fallback' ? (zh ? '停止备用拟声' : 'Stop chimes') :
    speaking === 'waiting' ? (zh ? '取消语音' : 'Cancel') : (zh ? '停止播放' : 'Stop audio')
  const Icon = playing ? Square : voice === 'chime' ? Music2 : AudioLines
  return <>
    <button type="button" className="voice-trigger" data-speaking={speaking} data-mode={voice}
      title={label} aria-label={label} aria-haspopup={playing ? undefined : 'dialog'}
      onClick={() => {
        if (playing) mixer.speech.stop()
        else { setOpen(true); dialog.current?.showModal() }
      }}><Icon size={17}/><span>{label}</span></button>
    <dialog className="surface voice-device" aria-labelledby="voice-title" ref={dialog} onClose={() => setOpen(false)}>
      <header><h2 id="voice-title">{zh ? '声音与语音' : 'Sound and voice'}</h2>
        <button type="button" aria-label={zh ? '关闭' : 'Close'} onClick={() => dialog.current?.close()}><X size={20}/></button>
      </header>
      {open && <SoundControls/>}
    </dialog>
  </>
}

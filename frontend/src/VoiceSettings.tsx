import { useEffect, useState } from 'react'
import { Check, Music2, Radio, Square, VolumeX } from 'lucide-react'
import { request } from './api'
import { useLanguage } from './i18n'
import type { Speaking, VoiceMode } from './voiceQueue'
import type { Availability } from './chatEngine'

const copy = {
  zh: {
    title: '聊天语音', off: '关闭', chime: '轻音拟声', server: '服务端语音', stop: '停止播放',
    hint: '轻音拟声会用几声小铃音回应语气，完全在本机生成。开启任一语音会打开声音，在这个标签页为本档的新回复播放。',
    share: '选择服务端语音后，服务器会将新回复的文字发给配置的语音服务，并在本地缓存音频。服务商可能向服务器所有者收费。合成失败时改用轻音拟声。',
    missing: '服务器未启用语音服务。', remaining: '今日还可合成', fallback: '服务暂不可用，正在播放轻音拟声。',
  },
  en: {
    title: 'Chat voice', off: 'Off', chime: 'Chimes', server: 'Server voice', stop: 'Stop audio',
    hint: 'Chimes match the mood with notes made on this device. Choosing a voice turns sound on for new replies to this save in this tab.',
    share: 'Server voice sends new reply text to the configured speech provider and caches audio on the game server. The provider may bill the operator. Chimes play if speech fails.',
    missing: 'Server voice is unavailable.', remaining: 'New clips left today', fallback: 'Voice unavailable. Playing chimes.',
  },
}

export function VoiceSettings({ mode, state, choose, stop, disabled }: {
  mode: VoiceMode; state: Speaking; choose: (value: VoiceMode, gesture: Event) => void
  stop: () => void; disabled: boolean
}) {
  const { language } = useLanguage()
  const t = copy[language]
  const [status, setStatus] = useState<Availability>()
  useEffect(() => {
    const controller = new AbortController()
    void request<Availability>('/voice', { language, signal: controller.signal })
      .then(setStatus).catch(() => {})
    return () => controller.abort()
  }, [language])
  return <div className="voice-options" role="group" aria-label={t.title}>
    <div><strong>{t.title}</strong>
      {state !== 'idle' && <button type="button" className="voice-stop" onClick={stop}><Square size={13}/>{t.stop}</button>}
    </div>
    <div className="voice-buttons">{(['off', 'chime', 'server'] as const).map(value => {
      const Icon = mode === value ? Check : value === 'off' ? VolumeX : value === 'chime' ? Music2 : Radio
      return <button key={value} type="button" data-choice={value} aria-pressed={mode === value}
        disabled={value !== 'off' && (disabled || value === 'server' && !status?.available)}
        onClick={event => choose(value, event.nativeEvent)}>
        <Icon size={16}/>{t[value]}
      </button>
    })}</div>
    <p className="bond-note">{t.hint}</p>
    <p className="bond-note">{status?.available ? <>{t.share} <strong>{t.remaining} · {status.remaining} / {status.limit}</strong></> : t.missing}</p>
    {state === 'fallback' && <p role="status">{t.fallback}</p>}
  </div>
}

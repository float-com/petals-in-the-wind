import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { voiceChoice, type VoiceMode, type Speaking } from './voiceQueue'
import { VoiceSettings } from './VoiceSettings'
import { Volume2, VolumeX } from 'lucide-react'
import { useLanguage } from './i18n'
import { createSoundscape, readSound, soundText, storeSound, type SoundSettings } from './soundscape'
import './sound.css'

type Mixer = ReturnType<typeof createSoundscape>
const SoundContext = createContext<{
  mixer: Mixer
  play: Mixer['play']
  settings: SoundSettings
  voice: VoiceMode
  speaking: Speaking
  chooseVoice: (value: VoiceMode, gesture: Event) => void
  reduced: boolean
  failed: boolean
  change: (next: SoundSettings, gesture?: Event) => void
} | null>(null)

export function useSound() {
  const value = useContext(SoundContext)
  if (!value) throw new Error('Missing sound provider')
  return value
}

export function SoundProvider({ scope, children }: { scope: string | null; children: ReactNode }) {
  const [settings, setSettings] = useState(() => readSound(scope))
  const [reduced, setReduced] = useState(false)
  const [failed, setFailed] = useState(false)
  const [voice, setVoice] = useState<VoiceMode>(() => voiceChoice(scope))
  const [speaking, setSpeaking] = useState<Speaking>('idle')
  const [mixer] = useState(() => createSoundscape(settings, () => setFailed(true), setSpeaking))

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    function syncMotion() {
      setReduced(motion.matches)
      mixer.reduce(motion.matches)
    }
    function visibility() { mixer.visibility(document.hidden) }
    function leave() { mixer.visibility(true) }
    syncMotion()
    visibility()
    motion.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', visibility)
    // A saved "on" preference still requires a real gesture after navigation.
    window.addEventListener('pointerup', mixer.activate, true)
    window.addEventListener('keydown', mixer.activate, true)
    return () => {
      motion.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', visibility)
      window.removeEventListener('pointerup', mixer.activate, true)
      window.removeEventListener('keydown', mixer.activate, true)
      mixer.close()
    }
  }, [mixer])

  function change(next: SoundSettings, gesture?: Event) {
    if (!next.enabled || !next.volume) setVoice(voiceChoice(scope, 'off'))
    setSettings(next)
    storeSound(scope, next)
    mixer.configure(next)
    if (gesture) {
      setFailed(false)
      if (next.enabled) {
        mixer.activate(gesture)
        mixer.play('tea')
      }
    }
  }
  function chooseVoice(value: VoiceMode, gesture: Event) {
    mixer.speech.stop()
    setVoice(voiceChoice(scope, value))
    if (value === 'off') return
    change({ enabled: true, volume: settings.volume || 35 })
    setFailed(false)
    mixer.activate(gesture)
    if (value === 'chime') mixer.speech.speak({ text: '♪', emotion: 'happy' })
  }
  return <SoundContext.Provider value={{ mixer, play: mixer.play, settings, reduced, failed, change, voice, speaking, chooseVoice }}>
    {children}
  </SoundContext.Provider>
}

export function SoundControls({ compact = false }: { compact?: boolean }) {
  const { language } = useLanguage()
  const { settings, failed, reduced, change, voice, speaking, chooseVoice, mixer } = useSound()
  const words = soundText[language]
  const { enabled, volume } = settings
  const unsupported = typeof AudioContext === 'undefined'
  const Icon = enabled && volume && !failed && !unsupported ? Volume2 : VolumeX
  const label = failed || unsupported ? words.unavailable : enabled ? words.off : words.on
  return <div className={'sound-controls ' + (compact ? 'sound-compact' : 'sound-settings')}>
    <button type="button" role="switch" className="sound-toggle" disabled={unsupported}
      aria-checked={enabled && !unsupported} aria-label={words.switch} title={label}
      onClick={event => change({ enabled: !enabled, volume }, event.nativeEvent)}>
      <Icon size={17} aria-hidden="true" />
      <span>{words.switch}</span>
    </button>
    <label className="sound-level">
      <span>{words.volume}</span>
      <input type="range" min="0" max="100" value={volume} disabled={unsupported}
        aria-label={words.volume} aria-valuetext={volume + '%'} title={words.volume + ' · ' + volume + '%'}
        onChange={event => change({ ...settings, volume: event.target.valueAsNumber })} />
      <span>{volume}%</span>
    </label>
    {!compact && <p className="bond-note" role="status">
      {failed || unsupported ? words.unavailable : words.hint + (reduced ? ' ' + words.reduced : '')}
    </p>}
    {!compact && <VoiceSettings mode={voice} state={speaking} choose={chooseVoice} stop={mixer.speech.stop} disabled={unsupported}/>}
  </div>
}

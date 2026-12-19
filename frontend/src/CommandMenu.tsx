import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Camera, Cookie, Mail, Music2, Search, Shirt, SunMoon, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useLighting } from './Appearance'
import { findCommands, nextCommand, type ActionId, type Shortcut } from './commands'
import { useLanguage } from './i18n'
import { requestId } from './requestId'
import './commandMenu.css'

const icons = { feed: Cookie, wardrobe: Shirt, rhythm: Music2, study: BookOpen, promise: Mail, camera: Camera, light: SunMoon }

export function useCommandMenu(hideMenu: () => void, restoreMenu: () => void) {
  const [open, setOpen] = useState(false)
  const [task, setTask] = useState<Shortcut>()
  const { show } = useLighting()
  const location = useLocation()
  const navigate = useNavigate()
  const origin = useRef<HTMLElement>()

  function launch() {
    if (document.querySelector('dialog[open]')) return
    origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    hideMenu()
    setOpen(true)
  }
  useEffect(() => {
    if (open) return
    function handle(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.repeat ||
        event.isComposing || event.defaultPrevented || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      launch()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })

  const shortcut = task && task.token === location.state?.shortcut ? task : undefined
  useEffect(() => {
    if (task && !shortcut) setTask(undefined)
  }, [task, shortcut])

  function close() {
    setOpen(false)
    if (origin.current?.getClientRects().length) origin.current.focus({ preventScroll: true })
    else restoreMenu()
  }

  function run(id: ActionId) {
    setOpen(false)
    if (id === 'light') return show()
    if (id === 'wardrobe') {
      navigate('/wardrobe')
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    // A history entry is insufficient by itself. Only this mounted save can
    // consume the matching in-memory request, even across a lazy route load.
    let taken = false
    const token = requestId()
    setTask({ token, id, take() {
      if (taken) return false
      taken = true
      setTask(undefined)
      return true
    } })
    const destination = id === 'rhythm' ? '/games' : '/'
    navigate(destination, { replace: location.pathname === destination, state: { shortcut: token } })
  }

  return { launch, shortcut, menu: open ? <CommandMenu run={run} close={close}/> : null }
}

function CommandMenu({ run, close }: { run: (id: ActionId) => void; close: () => void }) {
  const { language, copy } = useLanguage()
  const zh = language === 'zh'
  const sheet = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [input, setInput] = useState('')
  const [index, setIndex] = useState(0)
  const matches = findCommands(input)
  const selected = matches[index]

  function dismiss() {
    sheet.current?.close()
    close()
  }

  useLayoutEffect(() => {
    const dialog = sheet.current!
    dialog.showModal()
    if (!matchMedia('(pointer: coarse)').matches) search.current?.focus()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    if (selected) document.getElementById('option-' + selected.id)?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  return <dialog ref={sheet} className="quick-dialog surface" aria-labelledby="quick-title"
    onCancel={e => { e.preventDefault(); dismiss() }} onClick={e => { if (e.target === e.currentTarget) dismiss() }}
    onKeyDown={e => {
      if (e.nativeEvent.isComposing) return
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault()
        if (!e.repeat) dismiss()
      }
    }}>
    <div>
      <header>
        <h2 id="quick-title">{zh ? '快捷指令' : 'Quick commands'}</h2>
        <kbd>Ctrl K</kbd>
        <button type="button" aria-label={copy.common.dismiss} onClick={dismiss}><X size={19}/></button>
      </header>
      <div className="quick-field">
        <Search size={18} aria-hidden="true"/>
        <input ref={search} type="search" autoComplete="off" maxLength={60} role="combobox" aria-expanded="true"
          aria-controls="quick-options" aria-autocomplete="list" aria-label={zh ? '搜索指令' : 'Search commands'}
          aria-activedescendant={selected ? 'option-' + selected.id : undefined}
          placeholder={zh ? '搜索喂食、灯光、自习…' : 'Find food, light, study…'}
          value={input} onChange={e => { setInput(e.target.value); setIndex(0) }}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setIndex(i => nextCommand(i, e.key === 'ArrowDown' ? 1 : -1, matches.length))
            }
            if (e.key === 'Enter' && selected && !e.repeat) {
              e.preventDefault()
              run(selected.id)
            }
          }}/>
      </div>
      <div id="quick-options" role="listbox" aria-labelledby="quick-title">
        {matches.map((item, i) => {
          const Icon = icons[item.id]
          return <button role="option" type="button" id={'option-' + item.id} key={item.id} data-command={item.id}
            aria-selected={index === i} tabIndex={-1} onClick={() => run(item.id)}>
            <span><Icon size={20} aria-hidden="true"/></span>
            <span><b>{item[language]}</b><small>{item.detail[zh ? 0 : 1]}</small></span>
            <ArrowRight aria-hidden="true" size={17}/>
          </button>
        })}
      </div>
      {!matches.length && <p role="status">{zh ? '没有找到指令，试试别的词。' : 'No commands found. Try another word.'}</p>}
    </div>
  </dialog>
}

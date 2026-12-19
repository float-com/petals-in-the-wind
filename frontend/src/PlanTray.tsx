import { useState } from 'react'
import { BookmarkPlus, Check, Layers, Pencil, Sparkles } from 'lucide-react'
import type { useRoomFurniture } from './RoomFurniture'
import type { Plan } from './expansion'
import { useLanguage } from './i18n'
import './plans.css'

type Operation = 'save' | 'rename' | 'apply'
interface Props {
  kind: 'room' | 'look'
  plans: (Omit<Plan, 'count'> & { count?: number })[]
  describe?: (slot: number) => string
  saveBlocked?: boolean
  pending: boolean
  submit: (action: Operation, slot: number, revision: number, name?: string) => Promise<boolean>
}

export function PlanTray({ layout }: { layout: ReturnType<typeof useRoomFurniture> }) {
  return <PresetShelf kind="room" plans={layout.presets} pending={!!layout.pending || !!layout.retry} submit={layout.plan}/>
}

export function PresetShelf({ kind, plans, pending, submit, describe, saveBlocked }: Props) {
  const { language } = useLanguage()
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const room = kind === 'room'
  const title = room ? t('装修方案', 'Room plans') : t('我的穿搭', 'Saved looks')
  const [draft, edit] = useState<{ slot: number; op: 'save' | 'rename'; name: string; revision: number }>()
  const [note, announce] = useState('')
  const blockDraft = pending || (draft?.op === 'save' && saveBlocked)
  const send = async (op: Operation, slot: number, revision: number, name?: string) => {
    announce('')
    if (!(await submit(op, slot, revision, name))) {
      edit(undefined)
      announce(t('未能确认更改，请核对方案。', 'Could not confirm. Check your plans.'))
      return
    }
    edit(undefined)
    announce(op === 'apply' ? t('已应用方案', 'Plan applied') : t('已保存', 'Saved'))
    if (room && op === 'apply') document.querySelector('.room-scene')?.scrollIntoView({ block: 'nearest' })
  }
  return <section className="preset-shelf" aria-label={title} aria-busy={pending}>
    <div className="preset-heading"><h3><Layers size={17}/>{title}</h3><span role="status">{note}</span></div>
    <p>{room ? t('保存家具位置与朝向、相框和展架。应用时会替换当前布置。', 'Save placement, facing, frames and displays. Applying replaces the current layout.')
      : t('保存试搭不会改变当前穿着。应用方案时会一起换上衣装、配饰、光效、随行奇物和背景。', 'Save your preview without changing clothes. Apply to change your outfit, accessory, aura, travel curio and backdrop together.')}</p>
    <div className="preset-row">
      {Array.from({ length: room ? 3 : 6 }, (_, i) => {
        const slot = i + 1
        const plan = plans.find(p => p.slot === slot)
        const name = plan?.name ?? (room ? t('小屋 ', 'Room ') : t('穿搭 ', 'Look ')) + slot
        const begin = (op: 'save' | 'rename') => {
          announce('')
          edit({ slot, op, name, revision: plan?.revision ?? 0 })
        }
        return <article key={slot} data-slot={slot} data-filled={!!plan} data-editing={draft?.slot === slot}>
          <span className="preset-number">0{slot}</span>
          <strong dir="auto">{plan ? name : t('空位', 'Empty')}</strong>
          {describe && plan && <small>{describe(slot)}</small>}
          {room && plan && <small>{t(plan.count + ' 件', plan.count + ' pieces')}</small>}
          <div>
            {plan && <button type="button" data-plan="apply" disabled={pending || !!draft}
              onClick={() => void send('apply', slot, plan.revision)}><Sparkles size={14}/>{t('应用', 'Apply')}</button>}
            {plan && <button type="button" data-plan="rename" disabled={pending || !!draft}
              aria-label={t('重命名 ', 'Rename ') + name} onClick={() => begin('rename')}><Pencil size={15}/></button>}
            <button type="button" data-plan="save" disabled={pending || !!draft || saveBlocked}
              aria-label={t('存到方案 ', 'Save to slot ') + slot} onClick={() => begin('save')}>
              <BookmarkPlus size={16}/>{!plan && t('存入', 'Save here')}
            </button>
          </div>
        </article>
      })}
    </div>
    {draft && <form className="preset-edit" onSubmit={e => {
      e.preventDefault()
      if (!blockDraft && draft.name.trim()) void send(draft.op, draft.slot, draft.revision, draft.name.trim())
    }}>
      <label>{draft.op === 'rename' ? t('重命名', 'Rename') : draft.revision ? t('覆盖方案', 'Replace plan') : t('保存方案', 'Save plan')} · 0{draft.slot}
        <input autoFocus value={draft.name} disabled={pending} maxLength={16} required dir="auto"
          onFocus={e => e.target.select()} onChange={e => edit({ ...draft, name: e.target.value })}/>
      </label>
      <button type="button" className="secondary-button" disabled={pending} onClick={() => edit(undefined)}>{t('取消', 'Cancel')}</button>
      <button type="submit" className="primary-button" disabled={blockDraft || !draft.name.trim()}><Check size={15}/>{t('确定', 'Confirm')}</button>
    </form>}
  </section>
}

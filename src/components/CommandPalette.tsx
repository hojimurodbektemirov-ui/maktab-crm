import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, Search, UserPlus, type LucideIcon } from 'lucide-react'
import { useStore } from '../store'
import type { Page, Student } from '../types'
import { fullName } from '../utils'
import { Avatar } from './StudentCard'

export interface PageCmd { key: Page; label: string; icon: LucideIcon; sub: string }
interface Item { id: string; group: string; label: string; sub?: string; icon?: LucideIcon; student?: Student; run: () => void }

/** Ctrl/Cmd+K — sahifalar, o'quvchilar va arizalar bo'yicha tezkor qidiruv */
export function CommandPalette({ pages, go, openStudent, onClose }: { pages: PageCmd[]; go: (p: Page) => void; openStudent: (s: Student) => void; onClose: () => void }) {
  const { data, setSettings } = useStore()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const teacherView = data.settings.role !== 'director'

  const items = useMemo<Item[]>(() => {
    const n = q.trim().toLowerCase()
    const hit = (...t: (string | undefined)[]) => !n || t.some((x) => x?.toLowerCase().includes(n))
    const cls = (id: string) => data.classes.find((c) => c.id === id)?.name ?? ''
    const out: Item[] = []
    pages.filter((p) => hit(p.label, p.sub)).forEach((p) => out.push({ id: 'p' + p.key, group: "Bo'limlar", label: p.label, sub: p.sub, icon: p.icon, run: () => go(p.key) }))
    if (data.settings.role !== 'parent') {
      data.students
        .filter((s) => n && hit(fullName(s), s.parentName, s.parentPhone, cls(s.classId)))
        .slice(0, 7)
        .forEach((s) => out.push({ id: 's' + s.id, group: "O'quvchilar", label: fullName(s), sub: `${cls(s.classId)} · ${s.parentName}`, student: s, run: () => openStudent(s) }))
    }
    if (!teacherView) {
      data.leads
        .filter((l) => n && hit(l.childName, l.parentName, l.phone))
        .slice(0, 4)
        .forEach((l) => out.push({ id: 'l' + l.id, group: 'Arizalar', label: l.childName, sub: `${l.grade}-sinfga · ${l.parentName}`, icon: UserPlus, run: () => go('leads') }))
    }
    const t = data.settings.theme
    if (hit('mavzu tungi kunduzgi theme'))
      out.push({ id: 'theme', group: 'Amallar', label: t === 'light' ? 'Tungi rejimga o\'tish' : 'Kunduzgi rejimga o\'tish', icon: Search, run: () => setSettings({ theme: t === 'light' ? 'dark' : 'light' }) })
    return out
  }, [q, data, pages, go, openStudent, setSettings, teacherView])

  useEffect(() => setSel(0), [q])
  useEffect(() => {
    listRef.current?.querySelector('.sel')?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  const run = (it?: Item) => { if (!it) return; onClose(); it.run() }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((v) => Math.min(items.length - 1, v + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((v) => Math.max(0, v - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); run(items[sel]) }
    else if (e.key === 'Escape') onClose()
  }

  let lastGroup = ''
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cmdk glass" role="dialog" aria-modal="true" aria-label="Tezkor qidiruv" onKeyDown={onKey}>
        <div className="cmdk-input">
          <Search size={20} />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="O'quvchi, ota-ona, telefon yoki bo'lim…" aria-label="Qidiruv" />
          <kbd>Esc</kbd>
        </div>
        <div className="cmdk-list" ref={listRef} role="listbox">
          {items.length === 0 && <div className="faint" style={{ padding: 20, textAlign: 'center' }}>Hech narsa topilmadi</div>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? it.group : null
            lastGroup = it.group
            return (
              <div key={it.id}>
                {head && <div className="cmdk-group">{head}</div>}
                <button role="option" aria-selected={i === sel} className={`cmdk-item ${i === sel ? 'sel' : ''}`} onMouseMove={() => setSel(i)} onClick={() => run(it)}>
                  {it.student ? <Avatar s={it.student} /> : it.icon && <span className="ic"><it.icon /></span>}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <b className="ellipsis" style={{ display: 'block' }}>{it.label}</b>
                    {it.sub && <div className="small faint ellipsis">{it.sub}</div>}
                  </div>
                  {i === sel && <CornerDownLeft size={15} className="faint" />}
                </button>
              </div>
            )
          })}
        </div>
        <div className="small faint row" style={{ gap: 14, padding: '10px 10px 2px', borderTop: '1px solid var(--border)', marginTop: 6 }}>
          <span><kbd>↑</kbd> <kbd>↓</kbd> tanlash</span><span><kbd>Enter</kbd> ochish</span><span style={{ marginLeft: 'auto' }}><kbd>Ctrl</kbd> + <kbd>K</kbd></span>
        </div>
      </div>
    </div>
  )
}

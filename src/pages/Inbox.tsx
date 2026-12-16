import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, Lock, MessageCircle, Paperclip, Phone, Search, Send, Smartphone, Sparkles, Wallet } from 'lucide-react'
import { useStore } from '../store'
import type { Channel, ChatMsg, Conversation, ConvStatus, Student } from '../types'
import { attendanceStats, avg, avgLabel, balance, fmt, fullName, nowTime, schoolDays, today, uid } from '../utils'
import { draftReply, QUICK_REPLIES } from '../inbox'
import { Avatar, StudentCard } from '../components/StudentCard'

type Filter = 'all' | 'unread' | ConvStatus
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Hammasi' }, { key: 'unread', label: "O'qilmagan" }, { key: 'open', label: 'Ochiq' }, { key: 'pending', label: 'Kutilmoqda' }, { key: 'resolved', label: 'Hal qilindi' },
]
const STATUS: Record<ConvStatus, { label: string; cls: string }> = {
  open: { label: 'Ochiq', cls: 'green' }, pending: { label: 'Kutilmoqda', cls: 'amber' }, resolved: { label: 'Hal qilindi', cls: 'muted-chip' },
}
const CH_ICON: Record<Channel, typeof Send> = { Telegram: Send, Ilova: Smartphone, "Qo'ng'iroq": Phone }

function waiting(c: Conversation) {
  const last = c.messages.at(-1)
  if (!last || last.from !== 'parent' || c.status === 'resolved') return null
  const mins = Math.max(1, Math.round((Date.now() - new Date(`${last.date}T${last.time}`).getTime()) / 60000))
  return mins < 60 ? `${mins} daq kutmoqda` : `${Math.floor(mins / 60)} soat ${mins % 60} daq kutmoqda`
}
const when = (m?: ChatMsg) => (!m ? '' : m.date === today() ? m.time : m.date.slice(5).split('-').reverse().join('.'))

export function Inbox() {
  const { data, update, toast } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string | null>(data.conversations[0]?.id ?? null)
  const [mode, setMode] = useState<'reply' | 'note'>('reply')
  const [text, setText] = useState('')
  const [drafting, setDrafting] = useState(false)
  const [typing, setTyping] = useState(false)
  const [card, setCard] = useState<Student | null>(null)
  const [mobileThread, setMobileThread] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), [])

  const stu = (id: string) => data.students.find((s) => s.id === id)
  const cls = (s?: Student) => data.classes.find((c) => c.id === s?.classId)?.name ?? ''

  const list = useMemo(() => {
    const n = q.trim().toLowerCase()
    return data.conversations
      .filter((c) => filter === 'all' || (filter === 'unread' ? c.unread > 0 : c.status === filter))
      .filter((c) => { const s = stu(c.studentId); return !n || (s && `${fullName(s)} ${s.parentName} ${c.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(n)) })
      .sort((a, b) => { const x = a.messages.at(-1), y = b.messages.at(-1); return `${y?.date}${y?.time}`.localeCompare(`${x?.date}${x?.time}`) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.conversations, filter, q])

  const conv = data.conversations.find((c) => c.id === sel) ?? null
  const s = conv ? stu(conv.studentId) : undefined

  useEffect(() => {
    if (sel && data.conversations.find((c) => c.id === sel)?.unread) update((d) => { const c = d.conversations.find((x) => x.id === sel); if (c) c.unread = 0 })
  }, [sel, data.conversations, update])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [conv?.messages.length, typing, sel])

  const open = (id: string) => {
    setSel(id); setText(''); setMode('reply'); setMobileThread(true)
    update((d) => { const c = d.conversations.find((x) => x.id === id); if (c) c.unread = 0 })
  }
  const patch = (fn: (c: Conversation) => void) => update((d) => { const c = d.conversations.find((x) => x.id === sel); if (c) fn(c) })

  const send = (body = text) => {
    if (!conv || !body.trim()) return
    const isNote = mode === 'note'
    patch((c) => {
      c.messages.push({ id: uid(), from: isNote ? 'note' : 'school', text: body.trim(), date: today(), time: nowTime() })
      if (!isNote && c.status === 'open') c.status = 'pending'
    })
    setText('')
    if (isNote) { toast('Ichki eslatma saqlandi — ota-ona ko\'rmaydi'); return }
    // Ota-ona javobini simulyatsiya qilamiz
    const id = conv.id
    timers.current.push(window.setTimeout(() => setTyping(true), 1200))
    timers.current.push(window.setTimeout(() => {
      setTyping(false)
      update((d) => { const c = d.conversations.find((x) => x.id === id); if (c) { c.messages.push({ id: uid(), from: 'parent', text: 'Rahmat, tushunarli 🙏', date: today(), time: nowTime() }); c.status = 'resolved' } })
    }, 3600))
  }

  const aiDraft = () => {
    if (!conv) return
    setDrafting(true); setMode('reply'); setText('')
    const full = draftReply(conv, data)
    let i = 0
    const tick = () => {
      i = Math.min(full.length, i + 3)
      setText(full.slice(0, i))
      if (i < full.length) timers.current.push(window.setTimeout(tick, 14))
      else setDrafting(false)
    }
    timers.current.push(window.setTimeout(tick, 700))
  }

  const counts = (f: Filter) => data.conversations.filter((c) => f === 'all' || (f === 'unread' ? c.unread > 0 : c.status === f)).length

  return (
    <div className={`inbox page ${mobileThread ? 'show-thread' : ''}`}>
      <div className="card glass inbox-list">
        <div className="inbox-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ota-ona, o'quvchi yoki matn…" aria-label="Murojaatlarni qidirish" /></div>
        <div className="pill-row">
          {FILTERS.map((f) => (
            <button key={f.key} className={`pill-btn ${filter === f.key ? 'on' : ''}`} onClick={() => setFilter(f.key)}>{f.label} <span>{counts(f.key)}</span></button>
          ))}
        </div>
        <div className="conv-list">
          {list.length === 0 && <div className="faint" style={{ padding: 20, textAlign: 'center' }}>Murojaat topilmadi</div>}
          {list.map((c) => {
            const st = stu(c.studentId)
            if (!st) return null
            const last = c.messages.at(-1)
            const w = waiting(c)
            const I = CH_ICON[c.channel]
            return (
              <button key={c.id} className={`conv ${sel === c.id ? 'on' : ''} ${c.unread ? 'unread' : ''}`} onClick={() => open(c.id)}>
                <div className="conv-top"><b className="ellipsis">{st.parentName}</b><span className="faint small">{when(last)}</span></div>
                <div className="small muted ellipsis">{last?.from === 'school' ? 'Siz: ' : last?.from === 'note' ? '🔒 ' : ''}{last?.text}</div>
                <div className="conv-meta">
                  <span className="small faint"><I size={12} /> {st.firstName} · {cls(st)}</span>
                  {w && <span className="small" style={{ color: 'var(--s)' }}>{w}</span>}
                  <span className={`chip ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span>
                  {c.unread > 0 && <span className="badge">{c.unread}</span>}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="card glass inbox-thread">
        {!conv || !s ? <div className="faint" style={{ margin: 'auto' }}>Murojaatni tanlang</div> : <>
          <div className="thread-head">
            <button className="icon-btn thread-back" onClick={() => setMobileThread(false)} aria-label="Orqaga"><ArrowLeft /></button>
            <Avatar s={s} />
            <div className="grow" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{s.parentName}</b><div className="small faint">{fullName(s)} · {cls(s)} · {conv.channel}</div></div>
            <select className="select input sm-select" value={conv.status} onChange={(e) => patch((c) => { c.status = e.target.value as ConvStatus })} aria-label="Holat">
              {(Object.keys(STATUS) as ConvStatus[]).map((k) => <option key={k} value={k}>{STATUS[k].label}</option>)}
            </select>
          </div>

          <div className="thread-body">
            {conv.messages.map((m, i) => {
              const day = i === 0 || conv.messages[i - 1].date !== m.date
              return (
                <div key={m.id} style={{ display: 'contents' }}>
                  {day && <div className="day-sep"><span>{m.date === today() ? 'Bugun' : m.date.split('-').reverse().join('.')}</span></div>}
                  <div className={`bubble ${m.from}`}>
                    {m.from === 'note' && <div className="note-tag"><Lock size={11} /> Ichki eslatma</div>}
                    {m.text}
                    <div className="bubble-time">{m.time}{m.from === 'school' && <CheckCheck size={13} />}</div>
                  </div>
                </div>
              )
            })}
            {typing && <div className="bubble parent typing"><i /><i /><i /></div>}
            <div ref={endRef} />
          </div>

          <div className={`composer ${mode}`}>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <button className={`pill-btn ${mode === 'reply' ? 'on' : ''}`} onClick={() => setMode('reply')}>Javob</button>
              <button className={`pill-btn ${mode === 'note' ? 'on' : ''}`} onClick={() => setMode('note')}><Lock size={12} /> Ichki eslatma</button>
              <span className="small faint hide-sm" style={{ marginLeft: 'auto' }}>Enter — yuborish · Shift+Enter — yangi qator</span>
            </div>
            {mode === 'reply' && (
              <div className="quick-row">
                {QUICK_REPLIES.map((r) => <button key={r} className="quick" onClick={() => setText(r)}>{r}</button>)}
              </div>
            )}
            <textarea className="composer-input" rows={3} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={mode === 'note' ? 'Hamkasblar uchun eslatma (ota-ona ko\'rmaydi)…' : `${s.parentName.split(' ')[0]}ga xabar…`}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} aria-label="Xabar matni" />
            <div className="row" style={{ gap: 8 }}>
              <button className="icon-btn" aria-label="Fayl biriktirish" onClick={() => toast('Prototipda fayl biriktirish yo\'q')}><Paperclip /></button>
              <button className={`btn ai-btn ${drafting ? 'busy' : ''}`} onClick={aiDraft} disabled={drafting}><Sparkles size={16} /> {drafting ? 'AI yozmoqda…' : 'AI javob taklif qilsin'}</button>
              <button className="btn primary" style={{ marginLeft: 'auto' }} onClick={() => send()} disabled={!text.trim() || drafting}>{mode === 'note' ? <><Lock size={15} /> Saqlash</> : <><Send size={15} /> Yuborish</>}</button>
            </div>
          </div>
        </>}
      </div>

      {s && conv && <ContextPanel s={s} onOpen={() => setCard(s)} />}
      {card && <StudentCard student={card} onClose={() => setCard(null)} />}
    </div>
  )
}

/** Chat yonida — o'quvchining CRM kartasi qisqacha */
function ContextPanel({ s, onOpen }: { s: Student; onOpen: () => void }) {
  const { data } = useStore()
  const bal = balance(s, data)
  const att = attendanceStats(s.id, data, schoolDays(20))
  const gs = data.grades.filter((g) => g.studentId === s.id)
  const a = avg(gs)
  const tc = data.classes.find((c) => c.id === s.classId)
  const teacher = data.teachers.find((t) => t.id === tc?.teacherId)
  return (
    <div className="card glass inbox-ctx">
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'inline-block', transform: 'scale(1.5)', margin: '8px 0 14px' }}><Avatar s={s} /></div>
        <b style={{ display: 'block' }}>{fullName(s)}</b>
        <div className="small faint">{tc?.name} sinf · {s.parentPhone}</div>
      </div>
      <div className="ctx-tiles">
        <div><span className="small faint">Davomat</span><b className={att.rate < 90 ? 'neg' : ''}>{att.rate}%</b><i style={{ width: `${att.rate}%` }} /></div>
        <div><span className="small faint">O'rtacha baho</span><b>{avgLabel(a)}</b><i style={{ width: `${(a / 5) * 100}%` }} /></div>
      </div>
      <div className="ctx-row"><Wallet size={16} /><span className="grow">Balans</span><b className={bal < 0 ? 'neg' : 'pos'}>{bal < 0 ? fmt(bal) : 'Qarz yo\'q'}</b></div>
      <div className="ctx-row"><MessageCircle size={16} /><span className="grow">Sinf rahbari</span><span className="small">{teacher?.name ?? '—'}</span></div>
      <div className="ctx-row"><Check size={16} /><span className="grow">Qabul qilingan</span><span className="small">{s.enrolledAt.split('-').reverse().join('.')}</span></div>
      <button className="btn" style={{ width: '100%', marginTop: 'auto' }} onClick={onOpen}>O'quvchi kartasini ochish</button>
    </div>
  )
}

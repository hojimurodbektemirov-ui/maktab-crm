import { useState } from 'react'
import { DoorOpen, Plus, User } from 'lucide-react'
import { useStore } from '../store'
import type { Page, SchoolClass } from '../types'
import { attendanceStats, avg, avgLabel, balance, gradeColor, schoolDays, uid } from '../utils'
import { Modal, Progress } from '../components/ui'

export function Classes({ go }: { go: (p: Page) => void }) {
  const { data } = useStore()
  const [edit, setEdit] = useState<SchoolClass | null>(null)
  const days = schoolDays(10)
  const isDirector = data.settings.role === 'director'

  const stats = data.classes.map((c) => {
    const st = data.students.filter((s) => s.classId === c.id)
    const ids = new Set(st.map((s) => s.id))
    const a = avg(data.grades.filter((g) => ids.has(g.studentId)))
    const att = st.length ? Math.round(st.reduce((x, s) => x + attendanceStats(s.id, data, days).rate, 0) / st.length) : 0
    const debtors = st.filter((s) => balance(s, data) < 0).length
    const boys = st.filter((s) => s.gender === 'm').length
    return { c, count: st.length, avg: a, att, debtors, boys }
  })
  const ranked = [...stats].sort((a, b) => b.avg - a.avg)

  return (
    <div className="stack page">
      {isDirector && <div className="toolbar"><div className="grow" /><button className="btn primary" onClick={() => setEdit({ id: uid(), name: '', grade: 1, teacherId: data.teachers[0]?.id ?? '', room: '' })}><Plus /> Sinf qo'shish</button></div>}
      <div className="grid cols-3 stagger">
        {stats.map(({ c, count, avg: a, att, debtors, boys }) => (
          <div key={c.id} className="card glass class-card" onClick={() => (isDirector ? setEdit(c) : go('students'))}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="class-num">{c.name}</div>
              <span className="chip accent">#{ranked.findIndex((x) => x.c.id === c.id) + 1} reyting</span>
            </div>
            <div className="small muted row" style={{ gap: 14, margin: '6px 0 14px' }}>
              <span className="row" style={{ gap: 4 }}><User size={14} /> {data.teachers.find((t) => t.id === c.teacherId)?.name}</span>
              <span className="row" style={{ gap: 4 }}><DoorOpen size={14} /> {c.room}</span>
            </div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
              <div><div className="faint small">O'quvchi</div><b style={{ fontSize: 18 }}>{count}</b><div className="faint small">{boys} o'g'il · {count - boys} qiz</div></div>
              <div><div className="faint small">O'rtacha</div><b style={{ fontSize: 18, color: gradeColor(a) }}>{avgLabel(a)}</b></div>
              {isDirector && <div><div className="faint small">Qarzdor</div><b style={{ fontSize: 18 }} className={debtors ? 'neg' : ''}>{debtors}</b></div>}
            </div>
            <div className="row small" style={{ justifyContent: 'space-between', marginBottom: 6 }}><span className="muted">Davomat, 10 kun</span><b>{att}%</b></div>
            <Progress value={att} color={att >= 95 ? 'var(--green)' : att >= 90 ? 'var(--accent)' : 'var(--amber)'} />
          </div>
        ))}
      </div>
      {edit && <ClassForm cls={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function ClassForm({ cls, onClose }: { cls: SchoolClass; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const [f, setF] = useState(cls)
  const exists = data.classes.some((c) => c.id === cls.id)
  const save = () => {
    if (!f.name.trim()) return
    update((d) => {
      const i = d.classes.findIndex((c) => c.id === f.id)
      if (i >= 0) d.classes[i] = f
      else d.classes.push(f)
    })
    toast(exists ? 'Sinf yangilandi' : "Sinf qo'shildi")
    onClose()
  }
  return (
    <Modal title={exists ? `${cls.name} sinf` : 'Yangi sinf'} onClose={onClose} footer={<><button className="btn ghost" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save}>Saqlash</button></>}>
      <div className="form-grid">
        <label className="field"><span>Nomi</span><input className="input" value={f.name} placeholder="5-B" onChange={(e) => setF({ ...f, name: e.target.value, grade: parseInt(e.target.value) || f.grade })} autoFocus /></label>
        <label className="field"><span>Xona</span><input className="input" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} /></label>
        <label className="field full"><span>Sinf rahbari</span>
          <select className="select input" value={f.teacherId} onChange={(e) => setF({ ...f, teacherId: e.target.value })}>
            {data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
      </div>
    </Modal>
  )
}

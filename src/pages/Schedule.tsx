import { useState } from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Lesson } from '../types'
import { DAYS, DAYS_SHORT, SLOTS, today, uid, weekday } from '../utils'
import { Modal, Tabs } from '../components/ui'

type View = 'class' | 'teacher'
const SLOT_COUNT = 6

export function Schedule() {
  const { data } = useStore()
  const isTeacher = data.settings.role === 'teacher'
  const [view, setView] = useState<View>(isTeacher ? 'teacher' : 'class')
  const [classId, setClassId] = useState(data.classes[0]?.id ?? '')
  const [teacherId, setTeacherId] = useState(data.settings.teacherId ?? data.teachers[0]?.id ?? '')
  const [edit, setEdit] = useState<Lesson | null>(null)
  const td = weekday(today())

  const conflictOf = (l: Lesson) => data.lessons.find((x) => x.id !== l.id && x.day === l.day && x.slot === l.slot && (x.teacherId === l.teacherId || (x.room === l.room && x.classId !== l.classId && l.room !== 'Sport zal')))
  const conflicts = data.lessons.filter((l) => conflictOf(l))

  const cellLessons = (day: number, slot: number) =>
    data.lessons.filter((l) => l.day === day && l.slot === slot && (view === 'class' ? l.classId === classId : l.teacherId === teacherId))

  const hours = view === 'teacher' ? data.lessons.filter((l) => l.teacherId === teacherId).length : data.lessons.filter((l) => l.classId === classId).length

  return (
    <div className="stack page">
      <div className="toolbar">
        <Tabs<View> value={view} onChange={setView} options={[{ value: 'class', label: "Sinf bo'yicha" }, { value: 'teacher', label: "O'qituvchi bo'yicha" }]} />
        {view === 'class' ? (
          <select className="select input" value={classId} onChange={(e) => setClassId(e.target.value)}>{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        ) : (
          <select className="select input" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>{data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        )}
        <span className="chip accent">Haftasiga {hours} soat</span>
        <div className="grow" />
        {conflicts.length > 0 ? <span className="chip red"><AlertTriangle size={14} /> {conflicts.length} ta to'qnashuv</span> : <span className="chip green">To'qnashuv yo'q</span>}
      </div>

      <div className="card glass">
        <div className="sched">
          <div />
          {[1, 2, 3, 4, 5, 6].map((d) => <div key={d} className="sched-h" style={d === td ? { color: 'var(--accent-2)' } : undefined}><span className="hide-sm">{DAYS[d]}</span><span className="show-sm">{DAYS_SHORT[d]}</span>{d === td && ' · bugun'}</div>)}
          {Array.from({ length: SLOT_COUNT }, (_, i) => i + 1).map((slot) => (
            <div key={slot} style={{ display: 'contents' }}>
              <div className="sched-t"><b>{slot}</b>{SLOTS[slot]}</div>
              {[1, 2, 3, 4, 5, 6].map((day) => {
                const ls = cellLessons(day, slot)
                if (day === 6 && slot > 4) return <div key={day} />
                if (!ls.length)
                  return (
                    <button key={day} className="sched-cell" disabled={view === 'teacher' || isTeacher} onClick={() => setEdit({ id: uid(), classId, subjectId: data.subjects[0].id, teacherId: data.teachers[0].id, day, slot, room: data.classes.find((c) => c.id === classId)?.room ?? '' })}>
                      <span className="faint">{view === 'class' && !isTeacher ? '+' : ''}</span>
                    </button>
                  )
                return ls.map((l) => {
                  const sub = data.subjects.find((s) => s.id === l.subjectId)
                  const c = conflictOf(l)
                  return (
                    <button key={l.id} className={`sched-cell filled ${c ? 'conflict' : ''}`} disabled={isTeacher} onClick={() => setEdit(l)}
                      style={{ background: `${sub?.color}1f`, borderColor: c ? undefined : `${sub?.color}55` }} title={c ? 'To\'qnashuv: o\'qituvchi yoki xona band' : undefined}>
                      <b style={{ color: sub?.color }}>{sub?.name}</b>
                      <span className="muted">{view === 'class' ? data.teachers.find((t) => t.id === l.teacherId)?.name.split(' ')[0] : data.classes.find((x) => x.id === l.classId)?.name}</span>
                      <span className="faint">{l.room}</span>
                    </button>
                  )
                })
              })}
            </div>
          ))}
        </div>
      </div>

      {edit && <LessonForm lesson={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function LessonForm({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const [f, setF] = useState(lesson)
  const exists = data.lessons.some((l) => l.id === lesson.id)
  const busy = data.lessons.find((x) => x.id !== f.id && x.day === f.day && x.slot === f.slot && x.teacherId === f.teacherId)
  const teachers = [...data.teachers].sort((a, b) => Number(b.subjectIds.includes(f.subjectId)) - Number(a.subjectIds.includes(f.subjectId)))

  const save = () => {
    update((d) => {
      const i = d.lessons.findIndex((l) => l.id === f.id)
      if (i >= 0) d.lessons[i] = f
      else d.lessons.push(f)
    })
    toast(busy ? "Saqlandi, lekin o'qituvchi bu vaqtda band" : 'Jadval yangilandi')
    onClose()
  }
  return (
    <Modal title={`${data.classes.find((c) => c.id === f.classId)?.name} · ${DAYS[f.day]}, ${f.slot}-soat`} onClose={onClose}
      footer={<>
        {exists && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={() => { update((d) => void (d.lessons = d.lessons.filter((l) => l.id !== f.id))); toast("Dars o'chirildi"); onClose() }}><Trash2 /> O'chirish</button>}
        <button className="btn ghost" onClick={onClose}>Bekor qilish</button>
        <button className="btn primary" onClick={save}>Saqlash</button>
      </>}>
      <div className="form-grid">
        <label className="field"><span>Fan</span>
          <select className="select input" value={f.subjectId} onChange={(e) => {
            const subjectId = e.target.value
            const t = data.teachers.find((x) => x.subjectIds.includes(subjectId))
            setF({ ...f, subjectId, teacherId: t?.id ?? f.teacherId })
          }}>{data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        </label>
        <label className="field"><span>O'qituvchi</span>
          <select className="select input" value={f.teacherId} onChange={(e) => setF({ ...f, teacherId: e.target.value })}>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}{t.subjectIds.includes(f.subjectId) ? '' : ' (boshqa fan)'}</option>)}
          </select>
        </label>
        <label className="field full"><span>Xona</span><input className="input" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} /></label>
      </div>
      {busy && <div className="chip red" style={{ marginTop: 14 }}><AlertTriangle size={14} /> Bu o'qituvchi shu vaqtda {data.classes.find((c) => c.id === busy.classId)?.name} sinfda dars o'tadi</div>}
    </Modal>
  )
}

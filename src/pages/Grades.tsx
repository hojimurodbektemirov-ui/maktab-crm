import { useMemo, useState } from 'react'
import { Trophy, X } from 'lucide-react'
import { useStore } from '../store'
import type { Student } from '../types'
import { avg, avgLabel, fullName, gradeColor, schoolDays, shortDate, uid, weekday, DAYS_SHORT } from '../utils'
import { Modal } from '../components/ui'
import { Avatar } from '../components/StudentCard'

export function Grades() {
  const { data, update, toast } = useStore()
  const me = data.teachers.find((t) => t.id === data.settings.teacherId)
  const isTeacher = data.settings.role === 'teacher'
  const myLesson = isTeacher ? data.lessons.find((l) => l.teacherId === me?.id) : undefined
  const [classId, setClassId] = useState(myLesson?.classId ?? data.classes[2]?.id ?? data.classes[0]?.id ?? '')
  const [subjectId, setSubjectId] = useState(myLesson?.subjectId ?? data.subjects[0]?.id ?? '')
  const [pick, setPick] = useState<{ s: Student; date: string } | null>(null)

  const lessonDays = new Set(data.lessons.filter((l) => l.classId === classId && l.subjectId === subjectId).map((l) => l.day))
  const dates = schoolDays(30).filter((d) => lessonDays.has(weekday(d))).slice(-10)
  const students = data.students.filter((s) => s.classId === classId).sort((a, b) => fullName(a).localeCompare(fullName(b)))
  const grades = data.grades.filter((g) => g.subjectId === subjectId)
  const cell = (sid: string, d: string) => grades.find((g) => g.studentId === sid && g.date === d)

  const ranking = useMemo(() => students
    .map((s) => ({ s, a: avg(data.grades.filter((g) => g.studentId === s.id)) }))
    .filter((x) => x.a)
    .sort((a, b) => b.a - a.a)
    .slice(0, 5), [students, data.grades])

  const setGrade = (value: number | null) => {
    if (!pick) return
    update((d) => {
      d.grades = d.grades.filter((g) => !(g.studentId === pick.s.id && g.subjectId === subjectId && g.date === pick.date))
      if (value) d.grades.push({ id: uid(), studentId: pick.s.id, subjectId, date: pick.date, value })
    })
    toast(value ? `${pick.s.firstName}: ${value} qo'yildi` : "Baho o'chirildi")
    setPick(null)
  }

  return (
    <div className="stack page">
      <div className="toolbar">
        <select className="select input" value={classId} onChange={(e) => setClassId(e.target.value)}>{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name} sinf</option>)}</select>
        <select className="select input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>{data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <div className="grow" />
        <span className="muted small">Bo'sh katakni bosib baho qo'ying</span>
      </div>

      <div className="grid cols-2">
        <div className="card glass">
          {dates.length === 0 ? <div className="empty"><b>Bu sinfda bu fan jadvalda yo'q</b><div className="small">Dars jadvalidan qo'shing</div></div> : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="sticky">O'quvchi</th>
                    {dates.map((d) => <th key={d} style={{ textAlign: 'center' }}>{shortDate(d)}<div className="faint" style={{ textTransform: 'none' }}>{DAYS_SHORT[weekday(d)]}</div></th>)}
                    <th className="num">O'rtacha</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => {
                    const mine = grades.filter((g) => g.studentId === s.id)
                    const a = avg(mine)
                    return (
                      <tr key={s.id}>
                        <td className="sticky" style={{ whiteSpace: 'nowrap' }}>{s.lastName} {s.firstName[0]}.</td>
                        {dates.map((d) => {
                          const g = cell(s.id, d)
                          return (
                            <td key={d} style={{ textAlign: 'center', padding: 4 }}>
                              <button className={`g-cell ${g ? `g-${g.value}` : 'g-empty'}`} onClick={() => setPick({ s, date: d })} aria-label={`${fullName(s)}, ${shortDate(d)}`}>{g ? g.value : '·'}</button>
                            </td>
                          )
                        })}
                        <td className="num"><b style={{ color: gradeColor(a) }}>{avgLabel(a)}</b></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card glass">
            <div className="card-head"><div><h3>Sinf reytingi</h3><div className="sub">Barcha fanlar bo'yicha o'rtacha</div></div><Trophy size={18} style={{ color: 'var(--amber)' }} /></div>
            <div className="list">
              {ranking.map(({ s, a }, i) => (
                <div key={s.id} className="list-item">
                  <b className="mono" style={{ width: 18, color: i === 0 ? 'var(--amber)' : 'var(--text-3)' }}>{i + 1}</b>
                  <Avatar s={s} />
                  <span className="grow ellipsis">{fullName(s)}</span>
                  <b style={{ color: gradeColor(a) }}>{avgLabel(a)}</b>
                </div>
              ))}
            </div>
          </div>
          <div className="card glass">
            <div className="card-head"><div><h3>Baholar taqsimoti</h3><div className="sub">{data.subjects.find((x) => x.id === subjectId)?.name}, shu sinf</div></div></div>
            {[5, 4, 3, 2].map((v) => {
              const n = grades.filter((g) => g.value === v && students.some((s) => s.id === g.studentId)).length
              const all = grades.filter((g) => students.some((s) => s.id === g.studentId)).length || 1
              return (
                <div key={v} className="row" style={{ marginBottom: 8 }}>
                  <span className={`g-cell g-${v}`} style={{ width: 28, height: 28, fontSize: 12 }}>{v}</span>
                  <div className="progress grow"><i style={{ width: `${(n / all) * 100}%`, background: gradeColor(v + 0.4), color: gradeColor(v + 0.4) }} /></div>
                  <span className="mono small" style={{ width: 30, textAlign: 'right' }}>{n}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {pick && (
        <Modal title={`${fullName(pick.s)} · ${shortDate(pick.date)}`} onClose={() => setPick(null)}>
          <div className="g-pick">
            {[5, 4, 3, 2].map((v) => <button key={v} className={`g-cell g-${v}`} onClick={() => setGrade(v)} autoFocus={v === 5}>{v}</button>)}
            {cell(pick.s.id, pick.date) && <button className="g-cell g-empty" onClick={() => setGrade(null)} aria-label="O'chirish"><X /></button>}
          </div>
        </Modal>
      )}
    </div>
  )
}

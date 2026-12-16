import { useState } from 'react'
import { Check, CheckCheck, Clock, Send, X } from 'lucide-react'
import { useStore } from '../store'
import type { AttStatus } from '../types'
import { attKey, dateLabel, fullName, makeMessage, nowTime, today } from '../utils'
import { Avatar } from '../components/StudentCard'

const OPTS: { v: AttStatus; label: string; icon: typeof Check }[] = [
  { v: 'present', label: 'Keldi', icon: Check },
  { v: 'late', label: 'Kechikdi', icon: Clock },
  { v: 'absent', label: 'Kelmadi', icon: X },
]

export function Attendance() {
  const { data, update, toast } = useStore()
  const teacherCls = data.classes.find((c) => c.teacherId === data.settings.teacherId)
  const [classId, setClassId] = useState(data.settings.role === 'teacher' && teacherCls ? teacherCls.id : data.classes[0]?.id ?? '')
  const [date, setDate] = useState(today())
  const cls = data.classes.find((c) => c.id === classId)
  const students = data.students.filter((s) => s.classId === classId && s.enrolledAt <= date).sort((a, b) => fullName(a).localeCompare(fullName(b)))
  const get = (id: string) => data.attendance[attKey(date, id)]
  const sunday = new Date(date + 'T12:00:00').getDay() === 0

  const set = (studentId: string, v: AttStatus) => {
    const prev = get(studentId)
    const s = data.students.find((x) => x.id === studentId)!
    update((d) => {
      d.attendance[attKey(date, studentId)] = v
      // Kelmagan bo'lsa ota-onaga darhol xabar (faqat bugungi kun uchun)
      if (v === 'absent' && prev !== 'absent' && date === today())
        d.messages.push(makeMessage(studentId, 'absence', `⚠️ ${s.firstName} bugun ${nowTime()} holatiga ko'ra maktabga kelmadi (${cls?.name} sinf).\nSababini sinf rahbariga yozib qoldiring.`))
    })
    if (v === 'absent' && prev !== 'absent' && date === today()) toast(`${s.parentName}ga Telegram xabar ketdi (demo)`)
  }

  const allPresent = () => {
    update((d) => {
      for (const s of students) if (!d.attendance[attKey(date, s.id)]) d.attendance[attKey(date, s.id)] = 'present'
    })
    toast("Belgilanmaganlar 'keldi' deb belgilandi")
  }

  const counts = { present: 0, late: 0, absent: 0, none: 0 }
  for (const s of students) counts[get(s.id) ?? 'none']++
  const sentToday = data.messages.filter((m) => m.date === today() && m.kind === 'absence' && students.some((s) => s.id === m.studentId)).length

  return (
    <div className="stack page">
      <div className="toolbar">
        <select className="select input" value={classId} onChange={(e) => setClassId(e.target.value)}>{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name} sinf</option>)}</select>
        <input className="input" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} style={{ width: 170 }} />
        <span className="muted">{dateLabel(date)}</span>
        <div className="grow" />
        <button className="btn primary" onClick={allPresent} disabled={counts.none === 0 || sunday}><CheckCheck /> Qolganlar keldi</button>
      </div>

      <div className="grid kpis">
        <div className="card glass"><div className="faint small">Keldi</div><div className="kpi-value pos">{counts.present}</div></div>
        <div className="card glass"><div className="faint small">Kechikdi</div><div className="kpi-value" style={{ color: 'var(--amber)' }}>{counts.late}</div></div>
        <div className="card glass"><div className="faint small">Kelmadi</div><div className="kpi-value neg">{counts.absent}</div></div>
        <div className="card glass"><div className="faint small">Ota-onaga xabar</div><div className="kpi-value row" style={{ gap: 8 }}><Send size={20} className="faint" />{sentToday}</div><div className="small faint">Kelmaganlar ota-onasiga darhol</div></div>
      </div>

      <div className="card glass">
        {sunday ? <div className="empty"><b>Yakshanba dam olish kuni</b></div> : (
          <div className="list">
            {students.map((s, i) => {
              const v = get(s.id)
              return (
                <div key={s.id} className="att-row">
                  <span className="faint mono small" style={{ width: 20 }}>{i + 1}</span>
                  <Avatar s={s} />
                  <div className="grow" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{fullName(s)}</b><div className="small faint ellipsis">{s.parentName} · {s.parentPhone}</div></div>
                  <div className="seg" role="radiogroup" aria-label={fullName(s)}>
                    {OPTS.map((o) => (
                      <button key={o.v} role="radio" aria-checked={v === o.v} className={`${o.v} ${v === o.v ? 'on' : ''}`} onClick={() => set(s.id, o.v)} title={o.label}>
                        <o.icon /><span className="hide-sm">{o.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

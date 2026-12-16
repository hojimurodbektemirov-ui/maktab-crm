import { useMemo, useState } from 'react'
import { Download, Plus, Search, Users } from 'lucide-react'
import { useStore } from '../store'
import type { Student } from '../types'
import { attendanceStats, avg, avgLabel, balance, download, findRisks, fmt, fullName, gradeColor, schoolDays } from '../utils'
import { Empty } from '../components/ui'
import { Avatar, StudentCard, StudentForm } from '../components/StudentCard'

type Sort = 'name' | 'grade' | 'att' | 'balance'

export function Students() {
  const { data } = useStore()
  const [q, setQ] = useState('')
  const [cls, setCls] = useState('all')
  const [onlyRisk, setOnlyRisk] = useState(false)
  const [sort, setSort] = useState<Sort>('name')
  const [open, setOpen] = useState<Student | null>(null)
  const [form, setForm] = useState<{ s?: Student } | null>(null)
  const isTeacher = data.settings.role === 'teacher'

  const riskIds = useMemo(() => new Set(findRisks(data).map((r) => r.studentId)), [data])
  const days = schoolDays(25)

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return data.students
      .filter((s) => cls === 'all' || s.classId === cls)
      .filter((s) => !onlyRisk || riskIds.has(s.id))
      .filter((s) => !ql || `${s.firstName} ${s.lastName} ${s.parentName} ${s.parentPhone}`.toLowerCase().includes(ql))
      .map((s) => ({ s, avg: avg(data.grades.filter((g) => g.studentId === s.id)), att: attendanceStats(s.id, data, days).rate, bal: balance(s, data) }))
      .sort((a, b) =>
        sort === 'grade' ? b.avg - a.avg : sort === 'att' ? a.att - b.att : sort === 'balance' ? a.bal - b.bal : fullName(a.s).localeCompare(fullName(b.s)),
      )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, q, cls, onlyRisk, sort, riskIds])

  const exportCsv = () => {
    const head = ['Familiya', 'Ism', 'Sinf', 'Ota-ona', 'Telefon', "O'rtacha baho", 'Davomat %', 'Balans']
    const lines = rows.map(({ s, avg: a, att, bal }) => [s.lastName, s.firstName, data.classes.find((c) => c.id === s.classId)?.name, s.parentName, s.parentPhone, a.toFixed(2), att, bal].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    download('oquvchilar.csv', '﻿' + [head.join(','), ...lines].join('\n'), 'text/csv')
  }

  return (
    <div className="stack page">
      <div className="toolbar">
        <div className="search"><Search /><input className="input" placeholder="Ism, ota-ona yoki telefon bo'yicha qidirish" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="select input" value={cls} onChange={(e) => setCls(e.target.value)}>
          <option value="all">Barcha sinflar</option>
          {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="select input" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="name">Ism bo'yicha</option>
          <option value="grade">Baho bo'yicha</option>
          <option value="att">Davomat (pastdan)</option>
          {!isTeacher && <option value="balance">Qarzdorlik</option>}
        </select>
        <button className={`btn ${onlyRisk ? 'primary' : ''}`} onClick={() => setOnlyRisk(!onlyRisk)}>Xavf signali ({riskIds.size})</button>
        <button className="icon-btn" onClick={exportCsv} title="Excel (CSV) yuklab olish" aria-label="CSV eksport"><Download /></button>
        {!isTeacher && <button className="btn primary" onClick={() => setForm({})}><Plus /> O'quvchi</button>}
      </div>

      <div className="card glass">
        {rows.length === 0 ? <Empty icon={Users} title="O'quvchi topilmadi" text="Qidiruv yoki filtrni o'zgartiring" /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>O'quvchi</th><th>Sinf</th><th className="hide-sm">Ota-ona</th><th className="num">O'rtacha</th><th className="num">Davomat</th>{!isTeacher && <th className="num">Balans</th>}</tr></thead>
              <tbody>
                {rows.map(({ s, avg: a, att, bal }) => (
                  <tr key={s.id} className="click" onClick={() => setOpen(s)}>
                    <td><div className="row"><Avatar s={s} /><div><b>{fullName(s)}</b>{riskIds.has(s.id) && <span className="chip red" style={{ marginLeft: 8 }}>xavf</span>}</div></div></td>
                    <td>{data.classes.find((c) => c.id === s.classId)?.name}</td>
                    <td className="hide-sm"><div>{s.parentName}</div><div className="small faint">{s.parentPhone}</div></td>
                    <td className="num"><b style={{ color: gradeColor(a) }}>{avgLabel(a)}</b></td>
                    <td className="num"><span className={att < 85 ? 'neg' : ''}>{att}%</span></td>
                    {!isTeacher && <td className="num"><span className={bal < 0 ? 'neg' : 'faint'}>{bal === 0 ? '0' : fmt(bal, { compact: true, sign: true })}</span></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="small faint" style={{ marginTop: 10 }}>{rows.length} ta o'quvchi</div>
      </div>

      {open && <StudentCard student={open} onClose={() => setOpen(null)} onEdit={isTeacher ? undefined : () => { setForm({ s: open }); setOpen(null) }} />}
      {form && <StudentForm student={form.s} onClose={() => setForm(null)} />}
    </div>
  )
}

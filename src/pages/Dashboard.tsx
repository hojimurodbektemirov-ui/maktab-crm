import { useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, ClipboardCheck, Sparkles, UserPlus, Users, Wallet } from 'lucide-react'
import { useStore } from '../store'
import type { Page, Student } from '../types'
import {
  attendanceStats, attKey, balance, charged, currentMonth, findRisks, fmt, fullName, monthLabel, monthRange, pct, schoolDays, SLOTS, today, weekday,
} from '../utils'
import { BarChart } from '../components/Charts'
import { Progress, useCountUp } from '../components/ui'
import { Avatar, StudentCard } from '../components/StudentCard'
import { STAGES } from './Leads'

export function Dashboard({ go }: { go: (p: Page) => void }) {
  const { data } = useStore()
  const [open, setOpen] = useState<Student | null>(null)
  const t = today()
  const cm = currentMonth()

  const total = data.students.length
  const totalAnim = useCountUp(total)

  // Bugungi davomat
  const marked = data.students.filter((s) => data.attendance[attKey(t, s.id)])
  const presentToday = marked.filter((s) => data.attendance[attKey(t, s.id)] !== 'absent').length
  const attRate = marked.length ? pct(presentToday, marked.length) : null

  // Moliya
  const months = monthRange(data.settings.yearStart, cm)
  const income = months.map((m) => data.payments.filter((p) => p.date.startsWith(m)).reduce((a, p) => a + p.amount, 0))
  const expected = months.map((m) => data.students.reduce((a, s) => a + (charged(s, data, m) - charged(s, data, prevMonth(m))), 0))
  const monthIncome = income.at(-1) ?? 0
  const monthExpected = expected.at(-1) ?? 0
  const debt = data.students.reduce((a, s) => a + Math.min(0, balance(s, data)), 0)
  const debtors = data.students.filter((s) => balance(s, data) < 0).length
  const incomeAnim = useCountUp(monthIncome)

  const risks = useMemo(() => findRisks(data), [data])

  const funnel = STAGES.filter((s) => s.key !== 'lost').map((st, i, arr) => ({
    ...st,
    count: data.leads.filter((l) => arr.slice(i).some((x) => x.key === l.stage)).length,
  }))
  const newLeads = data.leads.filter((l) => l.stage === 'new').length

  // Bugungi darslar
  const wd = weekday(t)
  const nowSlot = SLOTS.findIndex((s, i) => i > 0 && s > new Date().toTimeString().slice(0, 5)) - 1
  const todayLessons = data.lessons.filter((l) => l.day === wd).sort((a, b) => a.slot - b.slot || a.classId.localeCompare(b.classId))
  const currentLessons = todayLessons.filter((l) => l.slot === (nowSlot > 0 ? nowSlot : 1))

  // Sinflar bo'yicha davomat (oxirgi 10 kun)
  const classAtt = data.classes.map((c) => {
    const st = data.students.filter((s) => s.classId === c.id)
    const days = schoolDays(10)
    const rates = st.map((s) => attendanceStats(s.id, data, days).rate)
    return { c, rate: rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : 0 }
  })

  const insight = risks.length
    ? `${new Set(risks.map((r) => r.studentId)).size} ta o'quvchida xavf signali bor. Eng muhimi: ${fullName(data.students.find((s) => s.id === risks[0].studentId)!)} (${risks[0].text.toLowerCase()}).`
    : "Barcha o'quvchilar yaxshi holatda. Xavf signallari yo'q."

  return (
    <div className="stack stagger">
      <div className="grid kpis">
        <div className="card glass kpi hero">
          <div className="kpi-top"><span>O'quvchilar</span><span className="kpi-icon" style={{ background: 'rgba(255,255,255,0.15)' }}><Users size={18} /></span></div>
          <div className="kpi-value">{Math.round(totalAnim)}</div>
          <div className="kpi-foot">{data.classes.length} ta sinf · {data.teachers.length} ta o'qituvchi</div>
        </div>
        <div className="card glass kpi">
          <div className="kpi-top"><span>Bugungi davomat</span><span className="kpi-icon" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}><ClipboardCheck size={18} /></span></div>
          <div className="kpi-value">{attRate === null ? '—' : `${attRate}%`}</div>
          <div className="kpi-foot">{attRate === null ? <button className="btn sm" onClick={() => go('attendance')}>Davomatni belgilash</button> : `${marked.length} / ${total} o'quvchi belgilangan`}</div>
        </div>
        <div className="card glass kpi">
          <div className="kpi-top"><span>{monthLabel(cm)} tushumi</span><span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent-2)' }}><Wallet size={18} /></span></div>
          <div className="kpi-value">{fmt(incomeAnim, { compact: true })}</div>
          <Progress value={pct(monthIncome, monthExpected)} color="var(--brand-yellow)" />
          <div className="kpi-foot">Rejaning {pct(monthIncome, monthExpected)}% · {fmt(monthExpected, { compact: true })} kutilmoqda</div>
        </div>
        <div className="card glass kpi">
          <div className="kpi-top"><span>Qarzdorlik</span><span className="kpi-icon" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}><AlertTriangle size={18} /></span></div>
          <div className="kpi-value neg">{fmt(-debt, { compact: true })}</div>
          <div className="kpi-foot"><button className="btn sm" onClick={() => go('payments')}>{debtors} ta qarzdor <ArrowRight /></button></div>
        </div>
      </div>

      <div className="card glass" style={{ display: 'flex', gap: 14, alignItems: 'center', background: 'linear-gradient(135deg, color-mix(in srgb, var(--p) 20%, transparent), color-mix(in srgb, var(--s) 8%, transparent)), var(--glass)' }}>
        <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent-2)', flex: 'none' }}><Sparkles size={18} /></span>
        <div className="grow"><b>AI yordamchi</b><div className="muted">{insight}</div></div>
        {risks.length > 0 && <button className="btn sm hide-sm" onClick={() => go('students')}>Ko'rish</button>}
      </div>

      <div className="grid cols-2">
        <div className="card glass">
          <div className="card-head"><div><h3>Tushum va reja</h3><div className="sub">O'quv yili boshidan, oylar bo'yicha</div></div></div>
          <BarChart labels={months.map((m) => monthLabel(m, true))} series={[{ name: 'Kutilgan', color: 'rgba(148,163,184,0.45)', values: expected }, { name: 'Tushgan', color: 'var(--p)', values: income }]} />
          <div className="legend" style={{ marginTop: 10 }}><span><i style={{ background: 'rgba(148,163,184,0.6)' }} />Kutilgan</span><span><i style={{ background: 'var(--p)' }} />Tushgan</span></div>
        </div>
        <div className="card glass">
          <div className="card-head"><div><h3>Xavf ostidagi o'quvchilar</h3><div className="sub">Davomat, baho va to'lov signallari</div></div><span className="chip red">{risks.length}</span></div>
          <div className="list" style={{ maxHeight: 300, overflowY: 'auto' }}>
            {risks.length === 0 && <div className="faint">Signal yo'q</div>}
            {risks.slice(0, 8).map((r, i) => {
              const s = data.students.find((x) => x.id === r.studentId)!
              return (
                <div key={i} className="risk" onClick={() => setOpen(s)}>
                  <Avatar s={s} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <b className="ellipsis" style={{ display: 'block' }}>{fullName(s)} <span className="faint small">{data.classes.find((c) => c.id === s.classId)?.name}</span></b>
                    <div className="small muted">{r.text}</div>
                  </div>
                  <span className="risk-dot" style={{ background: r.level === 'high' ? 'var(--red)' : 'var(--amber)', boxShadow: `0 0 10px ${r.level === 'high' ? 'var(--red)' : 'var(--amber)'}` }} />
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid cols-3">
        <div className="card glass">
          <div className="card-head"><div><h3>Qabul voronkasi</h3><div className="sub">{newLeads} ta yangi ariza</div></div><button className="icon-btn" onClick={() => go('leads')} aria-label="Qabul"><UserPlus /></button></div>
          <div className="stack" style={{ gap: 8 }}>
            {funnel.map((f) => (
              <div key={f.key} className="funnel-row">
                <span className="muted">{f.label}</span>
                <div className="funnel-bar" style={{ width: `${Math.max(4, pct(f.count, funnel[0].count))}%`, background: f.color, opacity: 0.85 }} />
                <b className="mono" style={{ textAlign: 'right' }}>{f.count}</b>
              </div>
            ))}
            <div className="small faint">Konversiya: {pct(funnel.at(-1)!.count, funnel[0].count)}% ariza shartnomagacha yetadi</div>
          </div>
        </div>
        <div className="card glass">
          <div className="card-head"><div><h3>Hozir darsda</h3><div className="sub">{nowSlot > 0 ? `${nowSlot}-soat, ${SLOTS[nowSlot]}` : 'Darslar boshlanmagan'}</div></div><span className="chip accent">{todayLessons.length} dars bugun</span></div>
          <div className="list">
            {currentLessons.length === 0 && <div className="faint">Bugun dars yo'q</div>}
            {currentLessons.map((l) => {
              const sub = data.subjects.find((s) => s.id === l.subjectId)!
              return (
                <div key={l.id} className="list-item">
                  <span className="cat-icon" style={{ background: `${sub.color}22`, color: sub.color, fontWeight: 700, fontSize: 12 }}>{data.classes.find((c) => c.id === l.classId)?.name}</span>
                  <div className="grow"><b>{sub.name}</b><div className="small faint">{data.teachers.find((x) => x.id === l.teacherId)?.name} · {l.room}</div></div>
                </div>
              )
            })}
          </div>
        </div>
        <div className="card glass">
          <div className="card-head"><div><h3>Sinflar davomati</h3><div className="sub">Oxirgi 10 o'quv kuni</div></div></div>
          <div className="stack" style={{ gap: 12 }}>
            {classAtt.map(({ c, rate }) => (
              <div key={c.id}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}><b>{c.name}</b><span className={`mono ${rate < 90 ? 'neg' : 'muted'}`}>{rate}%</span></div>
                <Progress value={rate} color={rate >= 95 ? 'var(--green)' : rate >= 90 ? 'var(--accent)' : 'var(--amber)'} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {open && <StudentCard student={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function prevMonth(m: string) {
  let [y, mm] = m.split('-').map(Number)
  mm--
  if (mm === 0) { mm = 12; y-- }
  return `${y}-${String(mm).padStart(2, '0')}`
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, ArrowUp, ClipboardCheck, Sparkles, Target, Users, Wallet } from 'lucide-react'
import { useStore } from '../store'
import type { AppData, Page, Student } from '../types'
import {
  attendanceStats, attKey, balance, charged, currentMonth, findRisks, fmt, fullName, monthLabel, monthRange, pct, schoolDays, SLOTS, today, weekday,
} from '../utils'
import { BarChart, FlowFunnel } from '../components/Charts'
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

      <AskAI data={data} insight={insight} go={go} />

      <div className="grid cols-2-eq flow-row">
        <div className="card glass">
          <div className="card-head"><div><h3>Qabul oqimi</h3><div className="sub">Arizadan shartnomagacha · {newLeads} ta yangi ariza</div></div><button className="btn sm" onClick={() => go('leads')}>Kanban <ArrowRight /></button></div>
          <FlowFunnel stages={funnel.map((f) => ({ label: f.label, count: f.count, color: f.color }))} />
          <div className="small faint" style={{ marginTop: 8 }}>Konversiya: {pct(funnel.at(-1)!.count, funnel[0].count)}% ariza shartnomagacha yetadi</div>
        </div>
        <GoalCard data={data} income={monthIncome} expected={monthExpected} />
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

      <div className="grid cols-2-eq">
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

const SUGGEST = ['Kim xavf ostida?', 'Bu oy reja qanday?', 'Bugungi davomat?', 'Eng ko\'p qarzdorlar', 'Qabul qanday ketyapti?']

/** "AI'dan so'rang" qatori — prototipda ma'lumotlardan qoidalar asosida javob */
function answer(q: string, data: AppData, insight: string): { text: string; page?: Page } {
  const t = q.toLowerCase()
  const cm = currentMonth()
  if (/xavf|risk|signal/.test(t)) return { text: insight, page: 'students' }
  if (/davomat|kelmadi|kelgan/.test(t)) {
    const d = today()
    const m = data.students.filter((s) => data.attendance[attKey(d, s.id)])
    const ab = m.filter((s) => data.attendance[attKey(d, s.id)] === 'absent')
    return { text: m.length ? `Bugun ${m.length} o'quvchi belgilangan, ${ab.length} tasi kelmagan (${pct(m.length - ab.length, m.length)}% davomat). ${ab.slice(0, 3).map(fullName).join(', ')}${ab.length > 3 ? ' va boshqalar' : ''} — ota-onalariga xabar yuborilgan.` : 'Bugun hali davomat belgilanmagan. Davomat bo\'limidan bir bosishda belgilash mumkin.', page: 'attendance' }
  }
  if (/qarz|to'lov|tolov/.test(t)) {
    const top = data.students.map((s) => ({ s, b: balance(s, data) })).filter((x) => x.b < 0).sort((a, b) => a.b - b.b).slice(0, 3)
    return { text: top.length ? `Eng katta qarzdorlar: ${top.map((x) => `${fullName(x.s)} (${fmt(-x.b, { compact: true })})`).join(', ')}. "Hammaga eslatma" tugmasi bilan Telegram orqali eslatish mumkin.` : 'Qarzdor o\'quvchi yo\'q 🎉', page: 'payments' }
  }
  if (/reja|oy|tushum/.test(t)) {
    const inc = data.payments.filter((p) => p.date.startsWith(cm)).reduce((a, p) => a + p.amount, 0)
    const exp = data.students.reduce((a, s) => a + monthlyDueSafe(s), 0)
    return { text: `${monthLabel(cm)} rejasi: ${fmt(inc, { compact: true })} tushdi, ${fmt(exp, { compact: true })} kutilmoqda (${pct(inc, exp)}%). Oy oxirigacha ${fmt(Math.max(0, exp - inc), { compact: true })} yig'ish kerak.`, page: 'payments' }
  }
  if (/qabul|ariza|lead/.test(t)) {
    const nw = data.leads.filter((l) => l.stage === 'new').length
    const ct = data.leads.filter((l) => l.stage === 'contract').length
    return { text: `${data.leads.length} ta arizadan ${ct} tasi shartnomaga yetgan, ${nw} ta yangi ariza javob kutmoqda. Eng samarali kanal — tavsiya orqali kelganlar.`, page: 'leads' }
  }
  return { text: 'Hozircha xavf signallari, davomat, to\'lovlar, oylik reja va qabul bo\'yicha javob bera olaman. Masalan: "Bugungi davomat?"' }
}
const monthlyDueSafe = (s: Student) => Math.round((s.monthlyFee * (1 - s.discount / 100)) / 1000) * 1000

function AskAI({ data, insight, go }: { data: AppData; insight: string; go: (p: Page) => void }) {
  const [q, setQ] = useState('')
  const [ans, setAns] = useState<{ q: string; text: string; page?: Page } | null>({ q: '', text: insight, page: 'students' })
  const [shown, setShown] = useState(insight.length)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])
  const ask = (text: string) => {
    if (!text.trim()) return
    const a = answer(text, data, insight)
    setAns({ q: text, ...a }); setShown(0); setQ('')
    clearInterval(timer.current)
    timer.current = window.setInterval(() => setShown((v) => { if (v >= a.text.length) { clearInterval(timer.current); return v } return v + 3 }), 16)
  }
  return (
    <div className="card glass ask-ai">
      <form className="ask-row" onSubmit={(e) => { e.preventDefault(); ask(q) }}>
        <span className="ask-ic"><Sparkles size={17} /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="AI'dan so'rang: “bu oy kim qarzdor?”" aria-label="AI'dan so'rash" />
        <button className="round-btn solid" type="submit" aria-label="So'rash" disabled={!q.trim()}><ArrowUp /></button>
      </form>
      <div className="ask-chips">{SUGGEST.map((x) => <button key={x} className="quick" onClick={() => ask(x)}>{x}</button>)}</div>
      {ans && (
        <div className="ask-answer" key={ans.q}>
          {ans.q && <div className="small faint">“{ans.q}”</div>}
          <div>{ans.text.slice(0, shown)}{shown < ans.text.length && <span className="caret" />}</div>
          {ans.page && shown >= ans.text.length && <button className="btn sm" onClick={() => go(ans.page!)}>Ochish <ArrowRight /></button>}
        </div>
      )}
    </div>
  )
}

/** Oylik to'lov rejasi + oy davomat kalendari */
function GoalCard({ data, income, expected }: { data: AppData; income: number; expected: number }) {
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth()
  const dim = new Date(y, m + 1, 0).getDate()
  const day = now.getDate()
  const expToday = Math.round((expected * day) / dim)
  const p = pct(income, expected)
  const pToday = pct(expToday, expected)
  const first = (new Date(y, m, 1).getDay() + 6) % 7
  const cells = Array.from({ length: first + dim }, (_, i) => (i < first ? null : i - first + 1))
  const rate = (d: number) => {
    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    let mk = 0, pr = 0
    for (const s of data.students) { const st = data.attendance[attKey(iso, s.id)]; if (st) { mk++; if (st !== 'absent') pr++ } }
    return mk ? pr / mk : null
  }
  return (
    <div className="card glass goal-card">
      <div className="card-head"><div><h3>{monthLabel(currentMonth())} rejasi</h3><div className="sub">Kontrakt tushumi, {day}-sanagacha</div></div><span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--p)' }}><Target size={18} /></span></div>
      <div className="goal-body">
        <div className="grow">
          <div className="goal-num">{fmt(income, { compact: true })}</div>
          <div className="small muted">Rejaning {p}% · oy tugashiga {dim - day} kun</div>
          <div className="goal-track">
            <div className="goal-fill" style={{ width: `${Math.min(100, p)}%` }} />
            <i className="goal-mark" style={{ left: `${Math.min(100, pToday)}%` }} />
          </div>
          <div className="row small faint" style={{ justifyContent: 'space-between' }}><span>Bugungacha kutilgan: {fmt(expToday, { compact: true })}</span><span>Reja: {fmt(expected, { compact: true })}</span></div>
          <div className={`chip ${income >= expToday ? 'green' : 'amber'}`} style={{ marginTop: 10 }}>{income >= expToday ? 'Rejadan oldinda' : `Rejadan ${fmt(expToday - income, { compact: true })} orqada`}</div>
        </div>
        <div className="mini-cal" aria-label="Oy bo'yicha davomat">
          {['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map((d) => <span key={d} className="mc-h">{d}</span>)}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />
            const r = d <= day ? rate(d) : null
            return <span key={i} className={`mc ${d === day ? 'today' : ''} ${d > day ? 'future' : ''}`} title={r === null ? undefined : `${Math.round(r * 100)}% davomat`}
              style={r === null ? undefined : { background: `color-mix(in srgb, var(--p) ${Math.round(25 + (r - 0.85) / 0.15 * 65)}%, transparent)` }}>{d}</span>
          })}
        </div>
      </div>
    </div>
  )
}

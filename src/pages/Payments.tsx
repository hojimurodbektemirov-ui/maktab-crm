import { useMemo, useState } from 'react'
import { BellRing, Download, Plus, Search } from 'lucide-react'
import { useStore } from '../store'
import type { PayMethod, Payment, Student } from '../types'
import { balance, currentMonth, dateLabel, download, fmt, fullName, makeMessage, monthLabel, monthlyDue, today, uid } from '../utils'
import { Donut } from '../components/Charts'
import { Modal, MoneyInput, Tabs } from '../components/ui'
import { Avatar, StudentCard } from '../components/StudentCard'

const METHODS: PayMethod[] = ['Payme', 'Click', 'Uzum', 'Naqd', 'Bank']
const METHOD_COLORS: Record<PayMethod, string> = { Payme: '#0ea5e9', Click: '#14b8a6', Uzum: '#a855f7', Naqd: '#2eb43f', Bank: '#f6cb16' }
type View = 'debtors' | 'history'

export function Payments() {
  const { data, update, toast } = useStore()
  const [view, setView] = useState<View>('debtors')
  const [add, setAdd] = useState<{ studentId?: string } | null>(null)
  const [open, setOpen] = useState<Student | null>(null)
  const [q, setQ] = useState('')
  const cm = currentMonth()

  const monthPays = data.payments.filter((p) => p.date.startsWith(cm))
  const monthSum = monthPays.reduce((a, p) => a + p.amount, 0)
  const yearSum = data.payments.reduce((a, p) => a + p.amount, 0)
  const byMethod = METHODS.map((m) => ({ name: m, color: METHOD_COLORS[m], value: monthPays.filter((p) => p.method === m).reduce((a, p) => a + p.amount, 0) })).filter((x) => x.value)
  const online = byMethod.filter((x) => x.name !== 'Naqd' && x.name !== 'Bank').reduce((a, x) => a + x.value, 0)

  const debtors = useMemo(() => data.students
    .map((s) => ({ s, bal: balance(s, data), due: monthlyDue(s) }))
    .filter((x) => x.bal < 0)
    .sort((a, b) => a.bal - b.bal), [data])
  const totalDebt = debtors.reduce((a, x) => a + x.bal, 0)
  const remindedToday = new Set(data.messages.filter((m) => m.kind === 'payment' && m.date === today()).map((m) => m.studentId))

  const remind = (ids: string[]) => {
    update((d) => {
      for (const id of ids) {
        const s = d.students.find((x) => x.id === id)!
        const bal = balance(s, d)
        d.messages.push(makeMessage(id, 'payment', `💳 Hurmatli ${s.parentName}!\n${s.firstName} uchun to'lov: ${fmt(-bal)}.\nPayme, Click yoki Uzum orqali shu xabardagi tugma bilan to'lashingiz mumkin.`))
      }
    })
    toast(`${ids.length} ta ota-onaga to'lov eslatmasi ketdi (demo)`)
  }

  const history = [...data.payments]
    .filter((p) => { const s = data.students.find((x) => x.id === p.studentId); return !q || (s && fullName(s).toLowerCase().includes(q.toLowerCase())) })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 80)

  const exportCsv = () => {
    const lines = data.payments.map((p) => { const s = data.students.find((x) => x.id === p.studentId); return [p.date, s ? fullName(s) : '', data.classes.find((c) => c.id === s?.classId)?.name, p.amount, p.method, p.note ?? ''].map((v) => `"${v}"`).join(',') })
    download('tolovlar.csv', '﻿' + ['Sana,O\'quvchi,Sinf,Summa,Usul,Izoh', ...lines].join('\n'), 'text/csv')
  }

  return (
    <div className="stack page">
      <div className="grid kpis">
        <div className="card glass kpi hero"><div className="kpi-top"><span>{monthLabel(cm)} tushumi</span></div><div className="kpi-value">{fmt(monthSum, { compact: true })}</div><div className="kpi-foot">{monthPays.length} ta to'lov</div></div>
        <div className="card glass kpi"><div className="kpi-top"><span>O'quv yili tushumi</span></div><div className="kpi-value">{fmt(yearSum, { compact: true })}</div><div className="kpi-foot">{monthLabel(data.settings.yearStart)} dan beri</div></div>
        <div className="card glass kpi"><div className="kpi-top"><span>Umumiy qarzdorlik</span></div><div className="kpi-value neg">{fmt(-totalDebt, { compact: true })}</div><div className="kpi-foot">{debtors.length} ta o'quvchi</div></div>
        <div className="card glass kpi"><div className="kpi-top"><span>Onlayn to'lovlar ulushi</span></div><div className="kpi-value">{monthSum ? Math.round((online / monthSum) * 100) : 0}%</div><div className="kpi-foot">Payme, Click, Uzum</div></div>
      </div>

      <div className="grid cols-2">
        <div className="card glass">
          <div className="toolbar" style={{ marginBottom: 12 }}>
            <Tabs<View> value={view} onChange={setView} options={[{ value: 'debtors', label: `Qarzdorlar (${debtors.length})` }, { value: 'history', label: "To'lovlar tarixi" }]} />
            <div className="grow" />
            {view === 'debtors' ? (
              <button className="btn" onClick={() => remind(debtors.map((x) => x.s.id))} disabled={!debtors.length}><BellRing /> Hammaga eslatma</button>
            ) : (
              <button className="icon-btn" onClick={exportCsv} aria-label="CSV eksport" title="Excel (CSV) yuklab olish"><Download /></button>
            )}
            <button className="btn primary" onClick={() => setAdd({})}><Plus /> To'lov</button>
          </div>

          {view === 'debtors' && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>O'quvchi</th><th className="num">Qarz</th><th className="num hide-sm">Oylar</th><th /></tr></thead>
                <tbody>
                  {debtors.map(({ s, bal, due }) => (
                    <tr key={s.id} className="click" onClick={() => setOpen(s)}>
                      <td><div className="row"><Avatar s={s} /><div><b>{fullName(s)}</b><div className="small faint">{data.classes.find((c) => c.id === s.classId)?.name} · {s.parentPhone}</div></div></div></td>
                      <td className="num"><b className="neg">{fmt(-bal)}</b></td>
                      <td className="num hide-sm"><span className={`chip ${-bal >= due * 2 ? 'red' : 'amber'}`}>{(-bal / due).toFixed(1).replace('.0', '').replace('.', ',')} oy</span></td>
                      <td className="num" onClick={(e) => e.stopPropagation()}>
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                          <button className="btn sm" disabled={remindedToday.has(s.id)} onClick={() => remind([s.id])}>{remindedToday.has(s.id) ? 'Yuborildi' : 'Eslatma'}</button>
                          <button className="btn sm primary" onClick={() => setAdd({ studentId: s.id })}>To'lov</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {view === 'history' && (
            <>
              <div className="search" style={{ marginBottom: 10 }}><Search /><input className="input" placeholder="O'quvchi ismi" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <div className="list">
                {history.map((p) => {
                  const s = data.students.find((x) => x.id === p.studentId)
                  if (!s) return null
                  return (
                    <div key={p.id} className="list-item">
                      <Avatar s={s} />
                      <div className="grow" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{fullName(s)}</b><div className="small faint">{dateLabel(p.date)} · {p.note}</div></div>
                      <span className="chip" style={{ background: `${METHOD_COLORS[p.method]}22`, color: METHOD_COLORS[p.method] }}>{p.method}</span>
                      <b className="amount pos">{fmt(p.amount, { compact: true })}</b>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <div className="card glass">
          <div className="card-head"><div><h3>To'lov usullari</h3><div className="sub">{monthLabel(cm)}</div></div></div>
          <Donut items={byMethod} format={(n) => fmt(n, { compact: true })} centerLabel="Bu oy" />
          <div className="legend" style={{ justifyContent: 'center', marginTop: 14 }}>
            {byMethod.map((m) => <span key={m.name}><i style={{ background: m.color }} />{m.name}</span>)}
          </div>
          <div className="small faint" style={{ marginTop: 16 }}>Haqiqiy tizimda Payme/Click/Uzum to'lovi o'quvchi hisobiga avtomatik tushadi. Prototipda to'lov qo'lda kiritiladi.</div>
        </div>
      </div>

      {add && <PaymentForm studentId={add.studentId} onClose={() => setAdd(null)} />}
      {open && <StudentCard student={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function PaymentForm({ studentId, onClose }: { studentId?: string; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const sorted = [...data.students].sort((a, b) => fullName(a).localeCompare(fullName(b)))
  const first = data.students.find((s) => s.id === studentId) ?? sorted[0]
  const [f, setF] = useState<Payment>({ id: uid(), studentId: first?.id ?? '', amount: first ? Math.max(monthlyDue(first), -Math.min(0, balance(first, data))) : 0, date: today(), method: 'Payme', note: `${currentMonth()} oyi uchun` })
  const s = data.students.find((x) => x.id === f.studentId)
  const bal = s ? balance(s, data) : 0
  const save = () => {
    if (!f.amount || !s) return
    update((d) => {
      d.payments.push(f)
      d.messages.push(makeMessage(s.id, 'payment', `✅ To'lov qabul qilindi: ${fmt(f.amount)} (${f.method}).\nRahmat, ${s.parentName}!`))
    })
    toast("To'lov saqlandi, ota-onaga kvitansiya ketdi")
    onClose()
  }
  return (
    <Modal title="To'lov qabul qilish" onClose={onClose} footer={<><button className="btn ghost" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save} disabled={!f.amount}>Saqlash</button></>}>
      <div className="form-grid">
        <label className="field full"><span>O'quvchi</span>
          <select className="select input" value={f.studentId} onChange={(e) => { const n = data.students.find((x) => x.id === e.target.value)!; setF({ ...f, studentId: n.id, amount: Math.max(monthlyDue(n), -Math.min(0, balance(n, data))) }) }}>
            {sorted.map((x) => <option key={x.id} value={x.id}>{fullName(x)} — {data.classes.find((c) => c.id === x.classId)?.name}</option>)}
          </select>
        </label>
        {s && <div className="full small muted">Oylik: {fmt(monthlyDue(s))} · Joriy balans: <b className={bal < 0 ? 'neg' : 'pos'}>{fmt(bal, { sign: true })}</b></div>}
        <label className="field full"><span>Summa</span><MoneyInput className="input amount-input" value={f.amount} onChange={(n) => setF({ ...f, amount: n })} autoFocus /></label>
        <label className="field"><span>Usul</span><select className="select input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value as PayMethod })}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="field"><span>Sana</span><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
        <label className="field full"><span>Izoh</span><input className="input" value={f.note ?? ''} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
      </div>
    </Modal>
  )
}

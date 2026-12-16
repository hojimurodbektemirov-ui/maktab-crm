import { useState } from 'react'
import { MessageCircle, Pencil, Phone, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Student } from '../types'
import {
  attendanceStats, attKey, avaColor, avg, avgLabel, balance, charged, findRisks, fmt, fullName, gradeColor, initials,
  makeMessage, monthlyDue, paidBy, schoolDays, shortDate, uid,
} from '../utils'
import { Modal, MoneyInput, Tabs } from './ui'

export function Avatar({ s, lg }: { s: Student; lg?: boolean }) {
  const c = avaColor(s.id)
  return <span className={`stu-ava ${lg ? 'lg' : ''}`} style={{ background: `${c}26`, color: c, boxShadow: `inset 0 0 0 1px ${c}40` }}>{initials(s)}</span>
}

type Tab = 'info' | 'grades' | 'att' | 'pay'

export function StudentCard({ student, onClose, onEdit }: { student: Student; onClose: () => void; onEdit?: () => void }) {
  const { data, update, toast } = useStore()
  const [tab, setTab] = useState<Tab>('info')
  const s = data.students.find((x) => x.id === student.id) ?? student
  const cls = data.classes.find((c) => c.id === s.classId)
  const gs = data.grades.filter((g) => g.studentId === s.id)
  const days = schoolDays(25)
  const att = attendanceStats(s.id, data, days)
  const bal = balance(s, data)
  const risks = findRisks(data).filter((r) => r.studentId === s.id)

  const bySubject = data.subjects
    .map((sub) => ({ sub, list: gs.filter((g) => g.subjectId === sub.id).sort((a, b) => a.date.localeCompare(b.date)) }))
    .filter((x) => x.list.length)

  const notify = () => {
    const text = `Assalomu alaykum, ${s.parentName}!\n${s.firstName}ning o'rtacha bahosi: ${avgLabel(avg(gs))}, davomati: ${att.rate}%.${bal < 0 ? `\nTo'lov bo'yicha qarzdorlik: ${fmt(-bal)}.` : ''}\nSavollar bo'lsa, sinf rahbariga yozing.`
    update((d) => void d.messages.push(makeMessage(s.id, 'custom', text)))
    toast("Ota-onaga Telegram xabar yuborildi (demo)")
  }

  return (
    <Modal title="O'quvchi kartasi" onClose={onClose}>
      <div className="row" style={{ gap: 14, marginBottom: 16 }}>
        <Avatar s={s} lg />
        <div className="grow">
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>{fullName(s)}</div>
          <div className="muted small">{cls?.name} sinf · {s.birthDate.slice(0, 4)}-yil · {s.gender === 'm' ? "o'g'il" : 'qiz'} bola</div>
        </div>
        {onEdit && <button className="icon-btn" onClick={onEdit} aria-label="Tahrirlash"><Pencil /></button>}
      </div>

      {risks.length > 0 && (
        <div className="card" style={{ background: 'var(--red-soft)', padding: 12, marginBottom: 14 }}>
          <b className="neg small">Xavf signali</b>
          {risks.map((r) => <div key={r.kind} className="small">{r.text}</div>)}
        </div>
      )}

      <div className="grid cols-3" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 16 }}>
        <div className="card" style={{ background: 'var(--input)', padding: 12 }}>
          <div className="faint small">O'rtacha baho</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: gradeColor(avg(gs)) }}>{avgLabel(avg(gs))}</div>
        </div>
        <div className="card" style={{ background: 'var(--input)', padding: 12 }}>
          <div className="faint small">Davomat</div>
          <div style={{ fontSize: 20, fontWeight: 700 }} className={att.rate < 85 ? 'neg' : ''}>{att.rate}%</div>
        </div>
        <div className="card" style={{ background: 'var(--input)', padding: 12 }}>
          <div className="faint small">Balans</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 3 }} className={bal < 0 ? 'neg' : 'pos'}>{fmt(bal, { compact: true, sign: true })}</div>
        </div>
      </div>

      <Tabs<Tab> value={tab} onChange={setTab} options={[{ value: 'info', label: 'Umumiy' }, { value: 'grades', label: 'Baholar' }, { value: 'att', label: 'Davomat' }, { value: 'pay', label: "To'lovlar" }]} />

      <div style={{ marginTop: 14, minHeight: 180 }}>
        {tab === 'info' && (
          <div className="stack" style={{ gap: 10 }}>
            <div className="row"><span className="faint" style={{ width: 130 }}>Ota-ona</span><b>{s.parentName}</b></div>
            <div className="row"><span className="faint" style={{ width: 130 }}>Telefon</span><a href={`tel:${s.parentPhone.replace(/\s/g, '')}`} className="row" style={{ color: 'inherit' }}><Phone size={14} /> {s.parentPhone}</a></div>
            <div className="row"><span className="faint" style={{ width: 130 }}>Sinf rahbari</span>{data.teachers.find((t) => t.id === cls?.teacherId)?.name}</div>
            <div className="row"><span className="faint" style={{ width: 130 }}>Oylik kontrakt</span>{fmt(s.monthlyFee)}{s.discount > 0 && <span className="chip accent">−{s.discount}% {s.discountReason}</span>}</div>
            <div className="row"><span className="faint" style={{ width: 130 }}>Qabul qilingan</span>{s.enrolledAt}</div>
            {s.notes && <div className="row"><span className="faint" style={{ width: 130 }}>Izoh</span>{s.notes}</div>}
            <div><button className="btn sm" onClick={notify}><MessageCircle /> Ota-onaga holat haqida yozish</button></div>
          </div>
        )}
        {tab === 'grades' && (
          <div className="stack" style={{ gap: 8 }}>
            {bySubject.length === 0 && <div className="faint">Hali baho yo'q</div>}
            {bySubject.map(({ sub, list }) => (
              <div key={sub.id} className="row" style={{ alignItems: 'center' }}>
                <span style={{ width: 130 }} className="ellipsis">{sub.name}</span>
                <div className="row grow" style={{ gap: 4, flexWrap: 'wrap' }}>
                  {list.slice(-10).map((g) => <span key={g.id} className={`g-cell g-${g.value}`} style={{ width: 28, height: 28, fontSize: 12 }} title={shortDate(g.date)}>{g.value}</span>)}
                </div>
                <b style={{ color: gradeColor(avg(list)) }}>{avgLabel(avg(list))}</b>
              </div>
            ))}
          </div>
        )}
        {tab === 'att' && (
          <div>
            <div className="small muted" style={{ marginBottom: 10 }}>Oxirgi 25 o'quv kuni: {att.present} keldi, {att.late} kechikdi, {att.absent} kelmadi</div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
              {days.map((d) => {
                const st = data.attendance[attKey(d, s.id)]
                const bg = st === 'present' ? 'var(--green)' : st === 'absent' ? 'var(--red)' : st === 'late' ? 'var(--amber)' : 'var(--input)'
                return <span key={d} title={`${shortDate(d)}: ${st === 'present' ? 'keldi' : st === 'absent' ? 'kelmadi' : st === 'late' ? 'kechikdi' : 'belgilanmagan'}`} style={{ width: 22, height: 22, borderRadius: 6, background: bg, opacity: st ? 0.85 : 1, border: '1px solid var(--border)' }} />
              })}
            </div>
          </div>
        )}
        {tab === 'pay' && (
          <div className="stack" style={{ gap: 8 }}>
            <div className="small muted">Hisoblangan: {fmt(charged(s, data))} · To'langan: {fmt(paidBy(s.id, data))} · Oyiga: {fmt(monthlyDue(s))}</div>
            {data.payments.filter((p) => p.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date)).map((p) => (
              <div key={p.id} className="row" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <span className="grow">{p.date} <span className="chip accent">{p.method}</span></span>
                <b className="pos">{fmt(p.amount)}</b>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

export function StudentForm({ student, onClose, defaultClassId, prefill }: { student?: Student; onClose: () => void; defaultClassId?: string; prefill?: Partial<Student> }) {
  const { data, update, toast } = useStore()
  const cls0 = data.classes.find((c) => c.id === (student?.classId ?? defaultClassId)) ?? data.classes[0]
  const [f, setF] = useState<Student>(
    student ?? {
      id: uid(), firstName: '', lastName: '', classId: cls0?.id ?? '', gender: 'm', birthDate: '', parentName: '', parentPhone: '+998 ',
      monthlyFee: data.students.find((x) => x.classId === cls0?.id)?.monthlyFee ?? 3_000_000, discount: 0, enrolledAt: new Date().toISOString().slice(0, 10), ...prefill,
    },
  )
  const set = (p: Partial<Student>) => setF((x) => ({ ...x, ...p }))
  const valid = f.firstName.trim() && f.lastName.trim() && f.classId

  const save = () => {
    if (!valid) return
    update((d) => {
      const i = d.students.findIndex((x) => x.id === f.id)
      if (i >= 0) d.students[i] = f
      else d.students.push(f)
    })
    toast(student ? "O'quvchi ma'lumoti yangilandi" : "Yangi o'quvchi qo'shildi")
    onClose()
  }
  const remove = () => {
    if (!student || !confirm(`${fullName(student)} o'chirilsinmi? Baholar, davomat va to'lovlar ham o'chadi.`)) return
    update((d) => {
      d.students = d.students.filter((x) => x.id !== student.id)
      d.grades = d.grades.filter((g) => g.studentId !== student.id)
      d.payments = d.payments.filter((p) => p.studentId !== student.id)
    })
    toast("O'quvchi o'chirildi")
    onClose()
  }

  return (
    <Modal title={student ? "O'quvchini tahrirlash" : "Yangi o'quvchi"} onClose={onClose}
      footer={<>
        {student && <button className="btn danger" onClick={remove} style={{ marginRight: 'auto' }}><Trash2 /> O'chirish</button>}
        <button className="btn ghost" onClick={onClose}>Bekor qilish</button>
        <button className="btn primary" onClick={save} disabled={!valid}>Saqlash</button>
      </>}>
      <div className="form-grid">
        <label className="field"><span>Ism</span><input className="input" value={f.firstName} onChange={(e) => set({ firstName: e.target.value })} autoFocus /></label>
        <label className="field"><span>Familiya</span><input className="input" value={f.lastName} onChange={(e) => set({ lastName: e.target.value })} /></label>
        <label className="field"><span>Sinf</span>
          <select className="select input" value={f.classId} onChange={(e) => set({ classId: e.target.value })}>
            {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="field"><span>Jinsi</span>
          <select className="select input" value={f.gender} onChange={(e) => set({ gender: e.target.value as 'm' | 'f' })}>
            <option value="m">O'g'il bola</option><option value="f">Qiz bola</option>
          </select>
        </label>
        <label className="field"><span>Tug'ilgan sana</span><input className="input" type="date" value={f.birthDate} onChange={(e) => set({ birthDate: e.target.value })} /></label>
        <label className="field"><span>Qabul sanasi</span><input className="input" type="date" value={f.enrolledAt} onChange={(e) => set({ enrolledAt: e.target.value })} /></label>
        <label className="field"><span>Ota-ona (F.I.)</span><input className="input" value={f.parentName} onChange={(e) => set({ parentName: e.target.value })} /></label>
        <label className="field"><span>Telefon</span><input className="input" value={f.parentPhone} onChange={(e) => set({ parentPhone: e.target.value })} /></label>
        <label className="field"><span>Oylik kontrakt, so'm</span><MoneyInput value={f.monthlyFee} onChange={(n) => set({ monthlyFee: n })} /></label>
        <label className="field"><span>Chegirma, %</span><input className="input" type="number" min={0} max={100} value={f.discount} onChange={(e) => set({ discount: Math.max(0, Math.min(100, Number(e.target.value))) })} /></label>
        {f.discount > 0 && <label className="field full"><span>Chegirma sababi</span><input className="input" value={f.discountReason ?? ''} onChange={(e) => set({ discountReason: e.target.value })} placeholder="Aka-uka, a'lochi, xodim farzandi…" /></label>}
        <label className="field full"><span>Izoh</span><textarea className="input" rows={2} value={f.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} placeholder="Allergiya, alohida e'tibor…" /></label>
      </div>
    </Modal>
  )
}

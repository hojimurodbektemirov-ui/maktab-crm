import { useState } from 'react'
import { ArrowRight, GraduationCap, Phone, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Lead, LeadSource, LeadStage, Student } from '../types'
import { dateLabel, pct, today, uid } from '../utils'
import { Modal } from '../components/ui'
import { StudentForm } from '../components/StudentCard'

// eslint-disable-next-line react-refresh/only-export-components
export const STAGES: { key: LeadStage; label: string; color: string }[] = [
  { key: 'new', label: 'Yangi ariza', color: '#0ea5e9' },
  { key: 'meeting', label: 'Suhbat', color: '#14b8a6' },
  { key: 'test', label: 'Kirish testi', color: '#f6cb16' },
  { key: 'contract', label: 'Shartnoma', color: '#2eb43f' },
  { key: 'lost', label: 'Rad etildi', color: '#64748b' },
]
const SOURCES: LeadSource[] = ['Instagram', 'Telegram', 'Tavsiya', 'Sayt', 'Banner']
const CHANCE: Record<LeadStage, number> = { new: 10, meeting: 35, test: 60, contract: 100, lost: 0 }

/** Arizaning "harorati": bosqich va yangiligiga qarab */
function temp(l: Lead): { label: string; color: string } {
  const age = (Date.now() - new Date(l.createdAt).getTime()) / 86400000
  if (l.stage === 'contract') return { label: 'Yopildi', color: 'var(--green)' }
  if (l.stage === 'lost') return { label: 'Sovuq', color: '#64748b' }
  if (l.stage === 'test' || age < 4) return { label: 'Issiq', color: 'var(--red)' }
  if (age < 14) return { label: 'Iliq', color: 'var(--amber)' }
  return { label: 'Sovuq', color: '#38bdf8' }
}

export function Leads() {
  const { data, update, toast } = useStore()
  const [edit, setEdit] = useState<Lead | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<LeadStage | null>(null)
  const [enroll, setEnroll] = useState<Lead | null>(null)

  const move = (id: string, stage: LeadStage) => {
    update((d) => {
      const l = d.leads.find((x) => x.id === id)
      if (l) l.stage = stage
    })
    const l = data.leads.find((x) => x.id === id)
    if (l && stage === 'contract') {
      toast('Shartnoma! Endi o\'quvchi sifatida qo\'shing')
      setEnroll({ ...l, stage })
    }
  }

  const bySource = SOURCES.map((src) => {
    const all = data.leads.filter((l) => l.source === src)
    return { src, all: all.length, won: all.filter((l) => l.stage === 'contract').length }
  }).filter((x) => x.all)

  return (
    <div className="stack page">
      <div className="toolbar">
        <div className="muted grow">Kartani ustunlar orasida suring yoki bosib tahrirlang. "Shartnoma"ga o'tganda o'quvchi kartasi ochiladi.</div>
        <button className="btn primary" onClick={() => setEdit({ id: uid(), childName: '', parentName: '', phone: '+998 ', grade: 1, source: 'Instagram', stage: 'new', createdAt: today() })}><Plus /> Yangi ariza</button>
      </div>

      <div className="kanban">
        {STAGES.map((st) => {
          const items = data.leads.filter((l) => l.stage === st.key).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          return (
            <div key={st.key} className={`kan-col glass ${over === st.key ? 'drop' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOver(st.key) }}
              onDragLeave={() => setOver(null)}
              onDrop={() => { if (drag) move(drag, st.key); setDrag(null); setOver(null) }}>
              <div className="kan-line" style={{ background: st.color, boxShadow: `0 0 12px ${st.color}` }} />
              <div className="kan-head"><span>{st.label}</span><span className="kan-count">{items.length}</span></div>
              <div className="small faint" style={{ marginTop: -6 }}>{st.key === 'lost' ? 'Yopilgan' : `${CHANCE[st.key]}% ehtimol`}</div>
              {items.map((l) => (
                <div key={l.id} className="lead-card" draggable onDragStart={() => setDrag(l.id)} onDragEnd={() => setDrag(null)} onClick={() => setEdit(l)} style={{ opacity: drag === l.id ? 0.5 : 1 }}>
                  <div className="row small" style={{ justifyContent: 'space-between' }}><span className="temp" style={{ color: temp(l).color }}><i style={{ background: temp(l).color }} />{temp(l).label}</span><span className="faint">{dateLabel(l.createdAt)}</span></div>
                  <b className="ellipsis">{l.childName} <span className="faint small">· {l.grade}-sinf</span></b>
                  <div className="small muted">{l.parentName} · {l.source}</div>
                  <div className="lead-prog"><i style={{ width: `${CHANCE[st.key]}%`, background: st.color }} /></div>
                  {l.nextStep && <div className="small" style={{ color: st.color }}>→ {l.nextStep}</div>}
                  {st.key !== 'contract' && st.key !== 'lost' && (
                    <button className="btn sm" onClick={(e) => { e.stopPropagation(); move(l.id, STAGES[STAGES.findIndex((x) => x.key === st.key) + 1].key) }}>
                      Keyingi bosqich <ArrowRight />
                    </button>
                  )}
                </div>
              ))}
              {st.key !== 'lost' && <button className="kan-add" onClick={() => setEdit({ id: uid(), childName: '', parentName: '', phone: '+998 ', grade: 1, source: 'Instagram', stage: st.key, createdAt: today() })}><Plus size={14} /> Ariza qo'shish</button>}
            </div>
          )
        })}
      </div>

      <div className="card glass">
        <div className="card-head"><div><h3>Qaysi kanal ishlayapti</h3><div className="sub">Arizalar va shartnomagacha yetganlar</div></div></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Kanal</th><th className="num">Arizalar</th><th className="num">Shartnoma</th><th className="num">Konversiya</th></tr></thead>
            <tbody>
              {bySource.sort((a, b) => b.all - a.all).map((x) => (
                <tr key={x.src}><td><b>{x.src}</b></td><td className="num">{x.all}</td><td className="num">{x.won}</td><td className="num"><span className={`chip ${pct(x.won, x.all) >= 20 ? 'green' : 'amber'}`}>{pct(x.won, x.all)}%</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {edit && <LeadForm lead={edit} onClose={() => setEdit(null)} onEnroll={(l) => { setEdit(null); setEnroll(l) }} />}
      {enroll && <EnrollFromLead lead={enroll} onClose={() => setEnroll(null)} />}
    </div>
  )
}

function EnrollFromLead({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { data } = useStore()
  const [first, ...rest] = lead.childName.split(' ')
  const cls = data.classes.reduce((best, c) => (Math.abs(c.grade - lead.grade) < Math.abs(best.grade - lead.grade) ? c : best), data.classes[0])
  const prefill: Partial<Student> = {
    firstName: first ?? '', lastName: rest.join(' '), classId: cls?.id, parentName: lead.parentName, parentPhone: lead.phone,
    monthlyFee: data.students.find((s) => s.classId === cls?.id)?.monthlyFee ?? 3_000_000, enrolledAt: today(),
  }
  return <StudentForm onClose={onClose} prefill={prefill} />
}

function LeadForm({ lead, onClose, onEnroll }: { lead: Lead; onClose: () => void; onEnroll: (l: Lead) => void }) {
  const { data, update, toast } = useStore()
  const [f, setF] = useState<Lead>(lead)
  const exists = data.leads.some((l) => l.id === lead.id)
  const set = (p: Partial<Lead>) => setF((x) => ({ ...x, ...p }))
  const save = () => {
    if (!f.childName.trim()) return
    update((d) => {
      const i = d.leads.findIndex((x) => x.id === f.id)
      if (i >= 0) d.leads[i] = f
      else d.leads.push(f)
    })
    toast(exists ? 'Ariza yangilandi' : "Yangi ariza qo'shildi")
    onClose()
  }
  return (
    <Modal title={exists ? 'Ariza' : 'Yangi ariza'} onClose={onClose}
      footer={<>
        {exists && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={() => { update((d) => void (d.leads = d.leads.filter((x) => x.id !== f.id))); onClose() }}><Trash2 /> O'chirish</button>}
        {exists && f.stage === 'contract' && <button className="btn" onClick={() => onEnroll(f)}><GraduationCap /> O'quvchi qilish</button>}
        <button className="btn primary" onClick={save}>Saqlash</button>
      </>}>
      <div className="form-grid">
        <label className="field"><span>Farzand ismi</span><input className="input" value={f.childName} onChange={(e) => set({ childName: e.target.value })} autoFocus /></label>
        <label className="field"><span>Sinf</span><input className="input" type="number" min={1} max={11} value={f.grade} onChange={(e) => set({ grade: Number(e.target.value) })} /></label>
        <label className="field"><span>Ota-ona</span><input className="input" value={f.parentName} onChange={(e) => set({ parentName: e.target.value })} /></label>
        <label className="field"><span>Telefon</span>
          <div className="row"><input className="input" value={f.phone} onChange={(e) => set({ phone: e.target.value })} /><a className="icon-btn" href={`tel:${f.phone.replace(/\s/g, '')}`} aria-label="Qo'ng'iroq"><Phone /></a></div>
        </label>
        <label className="field"><span>Manba</span>
          <select className="select input" value={f.source} onChange={(e) => set({ source: e.target.value as LeadSource })}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
        </label>
        <label className="field"><span>Bosqich</span>
          <select className="select input" value={f.stage} onChange={(e) => set({ stage: e.target.value as LeadStage })}>{STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
        </label>
        <label className="field full"><span>Keyingi qadam</span><input className="input" value={f.nextStep ?? ''} onChange={(e) => set({ nextStep: e.target.value })} placeholder="Ertaga 10:00 da qo'ng'iroq qilish" /></label>
        <label className="field full"><span>Izoh</span><textarea className="input" rows={2} value={f.note ?? ''} onChange={(e) => set({ note: e.target.value })} /></label>
      </div>
    </Modal>
  )
}

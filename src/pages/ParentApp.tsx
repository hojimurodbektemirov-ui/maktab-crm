import { useEffect, useRef, useState } from 'react'
import { Bot, CalendarDays, CreditCard, Home, Send, Star } from 'lucide-react'
import { useStore } from '../store'
import type { AppData, Student } from '../types'
import {
  attendanceStats, attKey, avg, avgLabel, balance, fmt, fullName, makeMessage, monthlyDue, schoolDays, shortDate, SLOTS, today, weekday, DAYS,
} from '../utils'
import { Tabs } from '../components/ui'

type Mode = 'bot' | 'mini'
type MiniTab = 'home' | 'grades' | 'pay' | 'sched'

// eslint-disable-next-line react-refresh/only-export-components
export function dailySummary(s: Student, data: AppData) {
  const t = today()
  const st = data.attendance[attKey(t, s.id)]
  const gs = data.grades.filter((g) => g.studentId === s.id && g.date === t)
  const tomorrow = weekday(t) >= 6 ? 1 : weekday(t) + 1
  const lessons = data.lessons.filter((l) => l.classId === s.classId && l.day === tomorrow).sort((a, b) => a.slot - b.slot)
  const bal = balance(s, data)
  const lines = [
    `📚 ${s.firstName}ning kuni, ${shortDate(t)}`,
    '',
    `Davomat: ${st === 'present' ? 'keldi ✅' : st === 'late' ? 'kechikib keldi ⏰' : st === 'absent' ? 'kelmadi ❌' : 'hali belgilanmagan'}`,
    gs.length ? `Bugungi baholar: ${gs.map((g) => `${data.subjects.find((x) => x.id === g.subjectId)?.name} ${g.value}`).join(', ')}` : 'Bugun baho olmadi',
    `Ertaga (${DAYS[tomorrow]}): ${[...new Set(lessons.map((l) => data.subjects.find((x) => x.id === l.subjectId)?.name))].join(', ') || 'dars yo\'q'}`,
    bal < 0 ? `💳 To'lov: ${fmt(-bal)} qarz` : `💳 To'lov: hammasi joyida`,
  ]
  return lines.join('\n')
}

export function ParentApp() {
  const { data, update, setSettings, toast } = useStore()
  const [mode, setMode] = useState<Mode>('bot')
  const [tab, setTab] = useState<MiniTab>('home')
  const chat = useRef<HTMLDivElement>(null)
  const count = data.messages.length
  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: 'smooth' })
  }, [count, mode, data.settings.parentStudentId])
  const s = data.students.find((x) => x.id === data.settings.parentStudentId) ?? data.students[0]
  if (!s) return <div className="card glass empty"><b>O'quvchi yo'q</b></div>
  const cls = data.classes.find((c) => c.id === s.classId)
  const msgs = data.messages.filter((m) => m.studentId === s.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const bal = balance(s, data)
  const att = attendanceStats(s.id, data, schoolDays(25))
  const gs = data.grades.filter((g) => g.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date))
  const wd = Math.min(6, weekday(today()))

  const sendDaily = () => {
    update((d) => void d.messages.push(makeMessage(s.id, 'daily', dailySummary(s, d))))
    toast('Kun yakuni xabari yuborildi')
  }

  return (
    <div className="grid cols-2 page" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', alignItems: 'start' }}>
      <div className="stack">
        <div className="card glass">
          <div className="card-head"><div><h3>Ota-ona nimani ko'radi</h3><div className="sub">Telegram bot va Mini App prototipi</div></div></div>
          <div className="stack" style={{ gap: 12 }}>
            <label className="field"><span>Farzand</span>
              <select className="select input" value={s.id} onChange={(e) => setSettings({ parentStudentId: e.target.value })}>
                {data.classes.map((c) => (
                  <optgroup key={c.id} label={`${c.name} sinf`}>
                    {data.students.filter((x) => x.classId === c.id).map((x) => <option key={x.id} value={x.id}>{fullName(x)}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <Tabs<Mode> value={mode} onChange={setMode} options={[{ value: 'bot', label: 'Telegram bot' }, { value: 'mini', label: 'Mini App' }]} />
            <button className="btn primary" onClick={sendDaily}><Send /> "Kun yakuni" xabarini yuborish</button>
          </div>
        </div>
        <div className="card glass">
          <h3 style={{ marginTop: 0 }}>Qanday ishlaydi</h3>
          <div className="stack muted" style={{ gap: 8 }}>
            <div>1. O'qituvchi davomatda "Kelmadi" bossa, ota-onaga darhol xabar ketadi.</div>
            <div>2. Har kuni 18:00 da "kun yakuni": davomat, baholar, ertangi darslar, to'lov holati.</div>
            <div>3. To'lov eslatmasi va kvitansiya ham shu chatga keladi, tugma orqali Payme/Click/Uzum bilan to'lanadi.</div>
            <div>4. Mini App'da baholar, jadval va to'lovlar tarixi. Alohida ilova o'rnatish shart emas.</div>
          </div>
          <div className="small faint" style={{ marginTop: 12 }}>Prototipda xabarlar faqat shu ekranda ko'rinadi, haqiqiy Telegram'ga yuborilmaydi.</div>
        </div>
      </div>

      <div className="phone">
        <div className="phone-screen">
          <div className="tg-top">
            <span className="bot"><Bot size={20} /></span>
            <div><b>{data.settings.schoolName}</b><div style={{ fontSize: 12, color: '#6c7883' }}>{mode === 'bot' ? 'bot' : 'Mini App'}</div></div>
          </div>

          {mode === 'bot' ? (
            <div className="tg-body" ref={chat}>
              <div className="tg-msg">Assalomu alaykum, {s.parentName}! 👋{'\n'}Bu bot orqali {s.firstName}ning ({cls?.name}) davomati, baholari va to'lovlari haqida xabar olasiz.<time>08:00</time></div>
              {msgs.length === 0 && <div className="tg-msg" style={{ opacity: 0.7 }}>Hozircha xabar yo'q. Chapdagi tugmani bosing yoki Davomat sahifasida "Kelmadi" ni belgilang.</div>}
              {msgs.map((m) => (
                <div key={m.id} style={{ display: 'contents' }}>
                  <div className="tg-msg">{m.text}<time>{m.date === today() ? m.time : `${shortDate(m.date)} ${m.time}`}</time></div>
                  {m.kind === 'payment' && m.text.startsWith('💳') && (
                    <div className="tg-btns"><button onClick={() => toast('Payme oynasi ochiladi (demo)')}>Payme</button><button onClick={() => toast('Click oynasi ochiladi (demo)')}>Click</button></div>
                  )}
                  {m.kind === 'daily' && <div className="tg-btns"><button onClick={() => setMode('mini')}>Batafsil</button><button onClick={() => toast("O'qituvchiga yozish oynasi (demo)")}>O'qituvchiga yozish</button></div>}
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="mini">
                {tab === 'home' && (
                  <>
                    <div className="mini-card" style={{ background: 'linear-gradient(135deg, var(--brand-dark), color-mix(in srgb, var(--p) 75%, black) 70%, var(--p))', color: '#fff' }}>
                      <div style={{ opacity: 0.85, fontSize: 12 }}>{cls?.name} sinf</div>
                      <div style={{ fontSize: 20, fontWeight: 700 }}>{fullName(s)}</div>
                      <div style={{ display: 'flex', gap: 18, marginTop: 10 }}>
                        <div><div style={{ fontSize: 11, opacity: 0.8 }}>O'rtacha</div><b style={{ fontSize: 18 }}>{avgLabel(avg(gs))}</b></div>
                        <div><div style={{ fontSize: 11, opacity: 0.8 }}>Davomat</div><b style={{ fontSize: 18 }}>{att.rate}%</b></div>
                        <div><div style={{ fontSize: 11, opacity: 0.8 }}>Balans</div><b style={{ fontSize: 15 }}>{bal < 0 ? fmt(bal, { compact: true }) : 'OK'}</b></div>
                      </div>
                    </div>
                    <div className="mini-card">
                      <b>Oxirgi baholar</b>
                      {gs.slice(0, 5).map((g) => (
                        <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #eef0f6' }}>
                          <span>{data.subjects.find((x) => x.id === g.subjectId)?.name} <span style={{ color: '#8a8fb0', fontSize: 12 }}>{shortDate(g.date)}</span></span>
                          <b style={{ color: g.value >= 4 ? '#059669' : g.value === 3 ? '#d97706' : '#e11d48' }}>{g.value}</b>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {tab === 'grades' && (
                  <div className="mini-card">
                    <b>Fanlar bo'yicha</b>
                    {data.subjects.map((sub) => {
                      const list = gs.filter((g) => g.subjectId === sub.id)
                      if (!list.length) return null
                      return (
                        <div key={sub.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #eef0f6' }}>
                          <span>{sub.name}</span><b>{avgLabel(avg(list))}</b>
                        </div>
                      )
                    })}
                  </div>
                )}
                {tab === 'pay' && (
                  <>
                    <div className="mini-card">
                      <div style={{ color: '#8a8fb0', fontSize: 12 }}>Oylik to'lov</div>
                      <div style={{ fontSize: 22, fontWeight: 700 }}>{fmt(monthlyDue(s))}</div>
                      <div style={{ marginTop: 6, color: bal < 0 ? '#e11d48' : '#059669', fontWeight: 600 }}>{bal < 0 ? `Qarz: ${fmt(-bal)}` : 'Qarz yo\'q'}</div>
                      {bal < 0 && <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginTop: 12 }}>
                        {['Payme', 'Click', 'Uzum'].map((m) => <button key={m} onClick={() => toast(`${m} orqali to'lash (demo)`)} style={{ border: 0, borderRadius: 10, padding: 10, background: 'var(--p)', color: '#fff', fontWeight: 600 }}>{m}</button>)}
                      </div>}
                    </div>
                    <div className="mini-card">
                      <b>To'lovlar tarixi</b>
                      {data.payments.filter((p) => p.studentId === s.id).sort((a, b) => b.date.localeCompare(a.date)).map((p) => (
                        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #eef0f6', fontSize: 13 }}>
                          <span>{shortDate(p.date)} · {p.method}</span><b>{fmt(p.amount, { compact: true })}</b>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {tab === 'sched' && (
                  <div className="mini-card">
                    <b>{DAYS[wd]}</b>
                    {data.lessons.filter((l) => l.classId === s.classId && l.day === wd).sort((a, b) => a.slot - b.slot).map((l) => (
                      <div key={l.id} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid #eef0f6' }}>
                        <span style={{ color: '#8a8fb0', width: 44, fontSize: 12 }}>{SLOTS[l.slot]}</span>
                        <span>{data.subjects.find((x) => x.id === l.subjectId)?.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="mini-tabs">
                {([['home', 'Bosh', Home], ['grades', 'Baholar', Star], ['pay', "To'lov", CreditCard], ['sched', 'Jadval', CalendarDays]] as const).map(([k, label, I]) => (
                  <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><I />{label}</button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

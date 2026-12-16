import { useRef, useState } from 'react'
import { Dock, Download, Monitor, Moon, PanelLeft, PanelTop, Plus, RotateCcw, Sun, Trash2, Upload } from 'lucide-react'
import { GLASSES, PALETTES, paletteOf } from '../appearance'
import { useStore } from '../store'
import type { AppData, Role } from '../types'
import { download, monthLabel } from '../utils'
import { demoData, emptyData } from '../seed'
import { Modal, Tabs } from '../components/ui'

export function Settings() {
  const { data, setSettings, replace, toast } = useStore()
  const s = data.settings
  const file = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<'clear' | 'demo' | null>(null)

  const exportJson = () => { download(`maktab-crm-zaxira-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2)); toast('Zaxira nusxa yuklab olindi') }
  const importJson = (f: File) => {
    f.text().then((txt) => {
      try {
        const d = JSON.parse(txt) as AppData
        if (!Array.isArray(d.students) || !Array.isArray(d.classes)) throw new Error()
        const base = emptyData()
        replace({ ...base, ...d, settings: { ...base.settings, ...d.settings } })
        toast("Ma'lumotlar tiklandi")
      } catch {
        toast("Fayl noto'g'ri formatda")
      }
    })
  }

  return (
    <div className="grid cols-2-eq page" style={{ alignItems: 'start' }}>
      <div className="card glass appear-card" style={{ gridColumn: '1 / -1' }}>
        <div className="card-head"><div><h3>Ko'rinish</h3><div className="sub">Jonli qayta bezang — tanlov shu qurilmada saqlanadi</div></div></div>
        <div className="appear-grid">
          <div>
            <div className="appear-row">
              <div><b>Mavzu</b><span>Kunduzgi, tungi yoki tizimga moslashgan</span></div>
              <div className="opt-grid">
                {([['light', 'Kunduzgi', Sun], ['dark', 'Tungi', Moon], ['system', 'Tizim', Monitor]] as const).map(([k, l, I]) => (
                  <button key={k} className={`pal-opt ${s.theme === k ? 'on' : ''}`} onClick={() => setSettings({ theme: k })} aria-pressed={s.theme === k}><I size={16} style={{ marginLeft: 4 }} /> {l}</button>
                ))}
              </div>
            </div>
            <div className="appear-row">
              <div><b>Shisha</b><span>Panellar qanday shishadan bo'lsin</span></div>
              <div className="opt-grid">
                {GLASSES.map((g) => (
                  <button key={g.key} className={`glass-opt ${s.glass === g.key ? 'on' : ''}`} onClick={() => setSettings({ glass: g.key })} aria-pressed={s.glass === g.key} title={g.hint}>
                    <span className={`glass-swatch ${g.key}`}><i /></span>{g.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="appear-row">
              <div><b>Palitra</b><span>Zafar — maktab brendi</span></div>
              <div className="opt-grid">
                {PALETTES.map((p) => (
                  <button key={p.key} className={`pal-opt ${s.palette === p.key && !s.accent ? 'on' : ''}`} onClick={() => setSettings({ palette: p.key, accent: undefined })} aria-pressed={s.palette === p.key}>
                    <span className="pal-dots"><i style={{ background: p.primary }} /><i style={{ background: p.secondary }} /></span>{p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="appear-row">
              <div><b>Asosiy rang</b><span>Istalgan rangni tanlang</span></div>
              <div className="color-input">
                <input type="color" value={s.accent || paletteOf(s).primary} onChange={(e) => setSettings({ accent: e.target.value })} aria-label="Asosiy rang" />
                <code className="mono">{(s.accent || paletteOf(s).primary).toUpperCase()}</code>
                {s.accent && <button className="btn ghost sm" onClick={() => setSettings({ accent: undefined })}><RotateCcw size={14} /> Palitraga qaytarish</button>}
              </div>
            </div>
            <div className="appear-row">
              <div><b>Menyu joylashuvi</b><span>Tepada, yon panel (yig'iladi) yoki suzuvchi dock</span></div>
              <div className="opt-grid">
                <button className={`pal-opt ${s.layout === 'top' || !s.layout ? 'on' : ''}`} onClick={() => setSettings({ layout: 'top' })}><PanelTop size={16} style={{ marginLeft: 4 }} /> Tepada</button>
                <button className={`pal-opt ${s.layout === 'side' ? 'on' : ''}`} onClick={() => setSettings({ layout: 'side' })}><PanelLeft size={16} style={{ marginLeft: 4 }} /> Yon panel</button>
                <button className={`pal-opt ${s.layout === 'dock' ? 'on' : ''}`} onClick={() => setSettings({ layout: 'dock' })}><Dock size={16} style={{ marginLeft: 4 }} /> Suzuvchi dock</button>
              </div>
            </div>
          </div>
          <div className="preview glass" aria-label="Jonli ko'rinish">
            <div className="small faint">Jonli ko'rinish</div>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
              <div><div className="faint small">Dekabr tushumi</div><b style={{ fontSize: 24, letterSpacing: '-0.02em' }}>412,8 mln</b></div>
              <span className="chip green">+12%</span>
            </div>
            <div className="preview-bars" key={s.palette + s.accent}>
              {[42, 58, 47, 66, 52, 88, 61, 70].map((h, i) => <i key={i} className={i === 5 ? 'hi' : ''} style={{ height: `${h}%`, animationDelay: `${i * 50}ms` }} />)}
            </div>
            <button className="btn primary" style={{ width: '100%' }}><Plus size={16} /> Yangi o'quvchi</button>
          </div>
        </div>
      </div>

      <div className="stack">
        <div className="card glass">
          <div className="card-head"><h3>Maktab</h3></div>
          <div className="stack">
            <label className="field"><span>Maktab nomi</span><input className="input" value={s.schoolName} onChange={(e) => setSettings({ schoolName: e.target.value })} /></label>
            <label className="field"><span>Direktor ismi</span><input className="input" value={s.userName} onChange={(e) => setSettings({ userName: e.target.value })} /></label>
            <label className="field"><span>O'quv yili boshlanishi</span><input className="input" type="month" value={s.yearStart} onChange={(e) => e.target.value && setSettings({ yearStart: e.target.value })} /></label>
            <div className="small faint">To'lovlar {monthLabel(s.yearStart)} dan boshlab hisoblanadi.</div>
          </div>
        </div>
        <div className="card glass">
          <div className="card-head"><h3>Rol (demo)</h3></div>
          <div className="stack">
            <Tabs<Role> value={s.role} onChange={(role) => setSettings({ role })} options={[{ value: 'director', label: 'Direktor' }, { value: 'teacher', label: "O'qituvchi" }, { value: 'parent', label: 'Ota-ona' }]} />
            {s.role === 'teacher' && (
              <label className="field"><span>Qaysi o'qituvchi sifatida</span>
                <select className="select input" value={s.teacherId} onChange={(e) => setSettings({ teacherId: e.target.value })}>{data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
              </label>
            )}
            <div className="small faint">Har bir rol faqat o'ziga kerakli bo'limlarni ko'radi. O'qituvchi to'lov va qabulni ko'rmaydi, ota-ona faqat o'z farzandini ko'radi.</div>
          </div>
        </div>
      </div>

      <div className="stack">
        <div className="card glass">
          <div className="card-head"><div><h3>Ma'lumotlar</h3><div className="sub">Prototipda hamma narsa faqat shu brauzerda saqlanadi</div></div></div>
          <div className="small muted" style={{ marginBottom: 14 }}>
            {data.students.length} o'quvchi · {data.classes.length} sinf · {data.teachers.length} o'qituvchi · {data.grades.length} baho · {data.payments.length} to'lov
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn" onClick={exportJson}><Download /> Zaxira nusxa (JSON)</button>
            <button className="btn" onClick={() => file.current?.click()}><Upload /> Tiklash</button>
            <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          </div>
          <div className="row" style={{ flexWrap: 'wrap', marginTop: 10 }}>
            <button className="btn" onClick={() => setConfirm('demo')}><RotateCcw /> Demo ma'lumotni qaytarish</button>
            <button className="btn danger" onClick={() => setConfirm('clear')}><Trash2 /> Hammasini tozalash</button>
          </div>
        </div>
        <div className="card glass">
          <h3 style={{ marginTop: 0 }}>Bu prototip haqida</h3>
          <div className="muted stack" style={{ gap: 8 }}>
            <div>MaktabOS — xususiy maktablar uchun CRM konsepsiyasining ishlaydigan namunasi: qabul, o'quvchi kartasi, sinflar, dars jadvali, davomat, baholar, to'lovlar va ota-ona ilovasi.</div>
            <div>Haqiqiy versiyada ma'lumotlar O'zbekistondagi serverda saqlanadi, Telegram bot va Payme/Click/Uzum ulanadi.</div>
          </div>
        </div>
      </div>

      {confirm && (
        <Modal title={confirm === 'clear' ? 'Hammasini tozalash' : 'Demo ma\'lumotni qaytarish'} onClose={() => setConfirm(null)}
          footer={<>
            <button className="btn ghost" onClick={() => setConfirm(null)}>Bekor qilish</button>
            <button className="btn primary" onClick={() => { replace(confirm === 'clear' ? { ...emptyData(), settings: { ...s, role: 'director' } } : { ...demoData(), settings: { ...demoData().settings, theme: s.theme } }); setConfirm(null); toast('Bajarildi') }}>
              {confirm === 'clear' ? 'Tozalash' : 'Qaytarish'}
            </button>
          </>}>
          <div className="muted">{confirm === 'clear' ? "Barcha o'quvchilar, baholar, to'lovlar va jadval o'chadi. Avval zaxira nusxa oling." : "Hozirgi ma'lumotlar o'rniga demo maktab yuklanadi."}</div>
        </Modal>
      )}
    </div>
  )
}

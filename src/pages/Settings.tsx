import { useRef, useState } from 'react'
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react'
import { useStore } from '../store'
import type { AppData, Role } from '../types'
import { download, monthLabel } from '../utils'
import { demoData, emptyData } from '../seed'
import { Modal, Tabs, Toggle } from '../components/ui'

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
        <div className="card glass">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div><b>Tungi rejim</b><div className="small faint">Liquid glass qorong'i mavzu</div></div>
            <Toggle on={s.theme === 'dark'} onChange={(v) => setSettings({ theme: v ? 'dark' : 'light' })} label="Tungi rejim" />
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

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle, BookOpenCheck, CalendarDays, Check, ChevronLeft, CircleCheck, ClipboardCheck, GraduationCap, LayoutDashboard, Menu, MessagesSquare, Monitor, Moon, Plus,
  Palette, School, Search, Settings as Cog, Smartphone, Sun, UserPlus, Users, Wallet, type LucideIcon,
} from 'lucide-react'
import { StoreProvider, useStore } from './store'
import type { Page, Role, Student } from './types'
import { useLiquidPill } from './components/ui'
import { Dashboard } from './pages/Dashboard'
import { Leads } from './pages/Leads'
import { Students } from './pages/Students'
import { Classes } from './pages/Classes'
import { Schedule } from './pages/Schedule'
import { Attendance } from './pages/Attendance'
import { Grades } from './pages/Grades'
import { Payments } from './pages/Payments'
import { ParentApp } from './pages/ParentApp'
import { Settings } from './pages/Settings'
import { Inbox } from './pages/Inbox'
import { attKey, balance, findRisks, MONTHS, pct, today } from './utils'
import { PALETTES, resolveTheme } from './appearance'
import { CommandPalette } from './components/CommandPalette'
import { StudentCard, StudentForm } from './components/StudentCard'

interface NavItem { section?: string; key: Page; label: string; short?: string; icon: LucideIcon; sub: string; roles: Role[] }

const NAV: NavItem[] = [
  { section: 'Asosiy', key: 'dashboard', label: 'Boshqaruv paneli', short: 'Panel', icon: LayoutDashboard, sub: 'Maktab holati bir qarashda', roles: ['director'] },
  { key: 'leads', label: 'Qabul', icon: UserPlus, sub: 'Arizalar va qabul voronkasi', roles: ['director'] },
  { key: 'students', label: "O'quvchilar", icon: Users, sub: "Har bir o'quvchining to'liq kartasi", roles: ['director', 'teacher'] },
  { key: 'inbox', label: 'Murojaatlar', short: 'Murojaat', icon: MessagesSquare, sub: 'Ota-onalar bilan barcha suhbatlar bir joyda', roles: ['director', 'teacher'] },
  { key: 'classes', label: 'Sinflar', icon: School, sub: "Sinflar, rahbarlar va ko'rsatkichlar", roles: ['director', 'teacher'] },
  { section: "O'quv jarayoni", key: 'schedule', label: 'Dars jadvali', short: 'Jadval', icon: CalendarDays, sub: "Haftalik jadval va to'qnashuvlar", roles: ['director', 'teacher'] },
  { key: 'attendance', label: 'Davomat', icon: ClipboardCheck, sub: 'Belgilang, ota-onaga xabar avtomatik ketadi', roles: ['director', 'teacher'] },
  { key: 'grades', label: 'Baholar', icon: BookOpenCheck, sub: 'Elektron jurnal va reyting', roles: ['director', 'teacher'] },
  { section: 'Moliya', key: 'payments', label: "To'lovlar", icon: Wallet, sub: 'Kontraktlar, tushum va qarzdorlik', roles: ['director'] },
  { section: 'Ota-ona', key: 'parent', label: 'Ota-ona ilovasi', short: 'Ota-ona', icon: Smartphone, sub: 'Telegram Mini App ko\'rinishi', roles: ['director', 'teacher', 'parent'] },
  { key: 'settings', label: 'Sozlamalar', icon: Cog, sub: 'Maktab, rollar va zaxira nusxa', roles: ['director', 'teacher', 'parent'] },
]

const ROLE_LABEL: Record<Role, string> = { director: 'Direktor', teacher: "O'qituvchi", parent: 'Ota-ona' }
const HOME: Record<Role, Page> = { director: 'dashboard', teacher: 'attendance', parent: 'parent' }

function todayLong() {
  const d = new Date()
  return `${d.getDate()}-${MONTHS[d.getMonth()].toLowerCase()}, ${d.getFullYear()}`
}

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Xayrli tun' : h < 12 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech'
}

interface Chip { icon: LucideIcon; value: string | number; label: string; to?: Page; tone?: string }

function Shell() {
  const { data, setSettings, toastMsg } = useStore()
  const s = data.settings
  const nav = NAV.filter((n) => n.roles.includes(s.role))
  const allowed = (p: Page) => nav.some((n) => n.key === p)
  const initial = (location.hash.slice(1) as Page) || HOME[s.role]
  const [page, setPage] = useState<Page>(allowed(initial) ? initial : HOME[s.role])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cmdk, setCmdk] = useState(false)
  const [menu, setMenu] = useState<'me' | 'theme' | null>(null)
  const [card, setCard] = useState<Student | null>(null)
  const [newStudent, setNewStudent] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const tnavRef = useRef<HTMLElement>(null)
  const pill = useLiquidPill(navRef, page + s.role)
  const tpill = useLiquidPill(tnavRef, page + s.role, 'x')
  const top = s.layout === 'top' || !s.layout
  const dock = s.layout === 'dock'
  const dark = resolveTheme(s) === 'dark'

  useEffect(() => {
    const onHash = () => setPage((location.hash.slice(1) as Page) || HOME[s.role])
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [s.role])

  useEffect(() => {
    if (!allowed(page)) go(HOME[s.role])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.role])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdk((v) => !v); return }
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [role=dialog]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '/') { e.preventDefault(); setCmdk(true) }
      if (e.key === '[') setSettings({ sidebarCollapsed: !s.sidebarCollapsed })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [s.sidebarCollapsed, setSettings])

  useEffect(() => {
    if (!menu) return
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.me-wrap')) setMenu(null) }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [menu])

  const go = useCallback((p: Page) => {
    setPage(p)
    history.replaceState(null, '', `#${p}`)
    setMobileOpen(false)
    setMenu(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])
  const openStudent = useCallback((st: Student) => setCard(st), [])
  const cycleTheme = () => setSettings({ theme: s.theme === 'dark' ? 'light' : s.theme === 'light' ? 'system' : 'dark' })
  const ThemeIcon = s.theme === 'system' ? Monitor : dark ? Moon : Sun
  const themeLabel = s.theme === 'system' ? 'Tizim mavzusi' : dark ? 'Tungi rejim' : 'Kunduzgi rejim'

  const newLeads = data.leads.filter((l) => l.stage === 'new').length
  const debtors = data.students.filter((st) => balance(st, data) < 0).length
  const risks = new Set(findRisks(data).map((r) => r.studentId)).size
  const unread = data.conversations.reduce((a, c) => a + c.unread, 0)
  const badges: Partial<Record<Page, number>> = { leads: newLeads, payments: debtors, students: risks, inbox: unread }
  const current = nav.find((n) => n.key === page) ?? nav[0]
  const who = s.role === 'teacher' ? data.teachers.find((t) => t.id === s.teacherId)?.name : s.role === 'parent' ? (() => { const st = data.students.find((x) => x.id === s.parentStudentId); return st?.parentName })() : s.userName
  const name = who || ROLE_LABEL[s.role]

  // Sahifa sarlavhasidagi jonli ko'rsatkichlar
  const t = today()
  const marked = data.students.filter((st) => data.attendance[attKey(t, st.id)])
  const present = marked.filter((st) => data.attendance[attKey(t, st.id)] !== 'absent').length
  const chips: Chip[] = s.role === 'parent' ? [] : [
    { icon: Users, value: data.students.length, label: "o'quvchi", to: 'students' },
    { icon: ClipboardCheck, value: marked.length ? `${pct(present, marked.length)}%` : '—', label: 'bugungi davomat', to: 'attendance' },
    ...(s.role === 'director' ? [
      { icon: Wallet, value: debtors, label: 'qarzdor', to: 'payments' as Page },
      { icon: UserPlus, value: newLeads, label: 'yangi ariza', to: 'leads' as Page },
    ] : []),
    { icon: AlertTriangle, value: risks, label: 'xavf signali', to: s.role === 'director' ? 'dashboard' : 'students', tone: risks ? 'warn' : undefined },
  ]

  const title = page === 'dashboard' ? <>{greeting()},<br />{s.userName || 'direktor'}</> : current.label
  const sub = page === 'dashboard' ? `${s.schoolName} · ${todayLong()}` : current.sub
  const topPages = nav.filter((n) => n.key !== 'settings' && n.key !== 'classes' && (n.key !== 'parent' || s.role === 'parent'))

  const rail: { icon: LucideIcon; label: string; run: () => void; show: boolean }[] = [
    { icon: Search, label: 'Qidirish  (Ctrl+K)', run: () => setCmdk(true), show: true },
    { icon: UserPlus, label: "Yangi o'quvchi", run: () => setNewStudent(true), show: s.role === 'director' },
    { icon: ClipboardCheck, label: 'Davomat qilish', run: () => go('attendance'), show: s.role !== 'parent' },
    { icon: BookOpenCheck, label: 'Baho qo\'yish', run: () => go('grades'), show: s.role !== 'parent' },
    { icon: Wallet, label: "To'lov qabul qilish", run: () => go('payments'), show: s.role === 'director' },
    { icon: Smartphone, label: 'Ota-ona ilovasi', run: () => go('parent'), show: true },
    { icon: Palette, label: "Ko'rinishni sozlash", run: () => go('settings'), show: true },
  ]

  return (
    <div className={`app ${top ? 'layout-top' : dock ? 'layout-dock' : 'layout-side'} ${s.sidebarCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="scene" aria-hidden />
      <div className="aurora"><span /><span /><span /></div>
      <div className="grain" />
      {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}

      <aside className="sidebar glass">
        <div className="brand">
          <div className="brand-logo"><GraduationCap size={22} /></div>
          <div className="fade-label"><b>MaktabOS</b><small className="ellipsis" style={{ display: 'block', maxWidth: 150 }}>{s.schoolName}</small></div>
        </div>
        <button className="collapse-btn" onClick={() => setSettings({ sidebarCollapsed: !s.sidebarCollapsed })} aria-label="Panelni yig'ish" title="Panelni yig'ish [ ]"><ChevronLeft size={16} /></button>
        <nav className="nav" ref={navRef}>
          <div className="liquid-pill" style={pill} />
          {nav.map((n) => (
            <div key={n.key} style={{ display: 'contents' }}>
              {n.section && <div className="nav-section fade-label">{n.section}</div>}
              <button data-key={n.key + s.role} className={`nav-item ${page === n.key ? 'active' : ''}`} onClick={() => go(n.key)} title={s.sidebarCollapsed ? n.label : undefined} aria-current={page === n.key ? 'page' : undefined}>
                <n.icon />
                <span className="fade-label">{n.label}</span>
                {!!badges[n.key] && <span className="badge">{badges[n.key]}</span>}
              </button>
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="role-switch fade-label" role="radiogroup" aria-label="Rol">
            {(['director', 'teacher', 'parent'] as Role[]).map((r) => (
              <button key={r} role="radio" aria-checked={s.role === r} className={s.role === r ? 'on' : ''} onClick={() => setSettings({ role: r })}>{ROLE_LABEL[r]}</button>
            ))}
          </div>
          <button className="nav-item" onClick={cycleTheme}>
            <ThemeIcon />
            <span className="fade-label">{themeLabel}</span>
          </button>
          <div className="profile">
            <span className="avatar">{name[0]?.toUpperCase()}</span>
            <div className="fade-label" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{name}</b><div className="small faint">{ROLE_LABEL[s.role]}</div></div>
          </div>
        </div>
      </aside>

      <header className="topnav glass">
        <div className="brand">
          <div className="brand-logo"><GraduationCap size={22} /></div>
          <div className="brand-text"><b>MaktabOS</b><small className="ellipsis faint">{s.schoolName}</small></div>
        </div>
        <div className="crumb"><span className="faint">{s.schoolName.split(' ')[0]}</span><span className="faint">›</span><b>{current.label}</b></div>
        <button className="search-field" onClick={() => setCmdk(true)}><Search size={16} /><span>O'quvchi, ota-ona, bo'lim qidirish…</span><kbd>Ctrl K</kbd></button>
        {s.role === 'director' && <button className="round-btn solid plus-btn" onClick={() => setNewStudent(true)} aria-label="Yangi o'quvchi" title="Yangi o'quvchi"><Plus /></button>}
        <nav className="tnav" ref={tnavRef} aria-label="Bo'limlar">
          <div className="liquid-pill" style={tpill} />
          {topPages.map((n) => (
            <button key={n.key} data-key={n.key + s.role} className={page === n.key ? 'active' : ''} onClick={() => go(n.key)} title={n.label} aria-current={page === n.key ? 'page' : undefined}>
              <n.icon /><span className="tl">{n.short ?? n.label}</span>
              {!!badges[n.key] && <span className="badge">{badges[n.key]}</span>}
            </button>
          ))}
        </nav>
        <button className="round-btn search-round" onClick={() => setCmdk(true)} aria-label="Qidirish" title="Qidirish (Ctrl+K)"><Search /></button>
        <div className="me-wrap" style={{ position: 'relative' }}>
          <button className="round-btn gem-btn" onClick={() => setMenu((v) => (v === 'theme' ? null : 'theme'))} aria-label="Mavzu tanlash" title="Mavzu" aria-expanded={menu === 'theme'}><span className="gem" /></button>
          {menu === 'theme' && (
            <div className="menu-pop glass theme-pop" role="menu">
              <div className="small faint" style={{ padding: '4px 6px 8px' }}>Mavzu — butun ilova darhol o'zgaradi</div>
              <div className="theme-grid">
                {PALETTES.map((p) => (
                  <button key={p.key} className={s.palette === p.key && !s.accent ? 'on' : ''} onClick={() => setSettings({ palette: p.key, accent: undefined })}>
                    <span className="pal-dots"><i style={{ background: p.primary }} /><i style={{ background: p.secondary }} /></span>
                    <span style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{p.label}</b><small className="faint ellipsis" style={{ display: 'block' }}>{p.hint}</small></span>
                  </button>
                ))}
              </div>
              <div className="theme-modes">
                {([['light', 'Kunduzgi', Sun], ['dark', 'Tungi', Moon], ['system', 'Tizim', Monitor]] as const).map(([k, l, I]) => (
                  <button key={k} className={s.theme === k ? 'on' : ''} onClick={() => setSettings({ theme: k })}><I size={14} /> {l}</button>
                ))}
              </div>
              <div className="theme-modes">
                {([['top', 'Tepada'], ['side', 'Yon panel'], ['dock', 'Dock']] as const).map(([k, l]) => (
                  <button key={k} className={(s.layout || 'top') === k ? 'on' : ''} onClick={() => setSettings({ layout: k })}>{l}</button>
                ))}
              </div>
            </div>
          )}
        </div>
        <button className={`round-btn ${page === 'inbox' ? 'on' : ''}`} onClick={() => go(s.role === 'parent' ? 'parent' : 'inbox')} aria-label="Murojaatlar" title={`Murojaatlar${unread ? ` — ${unread} ta o'qilmagan` : ''}`}><MessagesSquare />{s.role !== 'parent' && unread > 0 && <span className="dot" />}</button>
        <button className="round-btn theme-round" onClick={cycleTheme} aria-label={themeLabel} title={`${themeLabel} — almashtirish`}><ThemeIcon /></button>
        <button className={`round-btn settings-round ${page === 'settings' ? 'on' : ''}`} onClick={() => go('settings')} aria-label="Sozlamalar" title="Sozlamalar"><Cog /></button>
        <div className="me-wrap" style={{ position: 'relative' }}>
          <button className="me-btn" onClick={() => setMenu((v) => (v === 'me' ? null : 'me'))} aria-haspopup="menu" aria-expanded={menu === 'me'}>
            <span className="avatar">{name[0]?.toUpperCase()}</span>
            <span className="hide-md" style={{ textAlign: 'left', lineHeight: 1.15 }}><b className="ellipsis" style={{ display: 'block', maxWidth: 120, fontSize: 13 }}>{name}</b><small className="faint">{ROLE_LABEL[s.role]}</small></span>
          </button>
          {menu === 'me' && (
            <div className="menu-pop glass" role="menu">
              <div className="small faint" style={{ padding: '6px 10px' }}>Rolni almashtirish (demo)</div>
              {(['director', 'teacher', 'parent'] as Role[]).map((r) => (
                <button key={r} role="menuitemradio" aria-checked={s.role === r} className={s.role === r ? 'on' : ''} onClick={() => { setSettings({ role: r }); setMenu(null) }}>
                  {r === 'director' ? <School size={17} /> : r === 'teacher' ? <BookOpenCheck size={17} /> : <Smartphone size={17} />}
                  <span style={{ flex: 1 }}>{ROLE_LABEL[r]}</span>{s.role === r && <Check size={16} />}
                </button>
              ))}
              <hr />
              <button role="menuitem" onClick={() => go('settings')}><Palette size={17} /> Ko'rinish va sozlamalar</button>
            </div>
          )}
        </div>
      </header>

      <div className="rail glass" aria-label="Tezkor amallar">
        {rail.filter((r) => r.show).map((r) => (
          <button key={r.label} className="round-btn" onClick={r.run} aria-label={r.label}>
            <r.icon /><span className="rail-tip">{r.label}</span>
          </button>
        ))}
      </div>

      <nav className="dock glass" aria-label="Dock">
        {nav.map((n) => (
          <button key={n.key} className={`dock-item ${page === n.key ? 'active' : ''}`} onClick={() => go(n.key)} aria-label={n.label} aria-current={page === n.key ? 'page' : undefined}>
            <n.icon />
            {!!badges[n.key] && <span className="dock-badge">{badges[n.key]}</span>}
            <span className="dock-tip">{n.label}</span>
          </button>
        ))}
      </nav>

      <main className={`main page-${page}`}>
        <header className="page-head" key={'h' + page + s.role}>
          <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)} aria-label="Menyu"><Menu /></button>
          <div className="page-title">
            <h1>{title}</h1>
            <p className="hide-sm">{sub}</p>
          </div>
          {chips.length > 0 && (
            <div className="stat-chips">
              {chips.map((c) => (
                <button key={c.label} className={`stat-chip ${c.tone ?? ''}`} onClick={() => c.to && go(c.to)} title={`${c.label} — ochish`}>
                  <span className="ic"><c.icon /></span>
                  <span><b>{c.value}</b><span>{c.label}</span></span>
                </button>
              ))}
            </div>
          )}
        </header>

        <div key={page + s.role}>
          {page === 'dashboard' && <Dashboard go={go} />}
          {page === 'leads' && <Leads />}
          {page === 'students' && <Students />}
          {page === 'classes' && <Classes go={go} />}
          {page === 'schedule' && <Schedule />}
          {page === 'attendance' && <Attendance />}
          {page === 'grades' && <Grades />}
          {page === 'payments' && <Payments />}
          {page === 'inbox' && <Inbox />}
          {page === 'parent' && <ParentApp />}
          {page === 'settings' && <Settings />}
        </div>
      </main>

      {cmdk && <CommandPalette pages={nav} go={go} openStudent={openStudent} onClose={() => setCmdk(false)} />}
      {card && <StudentCard student={card} onClose={() => setCard(null)} />}
      {newStudent && <StudentForm onClose={() => setNewStudent(false)} />}
      {toastMsg && <div className="toast glass" role="status"><CircleCheck size={18} className="pos" /> {toastMsg}</div>}
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

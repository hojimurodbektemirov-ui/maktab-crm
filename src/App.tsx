import { useEffect, useRef, useState } from 'react'
import {
  BookOpenCheck, CalendarDays, ChevronLeft, CircleCheck, ClipboardCheck, GraduationCap, LayoutDashboard, Menu, Moon,
  School, Settings as Cog, Smartphone, Sun, UserPlus, Users, Wallet, type LucideIcon,
} from 'lucide-react'
import { StoreProvider, useStore } from './store'
import type { Page, Role } from './types'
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
import { balance, findRisks, MONTHS } from './utils'

interface NavItem { section?: string; key: Page; label: string; icon: LucideIcon; sub: string; roles: Role[] }

const NAV: NavItem[] = [
  { section: 'Asosiy', key: 'dashboard', label: 'Boshqaruv paneli', icon: LayoutDashboard, sub: 'Maktab holati bir qarashda', roles: ['director'] },
  { key: 'leads', label: 'Qabul', icon: UserPlus, sub: 'Arizalar va qabul voronkasi', roles: ['director'] },
  { key: 'students', label: "O'quvchilar", icon: Users, sub: "Har bir o'quvchining to'liq kartasi", roles: ['director', 'teacher'] },
  { key: 'classes', label: 'Sinflar', icon: School, sub: "Sinflar, rahbarlar va ko'rsatkichlar", roles: ['director', 'teacher'] },
  { section: "O'quv jarayoni", key: 'schedule', label: 'Dars jadvali', icon: CalendarDays, sub: "Haftalik jadval va to'qnashuvlar", roles: ['director', 'teacher'] },
  { key: 'attendance', label: 'Davomat', icon: ClipboardCheck, sub: 'Belgilang, ota-onaga xabar avtomatik ketadi', roles: ['director', 'teacher'] },
  { key: 'grades', label: 'Baholar', icon: BookOpenCheck, sub: 'Elektron jurnal va reyting', roles: ['director', 'teacher'] },
  { section: 'Moliya', key: 'payments', label: "To'lovlar", icon: Wallet, sub: 'Kontraktlar, tushum va qarzdorlik', roles: ['director'] },
  { section: 'Ota-ona', key: 'parent', label: 'Ota-ona ilovasi', icon: Smartphone, sub: 'Telegram Mini App ko\'rinishi', roles: ['director', 'teacher', 'parent'] },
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

function Shell() {
  const { data, setSettings, toastMsg } = useStore()
  const s = data.settings
  const nav = NAV.filter((n) => n.roles.includes(s.role))
  const allowed = (p: Page) => nav.some((n) => n.key === p)
  const initial = (location.hash.slice(1) as Page) || HOME[s.role]
  const [page, setPage] = useState<Page>(allowed(initial) ? initial : HOME[s.role])
  const [mobileOpen, setMobileOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const pill = useLiquidPill(navRef, page + s.role)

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
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [role=dialog]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '[') setSettings({ sidebarCollapsed: !s.sidebarCollapsed })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [s.sidebarCollapsed, setSettings])

  function go(p: Page) {
    setPage(p)
    history.replaceState(null, '', `#${p}`)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const newLeads = data.leads.filter((l) => l.stage === 'new').length
  const debtors = data.students.filter((st) => balance(st, data) < 0).length
  const risks = new Set(findRisks(data).map((r) => r.studentId)).size
  const badges: Partial<Record<Page, number>> = { leads: newLeads, payments: debtors, students: risks }
  const current = nav.find((n) => n.key === page) ?? nav[0]
  const who = s.role === 'teacher' ? data.teachers.find((t) => t.id === s.teacherId)?.name : s.role === 'parent' ? (() => { const st = data.students.find((x) => x.id === s.parentStudentId); return st?.parentName })() : s.userName
  const name = who || ROLE_LABEL[s.role]

  return (
    <div className={`app ${s.sidebarCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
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
          <button className="nav-item" onClick={() => setSettings({ theme: s.theme === 'dark' ? 'light' : 'dark' })}>
            {s.theme === 'dark' ? <Sun /> : <Moon />}
            <span className="fade-label">{s.theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}</span>
          </button>
          <div className="profile">
            <span className="avatar">{name[0]?.toUpperCase()}</span>
            <div className="fade-label" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{name}</b><div className="small faint">{ROLE_LABEL[s.role]}</div></div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)} aria-label="Menyu"><Menu /></button>
          <div>
            <h1>{page === 'dashboard' ? `${greeting()}, ${s.userName || 'direktor'}` : current.label}</h1>
            <p className="hide-sm">{page === 'dashboard' ? `${s.schoolName} · ${todayLong()}` : current.sub}</p>
          </div>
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
          {page === 'parent' && <ParentApp />}
          {page === 'settings' && <Settings />}
        </div>
      </main>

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

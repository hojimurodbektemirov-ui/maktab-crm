import type { AppData, AttStatus, Grade, Message, Student } from './types'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const pad = (n: number) => String(n).padStart(2, '0')
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => toISO(new Date())
export const nowTime = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export const currentMonth = () => today().slice(0, 7)

export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
export const MONTHS_SHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek']
export const DAYS = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']
export const DAYS_SHORT = ['', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh']
export const SLOTS = ['', '08:30', '09:20', '10:10', '11:10', '12:00', '13:30', '14:20']

export const monthLabel = (key: string, short = false) => {
  const [y, m] = key.split('-').map(Number)
  return short ? MONTHS_SHORT[m - 1] : `${MONTHS[m - 1]} ${y}`
}

export const dateLabel = (iso: string) => {
  const t = today()
  const y = new Date()
  y.setDate(y.getDate() - 1)
  if (iso === t) return 'Bugun'
  if (iso === toISO(y)) return 'Kecha'
  const [, mm, dd] = iso.split('-').map(Number)
  return `${dd}-${MONTHS[mm - 1].toLowerCase()}`
}

export const shortDate = (iso: string) => {
  const [, mm, dd] = iso.split('-').map(Number)
  return `${dd}.${pad(mm)}`
}

/** Hafta kuni: 1 = Dushanba … 7 = Yakshanba */
export const weekday = (iso: string) => {
  const d = new Date(iso + 'T12:00:00').getDay()
  return d === 0 ? 7 : d
}

/** Bugundan orqaga n ta o'quv kuni (yakshanbasiz), eskidan yangiga */
export function schoolDays(n: number, until = today()) {
  const out: string[] = []
  const d = new Date(until + 'T12:00:00')
  while (out.length < n) {
    if (d.getDay() !== 0) out.unshift(toISO(d))
    d.setDate(d.getDate() - 1)
  }
  return out
}

/** Ikki oy kaliti orasidagi barcha oylar (ikkalasi ham kiradi) */
export function monthRange(from: string, to: string) {
  const out: string[] = []
  let [y, m] = from.split('-').map(Number)
  const [ty, tm] = to.split('-').map(Number)
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${pad(m)}`)
    m++
    if (m > 12) { m = 1; y++ }
  }
  return out
}

export function fmt(n: number, opts: { compact?: boolean; sign?: boolean } = {}) {
  const abs = Math.abs(n)
  let body: string
  if (opts.compact && abs >= 1_000_000) {
    const units: [number, string][] = [[1e12, ' trln'], [1e9, ' mlrd'], [1e6, ' mln']]
    const [v, s] = units.find(([v]) => abs >= v)!
    body = (abs / v).toFixed(abs / v >= 100 ? 0 : 1).replace('.', ',').replace(',0', '') + s
  } else if (opts.compact && abs >= 10_000) {
    body = Math.round(abs / 1000) + ' ming'
  } else {
    body = Math.round(abs).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  }
  const sign = n < 0 ? '−' : opts.sign && n > 0 ? '+' : ''
  return `${sign}${body} so'm`
}

export const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 100))

export const fullName = (s: Pick<Student, 'firstName' | 'lastName'>) => `${s.lastName} ${s.firstName}`
export const initials = (s: Pick<Student, 'firstName' | 'lastName'>) => `${s.firstName[0] ?? ''}${s.lastName[0] ?? ''}`

/* ============ Moliya ============ */

export const monthlyDue = (s: Student) => Math.round((s.monthlyFee * (1 - s.discount / 100)) / 1000) * 1000

/** O'quv yili boshidan (yoki qabul qilingan oydan) joriy oygacha hisoblangan summa */
export function charged(s: Student, data: AppData, upTo = currentMonth()) {
  const start = s.enrolledAt.slice(0, 7) > data.settings.yearStart ? s.enrolledAt.slice(0, 7) : data.settings.yearStart
  if (start > upTo) return 0
  return monthRange(start, upTo).length * monthlyDue(s)
}

export const paidBy = (studentId: string, data: AppData) =>
  data.payments.filter((p) => p.studentId === studentId).reduce((a, p) => a + p.amount, 0)

/** Musbat = oldindan to'lagan, manfiy = qarzdor */
export const balance = (s: Student, data: AppData) => paidBy(s.id, data) - charged(s, data)

/* ============ Davomat va baholar ============ */

export const attKey = (date: string, studentId: string) => `${date}|${studentId}`

export function attendanceStats(studentId: string, data: AppData, days: string[]) {
  let present = 0
  let absent = 0
  let late = 0
  for (const d of days) {
    const st = data.attendance[attKey(d, studentId)] as AttStatus | undefined
    if (st === 'present') present++
    else if (st === 'absent') absent++
    else if (st === 'late') late++
  }
  const marked = present + absent + late
  return { present, absent, late, marked, rate: marked ? Math.round(((present + late) / marked) * 100) : 100 }
}

export const avg = (gs: Grade[]) => (gs.length ? gs.reduce((a, g) => a + g.value, 0) / gs.length : 0)
export const avgLabel = (v: number) => (v ? v.toFixed(1).replace('.', ',') : '—')

export const gradeColor = (v: number) =>
  v >= 4.5 ? 'var(--green)' : v >= 3.5 ? 'var(--accent-2)' : v >= 3 ? 'var(--amber)' : v > 0 ? 'var(--red)' : 'var(--text-3)'

export interface Risk {
  studentId: string
  kind: 'absence' | 'grades' | 'debt'
  text: string
  level: 'high' | 'mid'
}

/** "AI xavf signali" prototipi: oddiy qoidalar asosida xavf ostidagi o'quvchilarni topadi */
export function findRisks(data: AppData): Risk[] {
  const out: Risk[] = []
  const last10 = schoolDays(10)
  for (const s of data.students) {
    const a = attendanceStats(s.id, data, last10)
    if (a.absent >= 3) out.push({ studentId: s.id, kind: 'absence', level: a.absent >= 4 ? 'high' : 'mid', text: `Oxirgi 10 kunda ${a.absent} marta kelmagan` })

    const gs = data.grades.filter((g) => g.studentId === s.id).sort((x, y) => x.date.localeCompare(y.date))
    const recent = gs.slice(-6)
    const before = gs.slice(-18, -6)
    const r = avg(recent)
    const b = avg(before)
    if (recent.length >= 4 && before.length >= 4 && b - r >= 0.6)
      out.push({ studentId: s.id, kind: 'grades', level: r < 3.5 ? 'high' : 'mid', text: `O'rtacha baho ${avgLabel(b)} dan ${avgLabel(r)} ga tushdi` })

    const bal = balance(s, data)
    const due = monthlyDue(s)
    if (due && bal <= -due * 2) out.push({ studentId: s.id, kind: 'debt', level: bal <= -due * 3 ? 'high' : 'mid', text: `${Math.round(-bal / due)} oylik qarzdorlik: ${fmt(-bal, { compact: true })}` })
  }
  return out.sort((x, y) => (x.level === y.level ? 0 : x.level === 'high' ? -1 : 1))
}

export function download(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const makeMessage = (studentId: string, kind: Message['kind'], text: string): Message => ({
  id: uid(), date: today(), time: nowTime(), studentId, kind, text,
})

export const AVA_COLORS = ['#7c6dff', '#0ea5e9', '#22c55e', '#f59e0b', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6']
export const avaColor = (id: string) => AVA_COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % AVA_COLORS.length]

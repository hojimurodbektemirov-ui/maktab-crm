import { makeConversations } from './inbox'
import type { AppData, AttStatus, Grade, Lead, LeadSource, LeadStage, Lesson, Message, PayMethod, Payment, SchoolClass, Settings, Student, Subject, Teacher } from './types'
import { attKey, currentMonth, monthRange, monthlyDue, schoolDays, toISO, today, weekday } from './utils'

/** Har safar bir xil demo ma'lumot chiqishi uchun oddiy tasodifiy generator */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

export function defaultSettings(): Settings {
  const d = new Date()
  const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1
  return {
    schoolName: 'Zafar International School',
    userName: 'Direktor',
    theme: 'dark',
    glass: 'frost',
    palette: 'zafar',
    layout: 'top',
    sidebarCollapsed: false,
    role: 'director',
    yearStart: `${y}-09`,
  }
}

export function emptyData(): AppData {
  return {
    settings: defaultSettings(),
    teachers: [],
    subjects: [],
    classes: [],
    students: [],
    leads: [],
    lessons: [],
    attendance: {},
    grades: [],
    payments: [],
    messages: [],
    conversations: [],
  }
}

const BOYS = ['Abdulloh', 'Muhammad', 'Ali', 'Umar', 'Sardor', 'Jasur', 'Bobur', 'Diyor', 'Asadbek', 'Islom', 'Shohruh', 'Temur', 'Ibrohim', 'Javohir', 'Otabek', 'Behruz', 'Samandar', 'Amir', 'Firdavs', 'Azizbek']
const GIRLS = ['Mohinur', 'Sevinch', 'Madina', 'Oisha', 'Zarina', 'Muslima', 'Dilnoza', 'Shahzoda', 'Robiya', 'Malika', 'Nilufar', 'Hadicha', 'Sabina', 'Asal', 'Laylo', 'Gulnoza', 'Mubina', 'Komila']
const SURNAMES = ['Karimov', 'Rahimov', 'Toshmatov', 'Yusupov', 'Abdullayev', 'Ergashev', 'Qodirov', 'Nazarov', 'Saidov', 'Mirzayev', 'Xolmatov', 'Ismoilov', 'Rustamov', 'Sobirov', 'Hamidov', 'Aliyev', 'Usmonov', 'Jo\'rayev', 'Murodov', 'Sharipov']
const PARENT_M = ['Rustam', 'Anvar', 'Bahodir', 'Sherzod', 'Akmal', 'Dilshod', 'Farrux', 'Jamshid', 'Ulug\'bek', 'Nodir']
const PARENT_F = ['Gulnora', 'Feruza', 'Nargiza', 'Dilfuza', 'Shoira', 'Zulfiya', 'Malika', 'Yulduz']

export function demoData(): AppData {
  const r = rng(20260916)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const settings = defaultSettings()
  const t = today()

  const subjects: Subject[] = [
    { id: 'sub-math', name: 'Matematika', color: '#7c6dff' },
    { id: 'sub-eng', name: 'Ingliz tili', color: '#0ea5e9' },
    { id: 'sub-uz', name: 'Ona tili', color: '#22c55e' },
    { id: 'sub-it', name: 'Informatika', color: '#f59e0b' },
    { id: 'sub-sci', name: 'Tabiiy fanlar', color: '#14b8a6' },
    { id: 'sub-rus', name: 'Rus tili', color: '#ec4899' },
    { id: 'sub-hist', name: 'Tarix', color: '#f97316' },
    { id: 'sub-pe', name: 'Jismoniy tarbiya', color: '#64748b' },
  ]

  const teachers: Teacher[] = [
    { id: 'tch-1', name: 'Nodira Karimova', phone: '+998 90 123 45 67', subjectIds: ['sub-math'], color: '#7c6dff' },
    { id: 'tch-2', name: 'Javlon Rahimov', phone: '+998 91 234 56 78', subjectIds: ['sub-math', 'sub-it'], color: '#a78bfa' },
    { id: 'tch-3', name: 'Emily Carter', phone: '+998 93 345 67 89', subjectIds: ['sub-eng'], color: '#0ea5e9' },
    { id: 'tch-4', name: 'Dilnoza Yusupova', phone: '+998 94 456 78 90', subjectIds: ['sub-eng'], color: '#38bdf8' },
    { id: 'tch-5', name: 'Muxlisa Ergasheva', phone: '+998 95 567 89 01', subjectIds: ['sub-uz', 'sub-hist'], color: '#22c55e' },
    { id: 'tch-6', name: 'Xojimurod Bektemirov', phone: '+998 97 678 90 12', subjectIds: ['sub-it'], color: '#f59e0b' },
    { id: 'tch-7', name: 'Sanjar Qodirov', phone: '+998 98 789 01 23', subjectIds: ['sub-sci'], color: '#14b8a6' },
    { id: 'tch-8', name: 'Olga Petrova', phone: '+998 99 890 12 34', subjectIds: ['sub-rus'], color: '#ec4899' },
    { id: 'tch-9', name: 'Bekzod Nazarov', phone: '+998 90 901 23 45', subjectIds: ['sub-pe', 'sub-hist'], color: '#64748b' },
  ]

  const classDefs: [string, number, string, string, number][] = [
    ['1-A', 1, 'tch-5', '101', 2_800_000],
    ['3-A', 3, 'tch-4', '103', 3_000_000],
    ['5-A', 5, 'tch-1', '201', 3_300_000],
    ['7-A', 7, 'tch-3', '203', 3_500_000],
    ['9-A', 9, 'tch-6', '301', 3_800_000],
    ['11-A', 11, 'tch-2', '303', 4_200_000],
  ]
  const classes: SchoolClass[] = classDefs.map(([name, grade, teacherId, room]) => ({ id: `cls-${name}`, name, grade, teacherId, room }))

  const students: Student[] = []
  const used = new Set<string>()
  for (const [name, grade, , , fee] of classDefs) {
    const n = 11 + Math.floor(r() * 5)
    for (let i = 0; i < n; i++) {
      const g: 'm' | 'f' = r() < 0.52 ? 'm' : 'f'
      let first = ''
      let last = ''
      do {
        first = g === 'm' ? pick(BOYS) : pick(GIRLS)
        const base = pick(SURNAMES)
        last = g === 'm' ? base : base + 'a'
      } while (used.has(first + last))
      used.add(first + last)
      const pm = r() < 0.6
      const by = new Date().getFullYear() - 6 - grade
      const disc = r() < 0.12 ? 10 : r() < 0.06 ? 20 : 0
      const lateJoin = r() < 0.08
      students.push({
        id: `stu-${students.length + 1}`,
        firstName: first,
        lastName: last,
        classId: `cls-${name}`,
        gender: g,
        birthDate: `${by}-${String(1 + Math.floor(r() * 12)).padStart(2, '0')}-${String(1 + Math.floor(r() * 28)).padStart(2, '0')}`,
        parentName: `${pm ? pick(PARENT_M) : pick(PARENT_F)} ${pm ? last.replace(/a$/, '') : last.replace(/v$/, 'va').replace(/va?a$/, 'va')}`,
        parentPhone: `+998 9${Math.floor(r() * 10)} ${100 + Math.floor(r() * 900)} ${10 + Math.floor(r() * 90)} ${10 + Math.floor(r() * 90)}`,
        monthlyFee: fee,
        discount: disc,
        discountReason: disc === 10 ? 'Aka-uka chegirmasi' : disc === 20 ? 'A\'lochi o\'quvchi' : undefined,
        enrolledAt: lateJoin ? `${monthRange(settings.yearStart, currentMonth()).at(-1)}-01` : `${settings.yearStart}-02`,
      })
    }
  }

  // ===== Dars jadvali: har sinfga haftasiga 30 soat, o'qituvchi to'qnashuvisiz =====
  const plan: [string, number][] = [['sub-math', 6], ['sub-eng', 6], ['sub-uz', 4], ['sub-it', 3], ['sub-sci', 4], ['sub-rus', 3], ['sub-hist', 2], ['sub-pe', 2]]
  const lessons: Lesson[] = []
  const busy = new Set<string>()
  for (const c of classes) {
    const slots: [number, number][] = []
    for (let s = 1; s <= 6; s++) for (let d = 1; d <= 6; d++) if (d < 6 || s <= 4) slots.push([d, s])
    // har bir fan uchun bitta o'qituvchi tanlaymiz
    const teacherFor: Record<string, string> = {}
    for (const [sub] of plan) {
      const cand = teachers.filter((x) => x.subjectIds.includes(sub))
      teacherFor[sub] = cand[(c.grade + sub.length) % cand.length].id
    }
    const queue: string[] = plan.flatMap(([sub, n]) => Array(n).fill(sub) as string[])
    // fanlarni haftaga tekis tarqatish
    queue.sort(() => r() - 0.5)
    for (const [d, s] of slots) {
      const idx = queue.findIndex((sub) => !busy.has(`${teacherFor[sub]}|${d}|${s}`) && lessons.filter((x) => x.classId === c.id && x.day === d && x.subjectId === sub).length < 2)
      if (idx < 0) continue
      const sub = queue.splice(idx, 1)[0]
      const tid = teacherFor[sub]
      busy.add(`${tid}|${d}|${s}`)
      lessons.push({ id: `les-${lessons.length + 1}`, classId: c.id, subjectId: sub, teacherId: tid, day: d, slot: s, room: sub === 'sub-it' ? 'IT-lab' : sub === 'sub-pe' ? 'Sport zal' : c.room })
    }
  }

  // ===== Davomat: oxirgi 25 o'quv kuni (bugundan tashqari) =====
  const attendance: Record<string, AttStatus> = {}
  const days = schoolDays(26).filter((d) => d !== t)
  const morningClasses = new Set(classes.slice(0, 4).map((c) => c.id))
  const weak = new Set(students.filter(() => r() < 0.05).map((s) => s.id))
  for (const d of days) {
    for (const s of students) {
      if (s.enrolledAt > d) continue
      const x = r()
      const absentP = weak.has(s.id) && d >= days[days.length - 10] ? 0.35 : 0.04
      attendance[attKey(d, s.id)] = x < absentP ? 'absent' : x < absentP + 0.05 ? 'late' : 'present'
    }
  }

  // Bugun: birinchi 4 sinf ertalab belgilangan
  if (new Date().getDay() !== 0)
    for (const s of students) {
      if (!morningClasses.has(s.classId)) continue
      const x = r()
      attendance[attKey(t, s.id)] = x < 0.05 ? 'absent' : x < 0.1 ? 'late' : 'present'
    }

  // ===== Baholar: har o'quvchiga fanlar bo'yicha =====
  const grades: Grade[] = []
  const ability = new Map(students.map((s) => [s.id, 3.2 + r() * 1.8]))
  const declining = new Set(students.filter((s) => !weak.has(s.id) && r() < 0.04).map((s) => s.id))
  for (const s of students) {
    const cls = classes.find((c) => c.id === s.classId)!
    const subs = plan.map(([sub]) => sub).filter((sub) => sub !== 'sub-pe' || cls.grade < 9)
    for (const d of days) {
      const dayLessons = lessons.filter((l) => l.classId === s.classId && l.day === weekday(d) && subs.includes(l.subjectId))
      for (const l of dayLessons) {
        if (r() > 0.2) continue
        let a = ability.get(s.id)!
        if ((declining.has(s.id) || weak.has(s.id)) && d >= days[days.length - 8]) a -= 1.3
        const v = Math.max(2, Math.min(5, Math.round(a + (r() - 0.5) * 1.6)))
        grades.push({ id: `grd-${grades.length + 1}`, studentId: s.id, subjectId: l.subjectId, date: d, value: v })
      }
    }
  }

  // ===== To'lovlar =====
  const payments: Payment[] = []
  const months = monthRange(settings.yearStart, currentMonth())
  const methods: PayMethod[] = ['Payme', 'Payme', 'Click', 'Click', 'Uzum', 'Naqd', 'Bank']
  for (const s of students) {
    const due = monthlyDue(s)
    const behaviour = r()
    for (const m of months) {
      if (s.enrolledAt.slice(0, 7) > m) continue
      const isLast = m === months.at(-1)
      const isPrev = m === months.at(-2)
      if (behaviour < 0.07 && (isLast || isPrev)) continue // ikki oylik qarzdor
      if (behaviour < 0.2 && isLast) continue // joriy oy hali to'lanmagan
      if (isLast && Number(t.slice(8)) < 10 && behaviour < 0.5) continue
      const day = 1 + Math.floor(r() * (isLast ? Math.min(10, Number(t.slice(8))) : 10))
      const date = `${m}-${String(day).padStart(2, '0')}`
      if (date > t) continue
      payments.push({ id: `pay-${payments.length + 1}`, studentId: s.id, amount: due, date, method: pick(methods), note: `${m} oyi uchun` })
    }
  }

  // ===== Qabul (lidlar) =====
  const stages: LeadStage[] = ['new', 'new', 'new', 'new', 'meeting', 'meeting', 'meeting', 'test', 'test', 'contract', 'contract', 'lost', 'lost']
  const sources: LeadSource[] = ['Instagram', 'Instagram', 'Telegram', 'Tavsiya', 'Tavsiya', 'Sayt', 'Banner']
  const nexts: Record<LeadStage, string[]> = {
    new: ['Qo\'ng\'iroq qilish', 'Narxlarni yuborish', 'Telegramga javob berish'],
    meeting: ['Maktabga ekskursiya', 'Direktor bilan suhbat'],
    test: ['Kirish testi: matematika + ingliz', 'Test natijasini aytish'],
    contract: ['Shartnoma imzolandi'],
    lost: ['Narx qimmatlik qildi', 'Boshqa maktabni tanladi'],
  }
  const leads: Lead[] = stages.map((stage, i) => {
    const g = r() < 0.5
    const last = pick(SURNAMES)
    const dd = new Date()
    dd.setDate(dd.getDate() - Math.floor(r() * 30))
    return {
      id: `lead-${i + 1}`,
      childName: `${g ? pick(BOYS) : pick(GIRLS)} ${g ? last : last + 'a'}`,
      parentName: `${pick(PARENT_M)} ${last}`,
      phone: `+998 9${Math.floor(r() * 10)} ${100 + Math.floor(r() * 900)} ${10 + Math.floor(r() * 90)} ${10 + Math.floor(r() * 90)}`,
      grade: 1 + Math.floor(r() * 11),
      source: pick(sources),
      stage,
      createdAt: toISO(dd),
      nextStep: pick(nexts[stage]),
    }
  })

  const messages: Message[] = []
  const first = students[0]
  const lastPay = payments.filter((p) => p.studentId === first.id).at(-1)
  if (lastPay) messages.push({ id: 'msg-1', date: lastPay.date, time: '10:24', studentId: first.id, kind: 'payment', text: `✅ To'lov qabul qilindi: ${lastPay.amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm (${lastPay.method}).\nRahmat, ${first.parentName}!` })
  const y = days.at(-1)
  if (y) {
    const g = grades.filter((x) => x.studentId === first.id && x.date === y)
    messages.push({ id: 'msg-2', date: y, time: '18:00', studentId: first.id, kind: 'daily', text: `📚 ${first.firstName}ning kuni\n\nDavomat: keldi ✅\n${g.length ? `Baholar: ${g.map((x) => `${subjects.find((z) => z.id === x.subjectId)?.name} ${x.value}`).join(', ')}` : 'Bugun baho olmadi'}\nUy vazifasi: Matematika, 45-mashq` })
  }

  return { settings: { ...settings, parentStudentId: students[0]?.id, teacherId: 'tch-6' }, teachers, subjects, classes, students, leads, lessons, attendance, grades, payments, messages, conversations: makeConversations(students) }
}

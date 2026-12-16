export type GlassStyle = 'frost' | 'milk' | 'prism' | 'clear'

export type Role = 'director' | 'teacher' | 'parent'

export type Page =
  | 'dashboard'
  | 'leads'
  | 'students'
  | 'classes'
  | 'schedule'
  | 'attendance'
  | 'grades'
  | 'payments'
  | 'inbox'
  | 'parent'
  | 'settings'

export interface Settings {
  schoolName: string
  userName: string
  theme: 'dark' | 'light' | 'system'
  glass: GlassStyle
  palette: string
  /** Foydalanuvchi tanlagan asosiy rang (palitradan ustun) */
  accent?: string
  layout: 'top' | 'side' | 'dock'
  sidebarCollapsed: boolean
  role: Role
  /** Ota-ona rejimida ko'rsatiladigan farzand */
  parentStudentId?: string
  /** O'qituvchi rejimida kim sifatida kirilgan */
  teacherId?: string
  /** O'quv yili boshlanadigan oy, YYYY-MM */
  yearStart: string
}

export interface Teacher {
  id: string
  name: string
  phone: string
  subjectIds: string[]
  color: string
}

export interface Subject {
  id: string
  name: string
  color: string
}

export interface SchoolClass {
  id: string
  name: string // "5-A"
  grade: number
  teacherId: string // sinf rahbari
  room: string
}

export interface Student {
  id: string
  firstName: string
  lastName: string
  classId: string
  gender: 'm' | 'f'
  birthDate: string
  parentName: string
  parentPhone: string
  monthlyFee: number
  discount: number // foiz
  discountReason?: string
  enrolledAt: string // YYYY-MM-DD
  notes?: string
}

export type LeadStage = 'new' | 'meeting' | 'test' | 'contract' | 'lost'
export type LeadSource = 'Instagram' | 'Telegram' | 'Tavsiya' | 'Sayt' | 'Banner'

export interface Lead {
  id: string
  childName: string
  parentName: string
  phone: string
  grade: number
  source: LeadSource
  stage: LeadStage
  createdAt: string
  nextStep?: string
  note?: string
}

export interface Lesson {
  id: string
  classId: string
  subjectId: string
  teacherId: string
  day: number // 1 = Dushanba … 6 = Shanba
  slot: number // 1..7
  room: string
}

export type AttStatus = 'present' | 'absent' | 'late'

export interface Grade {
  id: string
  studentId: string
  subjectId: string
  date: string
  value: number // 2..5
}

export type PayMethod = 'Naqd' | 'Payme' | 'Click' | 'Uzum' | 'Bank'

export interface Payment {
  id: string
  studentId: string
  amount: number
  date: string
  method: PayMethod
  note?: string
}

export interface Message {
  id: string
  date: string
  time: string
  studentId: string
  kind: 'absence' | 'daily' | 'payment' | 'custom'
  text: string
}

export type ChatFrom = 'parent' | 'school' | 'note'
export interface ChatMsg {
  id: string
  from: ChatFrom
  text: string
  date: string
  time: string
  /** AI tomonidan tayyorlangan javob */
  ai?: boolean
}
export type ConvStatus = 'open' | 'pending' | 'resolved'
export type Channel = 'Telegram' | 'Ilova' | 'Qo\'ng\'iroq'
export interface Conversation {
  id: string
  studentId: string
  channel: Channel
  status: ConvStatus
  unread: number
  messages: ChatMsg[]
}

export interface AppData {
  settings: Settings
  teachers: Teacher[]
  subjects: Subject[]
  classes: SchoolClass[]
  students: Student[]
  leads: Lead[]
  lessons: Lesson[]
  /** kalit: `${date}|${studentId}`; yozuv yo'q = darsda bo'lgan deb hisoblanmaydi (belgilanmagan) */
  attendance: Record<string, AttStatus>
  grades: Grade[]
  payments: Payment[]
  messages: Message[]
  conversations: Conversation[]
}

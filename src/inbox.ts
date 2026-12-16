import type { AppData, Channel, ChatMsg, Conversation, ConvStatus, Student } from './types'
import { attendanceStats, avg, balance, fmt, monthlyDue, schoolDays, toISO, today } from './utils'

/** Ota-onalar bilan murojaatlar uchun namunaviy suhbatlar */
type Script = { channel: Channel; status: ConvStatus; unread: number; lines: [ChatMsg['from'], string, number][] }

const SCRIPTS: ((st: Student) => Script)[] = [
  (s) => ({ channel: 'Telegram', status: 'open', unread: 2, lines: [
    ['parent', `Assalomu alaykum! ${s.firstName} bugun isitmasi chiqib qoldi, maktabga bora olmaydi.`, 95],
    ['parent', 'Uy vazifalarini qayerdan bilsak bo\'ladi?', 93],
  ] }),
  (s) => ({ channel: 'Telegram', status: 'pending', unread: 0, lines: [
    ['parent', 'Kontrakt to\'lovini ikki qismga bo\'lib to\'lasak bo\'ladimi? Bu oy biroz qiyin bo\'lyapti.', 300],
    ['school', `Va alaykum assalom! Albatta, buni buxgalteriya bilan kelishamiz. ${s.firstName} uchun reja tuzib, bugun javob beramiz.`, 290],
    ['note', 'Buxgalteriya: 2 qismga bo\'lish mumkin, 15-sanagacha birinchi qism.', 240],
  ] }),
  (s) => ({ channel: 'Ilova', status: 'open', unread: 1, lines: [
    ['parent', `Salom. ${s.firstName}ning matematikadan bahosi tushib ketdi, nima qilsak bo'ladi? Qo'shimcha dars bormi?`, 48],
  ] }),
  (_s) => ({ channel: 'Telegram', status: 'open', unread: 1, lines: [
    ['parent', 'Ertaga maktab avtobusi soat nechada keladi?', 22],
  ] }),
  (s) => ({ channel: 'Qo\'ng\'iroq', status: 'resolved', unread: 0, lines: [
    ['note', `Ota-onasi qo'ng'iroq qildi: ${s.firstName}ni juma kuni 12:00 da olib ketishadi (shifokor ko'rigi).`, 1500],
    ['school', 'Qabul qilindi, sinf rahbariga yetkazildi. ✅', 1490],
  ] }),
  (_s) => ({ channel: 'Ilova', status: 'resolved', unread: 0, lines: [
    ['parent', 'Ota-onalar majlisi qachon bo\'ladi?', 2900],
    ['school', 'Shanba kuni soat 10:00 da, aktlar zalida. Kutib qolamiz!', 2880],
    ['parent', 'Rahmat, albatta boramiz 🙏', 2870],
  ] }),
  (s) => ({ channel: 'Telegram', status: 'pending', unread: 0, lines: [
    ['parent', `${s.firstName} ingliz tili to'garagiga yozilmoqchi. Joy bormi?`, 700],
    ['school', 'Ha, seshanba va payshanba 15:00 dagi guruhda 2 ta joy bor. Ro\'yxatga qo\'shaymi?', 690],
  ] }),
  (_s) => ({ channel: 'Telegram', status: 'open', unread: 3, lines: [
    ['parent', 'Assalomu alaykum', 12],
    ['parent', `To'lovni Payme orqali qildim, lekin ilovada hali ko'rinmayapti`, 11],
    ['parent', 'Chekni yuborsam bo\'ladimi?', 10],
  ] }),
]

function stamp(minAgo: number) {
  const d = new Date(Date.now() - minAgo * 60000)
  return { date: toISO(d), time: d.toTimeString().slice(0, 5) }
}

export function makeConversations(students: Student[]): Conversation[] {
  if (!students.length) return []
  const step = Math.max(1, Math.floor(students.length / SCRIPTS.length))
  return SCRIPTS.map((fn, i) => {
    const s = students[(i * step + 3) % students.length]
    const sc = fn(s)
    return {
      id: `conv-${i + 1}`,
      studentId: s.id,
      channel: sc.channel,
      status: sc.status,
      unread: sc.unread,
      messages: sc.lines.map(([from, text, ago], j) => ({ id: `cm-${i}-${j}`, from, text, ...stamp(ago) })),
    }
  })
}

/** Suhbat va o'quvchi ma'lumotiga qarab AI javob loyihasi (prototipda qoidalarga asoslangan) */
export function draftReply(c: Conversation, data: AppData): string {
  const s = data.students.find((x) => x.id === c.studentId)
  if (!s) return 'Assalomu alaykum! Murojaatingiz uchun rahmat, tez orada javob beramiz.'
  // oxirgi maktab javobidan keyingi barcha ota-ona xabarlari
  const tail: string[] = []
  for (const m of [...c.messages].reverse()) { if (m.from === 'school') break; if (m.from === 'parent') tail.push(m.text) }
  const last = (tail.length ? tail : [c.messages.filter((m) => m.from === 'parent').at(-1)?.text ?? '']).join(' ').toLowerCase()
  const name = s.firstName
  const parent = s.parentName.split(' ')[0]
  const bal = balance(s, data)
  const att = attendanceStats(s.id, data, schoolDays(10))
  const gs = data.grades.filter((g) => g.studentId === s.id)
  const a = avg(gs.slice(-10))

  if (/kasal|isitma|bora olmaydi|kelmaydi|shifokor/.test(last))
    return `Va alaykum assalom, ${parent}! ${name}ga tezroq sog'ayishini tilaymiz 🙏 Sababli dars qoldirish sifatida belgiladik. Uy vazifalari har kuni soat 18:00 da shu yerga va ilovaga yuboriladi.`
  const hw = /vazifa/.test(last) ? ' Bugungi uy vazifalari kechqurun 18:00 da shu chatga va ota-ona ilovasiga keladi.' : ''
  if (/to'lov|payme|click|chek|kontrakt|qism/.test(last))
    return bal < 0
      ? `Va alaykum assalom, ${parent}! Hozirgi qoldiq: ${fmt(-bal)}. Oylik to'lov ${fmt(monthlyDue(s))}. Payme to'lovi odatda 10 daqiqada tushadi — chekni shu yerga yuborsangiz, qo'lda tekshirib beramiz.`
      : `Va alaykum assalom, ${parent}! ${name} bo'yicha qarzdorlik yo'q, barcha to'lovlar qabul qilingan ✅ Rahmat!`
  if (/baho|matematika|qo'shimcha|tushib/.test(last))
    return `Va alaykum assalom! ${name}ning oxirgi 10 ta bahosi o'rtacha ${a ? a.toFixed(1).replace('.', ',') : '—'}. Fan o'qituvchisi bilan gaplashdik: seshanba va payshanba 15:00 da bepul qo'shimcha mashg'ulot bor. Yozib qo'yaylikmi?`
  if (/avtobus|transport|soat nechada/.test(last))
    return `Va alaykum assalom! Ertaga avtobus odatdagidek 07:40 da bekatda bo'ladi. ${name} oxirgi 10 kunda davomati ${att.rate}% — juda yaxshi!`
  if (/majlis|tadbir/.test(last)) return 'Ota-onalar majlisi shanba kuni soat 10:00 da, aktlar zalida bo\'ladi. Kutib qolamiz!'
  if (hw) return `Va alaykum assalom, ${parent}!${hw}`
  return `Va alaykum assalom, ${parent}! Murojaatingiz uchun rahmat. ${name} bo'yicha ma'lumotni tekshirib, bugun ${today().slice(8)}-sanada to'liq javob beramiz.`
}

export const QUICK_REPLIES = ['Assalomu alaykum! Qanday yordam bera olamiz?', 'Tekshirib, tez orada javob beramiz.', 'Rahmat, qabul qilindi ✅', 'Sinf rahbariga yetkazdik.']

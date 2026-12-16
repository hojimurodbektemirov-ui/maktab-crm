# MaktabOS — xususiy maktab uchun CRM (prototip)

Xususiy maktablar va o'quv markazlari uchun CRM va maktab boshqaruv tizimining ishlaydigan prototipi. Veracross, PowerSchool, Classe365 kabi tizimlardagi "bitta o'quvchi yozuvi" g'oyasi asosida qurilgan, interfeys o'zbek tilida, uslub — "liquid glass", ranglar va shrift (Krub) Zafar International School brendbuki asosida.

Jonli sayt: https://hojimurodbektemirov-ui.github.io/maktab-crm/ (har bir `main` push'da avtomatik yangilanadi)

## Bo'limlar

| Bo'lim | Nima qiladi |
|---|---|
| **Boshqaruv paneli** | O'quvchilar soni, bugungi davomat, oylik tushum va reja, qarzdorlik, AI xavf signallari, qabul voronkasi, hozir o'tayotgan darslar |
| **Qabul** | Arizalar kanbani (yangi → suhbat → test → shartnoma), surib o'tkazish, kanallar konversiyasi, shartnomadan o'quvchi yaratish |
| **O'quvchilar** | Qidiruv, sinf va xavf filtri, o'quvchi kartasi (baholar, davomat, to'lovlar bir joyda), CSV eksport |
| **Sinflar** | Sinf rahbari, xona, o'rtacha baho, davomat, qarzdorlar, sinflar reytingi |
| **Dars jadvali** | Sinf yoki o'qituvchi bo'yicha haftalik jadval, o'qituvchi va xona to'qnashuvini aniqlash |
| **Davomat** | Bir bosishda belgilash; "Kelmadi" bosilsa ota-onaga darhol Telegram xabar (demo) |
| **Baholar** | Elektron jurnal, baho qo'yish, o'rtacha, sinf reytingi, baholar taqsimoti |
| **To'lovlar** | Oylik kontrakt va chegirmalar, qarzdorlar, eslatma yuborish, Payme/Click/Uzum/Naqd/Bank, kvitansiya |
| **Ota-ona ilovasi** | Telegram bot va Mini App ko'rinishi: kun yakuni xabari, baholar, to'lov, jadval |
| **Sozlamalar** | Maktab nomi, o'quv yili, rol (Direktor / O'qituvchi / Ota-ona), JSON zaxira nusxa |

**Rollar:** yon paneldagi pastki tugmalar bilan Direktor, O'qituvchi va Ota-ona ko'rinishlari almashadi. O'qituvchi to'lov va qabulni ko'rmaydi, ota-ona faqat o'z farzandini ko'radi.

**Maxfiylik:** prototipda barcha ma'lumotlar faqat brauzeringizda (localStorage) saqlanadi va hech qayerga yuborilmaydi. Demo maktabdagi ismlar to'qima. Telegram, SMS va to'lov tizimlari hozircha faqat namoyish uchun.

## Ko'rinish

- Yuqori menyu (suyuq "pill" animatsiyasi bilan), chap tomonda tezkor amallar paneli, har sahifa sarlavhasida jonli ko'rsatkichlar.
- **Ctrl+K** yoki **/** — tezkor qidiruv: bo'limlar, o'quvchilar (karta ochiladi), arizalar.
- Sozlamalar → Ko'rinish: mavzu (kunduzgi / tungi / tizim), shisha turi (Ayoz, Sut, Prizma, Tiniq · Okean), palitra (Zafar standart + 6 ta), istalgan asosiy rang, menyu joylashuvi (tepada / chapda). Hammasi jonli o'zgaradi va shu qurilmada saqlanadi.

## Yangi bo'limlar va imkoniyatlar

- **Murojaatlar** — ota-onalar bilan Telegram, ilova va qo'ng'iroq orqali kelgan barcha suhbatlar bir joyda. Holatlar (ochiq / kutilmoqda / hal qilindi), kutish vaqti, ichki eslatmalar, tezkor javoblar, **AI javob taklifi** va yonida o'quvchining CRM kartasi (davomat, baho, balans).
- **Moslashuvchi menyu** — tepada, yon panel (yig'iladi) yoki suzuvchi dock. 10 ta mavzu tanlagichi tepadagi rangli tugmada.
- **Panel** — "AI'dan so'rang" qatori, qabul oqimi grafigi, oylik to'lov rejasi va oy davomat kalendari.
- **Qabul kanbani** — issiq / iliq / sovuq teglar, har kartada bosqich progressi, ustun ehtimoli.

## Ishga tushirish

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/ — istalgan statik hostingga
npm run build:single # dist-single/index.html — bitta fayl, internetsiz ham ochiladi
```

Texnologiyalar: React 19, TypeScript, Vite, lucide-react. Grafiklar tashqi kutubxonasiz, SVG'da yozilgan.

## Keyingi qadamlar (haqiqiy versiya)

- Backend: Node.js (NestJS) + PostgreSQL, O'zbekistondagi serverda (shaxsiy ma'lumotlar qonuni)
- Haqiqiy Telegram bot va Mini App (grammY)
- Payme, Click, Uzum to'lov integratsiyasi
- Uy vazifasi va LMS, ish haqi, xarajatlar

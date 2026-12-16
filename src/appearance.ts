import type { GlassStyle, Settings } from './types'

export interface Palette { key: string; label: string; hint: string; primary: string; secondary: string }

/** Zafar — maktab brendi (standart). Qolganlari maktab o'zi tanlashi uchun */
export const PALETTES: Palette[] = [
  { key: 'zafar', label: 'Zafar', hint: 'Yashil · sariq (brend)', primary: '#2eb43f', secondary: '#f6cb16' },
  { key: 'gold', label: 'Oltin', hint: 'Sariq · yashil', primary: '#eab308', secondary: '#2eb43f' },
  { key: 'lagoon', label: 'Laguna', hint: 'Firuza · havorang', primary: '#14b8a6', secondary: '#38bdf8' },
  { key: 'harbor', label: 'Safir', hint: 'Chuqur ko\'k', primary: '#3b82f6', secondary: '#22d3ee' },
  { key: 'reef', label: 'Marjon', hint: 'Firuza · pushti', primary: '#2dd4bf', secondary: '#fb7185' },
  { key: 'ruby', label: 'Yoqut', hint: 'Qizil · to\'q sariq', primary: '#f43f5e', secondary: '#fb923c' },
  { key: 'ember', label: 'Olov', hint: 'To\'q sariq', primary: '#f97316', secondary: '#facc15' },
  { key: 'plum', label: 'Ametist', hint: 'Binafsha', primary: '#a855f7', secondary: '#f472b6' },
  { key: 'fern', label: 'Peridot', hint: 'Laym yashil', primary: '#84cc16', secondary: '#2dd4bf' },
  { key: 'onyx', label: 'Oniks', hint: 'Qora · fil suyagi', primary: '#a8a29e', secondary: '#e7e5e4' },
]

export const GLASSES: { key: GlassStyle; label: string; hint: string }[] = [
  { key: 'frost', label: 'Ayoz', hint: 'Klassik muzli shisha' },
  { key: 'milk', label: 'Sut', hint: 'Quyuqroq, tinch' },
  { key: 'prism', label: 'Prizma', hint: 'Kamalak qirralar' },
  { key: 'clear', label: 'Tiniq · Okean', hint: 'Fon ko\'rinib turadi' },
]

export const paletteOf = (s: Settings) => PALETTES.find((p) => p.key === s.palette) ?? PALETTES[0]

export function resolveTheme(s: Settings): 'dark' | 'light' {
  if (s.theme === 'system') return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  return s.theme
}

/** Mavzu, shisha va palitrani butun ilovaga darhol qo'llaydi */
export function applyAppearance(s: Settings) {
  const root = document.documentElement
  const p = paletteOf(s)
  root.dataset.theme = resolveTheme(s)
  root.dataset.glass = s.glass ?? 'frost'
  root.style.setProperty('--p', s.accent || p.primary)
  root.style.setProperty('--s', p.secondary)
}

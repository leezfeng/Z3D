import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type EditorLocale = 'en' | 'zh'

const STORAGE_KEY = 'pascal-editor-locale'

function detectDefaultLocale(): EditorLocale {
  if (typeof navigator === 'undefined') return 'en'
  const lang = navigator.language.toLowerCase()
  return lang.startsWith('zh') ? 'zh' : 'en'
}

type LocaleState = {
  locale: EditorLocale
  setLocale: (locale: EditorLocale) => void
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: detectDefaultLocale(),
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({ locale: state.locale }),
    },
  ),
)

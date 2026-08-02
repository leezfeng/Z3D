'use client'

import { type ReactNode, useCallback, useEffect } from 'react'
import { useLocaleStore, type EditorLocale } from '../store/use-locale'
import { translate } from './translate'

export { getShortcutCategories } from './shortcut-catalog'
export type { ShortcutCatalogCategory, ShortcutCatalogEntry } from './shortcut-catalog'

export function useT() {
  const locale = useLocaleStore((state) => state.locale)
  return useCallback(
    (key: string, fallback?: string) => translate(locale, key, fallback),
    [locale],
  )
}

export function useLocale() {
  const locale = useLocaleStore((state) => state.locale)
  const setLocale = useLocaleStore((state) => state.setLocale)
  return { locale, setLocale }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useLocaleStore((state) => state.locale)

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en'
  }, [locale])

  return children
}

export type { EditorLocale }

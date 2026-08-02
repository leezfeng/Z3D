import type { EditorLocale } from '../store/use-locale'
import { enMessages } from './messages/en'
import { zhMessages } from './messages/zh'
import { translateUi } from './ui-strings'

const catalogs = {
  en: enMessages,
  zh: zhMessages,
} as const

type MessageTree = typeof enMessages

function getPath(tree: Record<string, unknown> | MessageTree, path: string): string | undefined {
  const parts = path.split('.')
  let current: unknown = tree
  for (const part of parts) {
    if (typeof current !== 'object' || current === null || !(part in current)) {
      return undefined
    }
    current = (current as Record<string, unknown>)[part]
  }
  return typeof current === 'string' ? current : undefined
}

export function translate(
  locale: EditorLocale,
  key: string,
  fallback?: string,
): string {
  const value =
    getPath(catalogs[locale] as Record<string, unknown>, key) ??
    getPath(catalogs.en as Record<string, unknown>, key)
  return value ?? fallback ?? key
}

export function translateNodeType(
  locale: EditorLocale,
  type: string,
  fallback?: string,
): string {
  const base = fallback ?? type
  const keyed = translate(locale, `node.${type}`, base)
  return locale === 'zh' ? translateUi(locale, keyed) : keyed
}

export function translateBuildType(
  locale: EditorLocale,
  id: string,
  fallback?: string,
): string {
  const base = fallback ?? id
  const keyed = translate(locale, `build.${id}`, base)
  return locale === 'zh' ? translateUi(locale, keyed) : keyed
}

export { translateUi, translateUiOptional, translateDisplayLabel } from './ui-strings'

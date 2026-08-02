import type { LevelNode } from '@pascal-app/core'
import { getDefaultLevelName } from '@pascal-app/core'
import type { EditorLocale } from '../store/use-locale'
import { translateUi } from './ui-strings'

export function getLocalizedLevelDisplayName(
  locale: EditorLocale,
  level: Pick<LevelNode, 'name' | 'level'>,
): string {
  if (level.name) return level.name
  return translateUi(locale, getDefaultLevelName(level.level))
}

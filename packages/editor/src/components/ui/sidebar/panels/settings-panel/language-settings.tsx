'use client'

import { useLocale, useT } from '../../../../../i18n'
import { Button } from './../../../../../components/ui/primitives/button'

export function LanguageSettings() {
  const t = useT()
  const { locale, setLocale } = useLocale()

  return (
    <div className="space-y-2">
      <label className="font-medium text-muted-foreground text-xs uppercase">
        {t('common.language')}
      </label>
      <div className="flex gap-2">
        <Button
          className="flex-1"
          onClick={() => setLocale('zh')}
          variant={locale === 'zh' ? 'default' : 'outline'}
        >
          {t('common.languageZh')}
        </Button>
        <Button
          className="flex-1"
          onClick={() => setLocale('en')}
          variant={locale === 'en' ? 'default' : 'outline'}
        >
          {t('common.languageEn')}
        </Button>
      </div>
    </div>
  )
}

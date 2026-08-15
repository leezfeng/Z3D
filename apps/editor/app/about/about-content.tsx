'use client'

import { I18nProvider, useT } from '@pascal-app/editor'
import Image from 'next/image'
import Link from 'next/link'

function AboutBody() {
  const t = useT()

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-border border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-6 py-4">
          <nav className="flex items-center gap-4 text-sm">
            <Link
              className="text-muted-foreground transition-colors hover:text-foreground"
              href="/"
            >
              {t('about.home')}
            </Link>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium text-foreground">{t('about.title')}</span>
          </nav>
        </div>
      </header>

      <main className="container mx-auto flex max-w-2xl flex-col items-center gap-8 px-6 py-12 text-center">
        <div className="flex w-full max-w-lg items-center justify-center">
          <Image
            alt="Auto3D"
            className="h-auto max-h-32 w-full rounded-2xl object-contain"
            height={128}
            priority
            src="/image/logo.png"
            width={480}
          />
        </div>

        <div className="space-y-3">
          <h1 className="font-bold text-3xl tracking-tight">{t('about.heading')}</h1>
          <p className="text-muted-foreground text-sm leading-relaxed">{t('about.tagline')}</p>
        </div>

        <dl className="grid w-full gap-4 rounded-lg border border-border bg-muted/30 p-6 text-left text-sm">
          <div className="grid gap-1">
            <dt className="text-muted-foreground text-xs uppercase tracking-wide">
              {t('about.versionLabel')}
            </dt>
            <dd className="font-medium">{t('about.version')}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground text-xs uppercase tracking-wide">
              {t('about.licenseLabel')}
            </dt>
            <dd className="font-medium">{t('about.license')}</dd>
          </div>
        </dl>

        <p className="max-w-md text-muted-foreground text-sm leading-relaxed">{t('about.body')}</p>

        <Link
          className="text-foreground text-sm underline underline-offset-4 hover:text-foreground/80"
          href="/"
        >
          {t('about.backToEditor')}
        </Link>
      </main>
    </div>
  )
}

export function AboutPageContent() {
  return (
    <I18nProvider>
      <AboutBody />
    </I18nProvider>
  )
}

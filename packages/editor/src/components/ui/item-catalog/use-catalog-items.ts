'use client'

import { useEffect, useState } from 'react'
import { CATALOG_ITEMS, type CatalogItem } from './catalog-items'

export function isDesktopCatalogMode(): boolean {
  return process.env.NEXT_PUBLIC_DESKTOP_CATALOG === '1'
}

export function useCatalogItems(): { items: CatalogItem[]; ready: boolean } {
  const desktop = isDesktopCatalogMode()
  const [items, setItems] = useState<CatalogItem[]>(desktop ? [] : CATALOG_ITEMS)
  const [ready, setReady] = useState(!desktop)

  useEffect(() => {
    if (!desktop) return
    let cancelled = false
    import('./catalog-items.desktop')
      .then((mod) => {
        if (!cancelled) {
          setItems(mod.DESKTOP_CATALOG_ITEMS)
          setReady(true)
        }
      })
      .catch((error) => {
        console.error('[editor] Failed to load desktop catalog', error)
        if (!cancelled) {
          setItems(CATALOG_ITEMS)
          setReady(true)
        }
      })
    return () => {
      cancelled = true
    }
  }, [desktop])

  return { items, ready }
}

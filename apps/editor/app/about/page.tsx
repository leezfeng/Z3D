import type { Metadata } from 'next'
import { AboutPageContent } from './about-content'

export const metadata: Metadata = {
  title: '关于 Z3D',
  description: 'Z3D 三维场景编辑器',
}

export default function AboutPage() {
  return <AboutPageContent />
}

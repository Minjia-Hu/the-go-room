import { useCallback, useEffect, useState } from 'react'

export type Page = 'lessons' | 'practice' | 'play' | 'replay'

const PAGES: readonly Page[] = ['lessons', 'practice', 'play', 'replay']

export function pageFromHash(hash: string): Page {
  const key = hash.replace(/^#\/?/, '')
  if (key.startsWith('lessons/')) return 'lessons'
  return (PAGES as readonly string[]).includes(key) ? (key as Page) : 'lessons'
}

/** 课程地址带稳定的单元 ID；首页和卷目入口不带 ID。 */
export function usePage() {
  const [hash, setHash] = useState(() => window.location.hash)

  useEffect(() => {
    const onChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((next: Page, unitId?: string) => {
    const target = next === 'lessons' && unitId ? `#/lessons/${unitId}` : `#/${next}`
    if (window.location.hash !== target) window.location.hash = target
    setHash(target)
  }, [])

  const lessonId = /^#\/?lessons\/(.+)$/.exec(hash)?.[1]
  return { page: pageFromHash(hash), lessonId, navigate }
}

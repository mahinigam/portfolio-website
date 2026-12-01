import { useCallback, useEffect, useRef, useState } from 'react'

const PROJECT_PREFIX = '#/work/'
const HOME_HASH = '#/'

function readProjectId(): string | null {
  if (typeof window === 'undefined') return null
  const hash = window.location.hash
  if (!hash.startsWith(PROJECT_PREFIX)) return null

  const id = decodeURIComponent(hash.slice(PROJECT_PREFIX.length))
  return id.length > 0 ? id : null
}

export function useRoute() {
  const [projectId, setProjectId] = useState<string | null>(readProjectId)
  const homeScroll = useRef(0)
  const pendingSection = useRef<string | null>(null)
  const projectIdRef = useRef(projectId)
  projectIdRef.current = projectId

  useEffect(() => {
    if (readProjectId()) window.scrollTo(0, 0)

    const onHashChange = () => {
      const next = readProjectId()
      const current = projectIdRef.current

      if (next) {
        if (!current) homeScroll.current = window.scrollY
        setProjectId(next)
        window.scrollTo(0, 0)
        return
      }

      setProjectId(null)
      const section = pendingSection.current
      pendingSection.current = null
      window.requestAnimationFrame(() => {
        if (section) {
          document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        } else {
          window.scrollTo(0, homeScroll.current)
        }
      })
    }

    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const openProject = useCallback((id: string) => {
    if (readProjectId() === id) return
    window.location.hash = `${PROJECT_PREFIX}${encodeURIComponent(id)}`
  }, [])

  const goHome = useCallback((sectionId?: string) => {
    if (readProjectId()) {
      pendingSection.current = sectionId ?? null
      window.location.hash = HOME_HASH
      return
    }

    if (sectionId) {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [])

  return { projectId, openProject, goHome }
}

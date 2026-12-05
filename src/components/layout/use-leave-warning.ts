import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { usePlanResult } from '@/components/comparison/plan-result-context'
import { readQuestionnaireDraft } from '@/lib/questionnaireDraftStorage'

/**
 * Asks the browser to confirm before a refresh or tab close that would lose something: generated
 * results anywhere in the app, or answers on the questionnaire (kept on refresh, not on close).
 * The browser supplies the message; it cannot be customised.
 */
export function useLeaveWarning() {
  const { pathname } = useLocation()
  const { result } = usePlanResult()

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      const hasAnswers = pathname === '/questionnaire' && readQuestionnaireDraft() !== null
      if (!result && !hasAnswers) return

      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [pathname, result])
}

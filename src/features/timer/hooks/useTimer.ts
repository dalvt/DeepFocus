import { useContext } from 'react'
import { TimerContext } from '../context/timer-context-def'
import type { TimerContextType } from '../context/timer-context-def'

export const useTimer = (): TimerContextType => {
  const context = useContext(TimerContext)
  if (!context) {
    throw new Error('useTimer must be used within a TimerProvider')
  }
  return context
}

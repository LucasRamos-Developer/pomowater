import React, { useEffect, useState } from 'react'
import { TimerStatus, TimerState } from '../../../shared/types'
import './Overlay.css'

const Overlay: React.FC = () => {
  const [status, setStatus] = useState<TimerStatus>({
    state: TimerState.SHORT_BREAK,
    remainingSeconds: 0,
    totalSeconds: 0,
    cyclesCompleted: 0,
    isPaused: false
  })

  useEffect(() => {
    // Get initial status
    window.api.getStatus().then(setStatus)

    // Subscribe to updates
    const unsubscribe = window.api.onTimerUpdate((newStatus) => {
      setStatus(newStatus)
    })

    return unsubscribe
  }, [])

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const isBreak = status.state === TimerState.SHORT_BREAK || status.state === TimerState.LONG_BREAK
  const breakType = status.state === TimerState.LONG_BREAK ? 'longa' : 'curta'

  return (
    <div className="overlay-container">
      <div className="overlay-content">
        <div className="water-icon">💧</div>
        <h1 className="overlay-title">Hora de se hidratar!</h1>
        <p className="overlay-subtitle">
          {isBreak ? `Pausa ${breakType} em andamento` : 'Pausando...'}
        </p>
        <div className="overlay-timer">{formatTime(status.remainingSeconds)}</div>
        <div className="overlay-message">
          <p>Aproveite para:</p>
          <ul>
            <li>Beber água 💧</li>
            <li>Alongar-se 🧘</li>
            <li>Descansar os olhos 👀</li>
          </ul>
        </div>
        <div className="overlay-hint">
          A tela será desbloqueada automaticamente
        </div>
      </div>
      <div className="overlay-background"></div>
    </div>
  )
}

export default Overlay

import React, { useEffect, useState } from 'react'
import { TimerStatus, TimerState, Stats } from '../../../shared/types'
import './Timer.css'

const Timer: React.FC = () => {
  const [status, setStatus] = useState<TimerStatus>({
    state: TimerState.IDLE,
    remainingSeconds: 0,
    totalSeconds: 0,
    cyclesCompleted: 0,
    isPaused: false
  })
  const [stats, setStats] = useState<Stats>({
    today: 0,
    thisWeek: 0,
    lastReset: Date.now()
  })

  useEffect(() => {
    // Get initial status
    window.api.getStatus().then(setStatus)
    window.api.getStats().then(setStats)

    // Subscribe to updates
    const unsubscribe = window.api.onTimerUpdate((newStatus) => {
      setStatus(newStatus)
      // Refresh stats when work completes
      if (newStatus.state === TimerState.SHORT_BREAK || newStatus.state === TimerState.LONG_BREAK) {
        window.api.getStats().then(setStats)
      }
    })

    return unsubscribe
  }, [])

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getStateLabel = (): string => {
    switch (status.state) {
      case TimerState.WORK:
        return 'Trabalhando'
      case TimerState.SHORT_BREAK:
        return 'Pausa Curta'
      case TimerState.LONG_BREAK:
        return 'Pausa Longa'
      case TimerState.PAUSED:
        return 'Pausado'
      case TimerState.TEMP_PAUSED:
        return 'Pausado Temporariamente'
      default:
        return 'Pronto para começar'
    }
  }

  const getProgress = (): number => {
    if (status.totalSeconds === 0) return 0
    return ((status.totalSeconds - status.remainingSeconds) / status.totalSeconds) * 100
  }

  const handleStart = () => {
    window.api.startTimer()
  }

  const handlePause = () => {
    window.api.pauseTimer()
  }

  const handleResume = () => {
    window.api.resumeTimer()
  }

  const handleSkip = () => {
    window.api.skipTimer()
  }

  const handleReset = () => {
    if (confirm('Tem certeza que deseja resetar o timer?')) {
      window.api.resetTimer()
    }
  }

  const handleSettings = () => {
    window.api.showSettings()
  }

  const isIdle = status.state === TimerState.IDLE
  const isPaused = status.state === TimerState.PAUSED
  const isTempPaused = status.state === TimerState.TEMP_PAUSED
  const isRunning = !isIdle && !isPaused && !isTempPaused

  return (
    <div className="timer-container">
      <div className="timer-header">
        <h1 className="timer-title">Pomowater 💧</h1>
        <button className="settings-button" onClick={handleSettings} title="Configurações">
          ⚙️
        </button>
      </div>

      <div className="timer-state">
        <span className="state-label">{getStateLabel()}</span>
      </div>

      <div className="timer-display">
        <svg className="progress-ring" width="240" height="240">
          <circle
            className="progress-ring-bg"
            cx="120"
            cy="120"
            r="100"
            strokeWidth="12"
            fill="none"
          />
          <circle
            className="progress-ring-fill"
            cx="120"
            cy="120"
            r="100"
            strokeWidth="12"
            fill="none"
            strokeDasharray={`${(getProgress() / 100) * 628.32} 628.32`}
            transform="rotate(-90 120 120)"
          />
        </svg>
        <div className="time-text">{formatTime(status.remainingSeconds)}</div>
      </div>

      <div className="cycles-display">
        <span className="cycles-text">
          Ciclos completados: {status.cyclesCompleted}
        </span>
        <div className="cycles-dots">
          {Array.from({ length: 4 }).map((_, i) => (
            <span
              key={i}
              className={`cycle-dot ${i < status.cyclesCompleted % 4 ? 'completed' : ''}`}
            />
          ))}
        </div>
      </div>

      <div className="timer-controls">
        {isIdle && (
          <button className="control-button start-button" onClick={handleStart}>
            Iniciar
          </button>
        )}

        {isRunning && (
          <>
            <button className="control-button pause-button" onClick={handlePause}>
              Pausar
            </button>
            <button className="control-button skip-button" onClick={handleSkip}>
              Pular
            </button>
          </>
        )}

        {isPaused && (
          <>
            <button className="control-button resume-button" onClick={handleResume}>
              Retomar
            </button>
            <button className="control-button reset-button" onClick={handleReset}>
              Resetar
            </button>
          </>
        )}

        {isTempPaused && (
          <div className="temp-pause-info">
            <p>Timer pausado temporariamente</p>
            <p className="temp-pause-hint">
              Será retomado automaticamente
            </p>
          </div>
        )}
      </div>

      <div className="stats-display">
        <div className="stat-item">
          <span className="stat-label">Hoje</span>
          <span className="stat-value">{stats.today}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Esta Semana</span>
          <span className="stat-value">{stats.thisWeek}</span>
        </div>
      </div>
    </div>
  )
}

export default Timer

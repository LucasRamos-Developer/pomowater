import { EventEmitter } from 'events'
import { TimerState, TimerStatus, AppConfig } from '../shared/types'
import { SECONDS_IN_MINUTE } from '../shared/constants'
import { getConfig, incrementCycleStats, saveTimerState, clearTimerState } from './store'
import { isWithinAllowedTime } from './scheduler'
import { Notification } from 'electron'

export class PomodoroTimer extends EventEmitter {
  private state: TimerState = TimerState.IDLE
  private remainingSeconds = 0
  private totalSeconds = 0
  private cyclesCompleted = 0
  private intervalId: NodeJS.Timeout | null = null
  private config: AppConfig
  private tempPauseTimeout: NodeJS.Timeout | null = null
  private tempPauseEndsAt: number | undefined
  private notificationShown = false
  private schedulerCheckInterval: NodeJS.Timeout | null = null

  constructor() {
    super()
    this.config = getConfig()
    this.startSchedulerCheck()
  }

  /**
   * Check every minute if we're still within allowed time ranges
   */
  private startSchedulerCheck(): void {
    this.schedulerCheckInterval = setInterval(() => {
      if (this.state !== TimerState.IDLE && this.state !== TimerState.TEMP_PAUSED) {
        if (!isWithinAllowedTime(this.config.allowedTimeRanges)) {
          console.log('Outside allowed time range, pausing timer')
          this.pause()
        }
      }
    }, 60000) // Check every minute
  }

  /**
   * Start the timer in WORK state
   */
  start(): void {
    if (!isWithinAllowedTime(this.config.allowedTimeRanges)) {
      this.emit('error', 'Cannot start timer outside allowed time ranges')
      return
    }

    this.state = TimerState.WORK
    this.totalSeconds = this.config.workDuration * SECONDS_IN_MINUTE
    this.remainingSeconds = this.totalSeconds
    this.cyclesCompleted = 0
    this.notificationShown = false
    this.startTicking()
    this.emitUpdate()
    clearTimerState()
  }

  /**
   * Pause the timer
   */
  pause(): void {
    if (this.state === TimerState.IDLE) return

    this.state = TimerState.PAUSED
    this.stopTicking()
    this.emitUpdate()
    this.saveState()
  }

  /**
   * Resume the timer
   */
  resume(): void {
    if (this.state !== TimerState.PAUSED) return

    if (!isWithinAllowedTime(this.config.allowedTimeRanges)) {
      this.emit('error', 'Cannot resume timer outside allowed time ranges')
      return
    }

    // Restore previous state
    if (this.remainingSeconds > 0) {
      if (this.totalSeconds === this.config.workDuration * SECONDS_IN_MINUTE) {
        this.state = TimerState.WORK
      } else if (this.totalSeconds === this.config.shortBreakDuration * SECONDS_IN_MINUTE) {
        this.state = TimerState.SHORT_BREAK
      } else {
        this.state = TimerState.LONG_BREAK
      }
      this.notificationShown = false
      this.startTicking()
      this.emitUpdate()
    }
  }

  /**
   * Skip current timer phase
   */
  skip(): void {
    if (this.state === TimerState.IDLE) return

    this.remainingSeconds = 0
    this.handleTimerComplete()
  }

  /**
   * Reset timer to IDLE
   */
  reset(): void {
    this.stopTicking()
    this.state = TimerState.IDLE
    this.remainingSeconds = 0
    this.totalSeconds = 0
    this.cyclesCompleted = 0
    this.notificationShown = false
    this.emitUpdate()
    clearTimerState()
  }

  /**
   * Temporarily pause the timer for a specified duration (in minutes)
   */
  tempPause(minutes: number): void {
    if (this.state === TimerState.IDLE) return

    this.state = TimerState.TEMP_PAUSED
    this.stopTicking()
    
    const milliseconds = minutes * 60 * 1000
    this.tempPauseEndsAt = Date.now() + milliseconds

    // Clear existing timeout if any
    if (this.tempPauseTimeout) {
      clearTimeout(this.tempPauseTimeout)
    }

    // Set timeout to resume
    this.tempPauseTimeout = setTimeout(() => {
      this.resumeFromTempPause()
    }, milliseconds)

    this.emitUpdate()
    this.saveState()
  }

  /**
   * Resume from temporary pause
   */
  private resumeFromTempPause(): void {
    if (this.state !== TimerState.TEMP_PAUSED) return

    this.tempPauseEndsAt = undefined
    
    if (!isWithinAllowedTime(this.config.allowedTimeRanges)) {
      // If outside allowed time, go to PAUSED instead
      this.state = TimerState.PAUSED
      this.emitUpdate()
      return
    }

    // Resume to previous state
    if (this.totalSeconds === this.config.workDuration * SECONDS_IN_MINUTE) {
      this.state = TimerState.WORK
    } else if (this.totalSeconds === this.config.shortBreakDuration * SECONDS_IN_MINUTE) {
      this.state = TimerState.SHORT_BREAK
    } else {
      this.state = TimerState.LONG_BREAK
    }

    this.notificationShown = false
    this.startTicking()
    this.emitUpdate()
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: AppConfig): void {
    this.config = newConfig
  }

  /**
   * Get current status
   */
  getStatus(): TimerStatus {
    return {
      state: this.state,
      remainingSeconds: this.remainingSeconds,
      totalSeconds: this.totalSeconds,
      cyclesCompleted: this.cyclesCompleted,
      isPaused: this.state === TimerState.PAUSED || this.state === TimerState.TEMP_PAUSED,
      tempPauseEndsAt: this.tempPauseEndsAt
    }
  }

  /**
   * Start the interval ticker
   */
  private startTicking(): void {
    if (this.intervalId) return

    this.intervalId = setInterval(() => {
      this.tick()
    }, 1000)
  }

  /**
   * Stop the interval ticker
   */
  private stopTicking(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  /**
   * Tick function called every second
   */
  private tick(): void {
    if (this.remainingSeconds <= 0) {
      this.handleTimerComplete()
      return
    }

    // Show notification before break starts
    if (
      (this.state === TimerState.WORK) &&
      this.remainingSeconds === this.config.notificationAdvance &&
      !this.notificationShown
    ) {
      this.showNotification()
      this.notificationShown = true
    }

    this.remainingSeconds--
    this.emitUpdate()
    this.saveState()
  }

  /**
   * Handle timer completion
   */
  private handleTimerComplete(): void {
    this.stopTicking()

    if (this.state === TimerState.WORK) {
      this.cyclesCompleted++
      incrementCycleStats()

      // Decide if it's time for long break
      if (this.cyclesCompleted % this.config.cyclesBeforeLongBreak === 0) {
        this.startLongBreak()
      } else {
        this.startShortBreak()
      }
    } else if (this.state === TimerState.SHORT_BREAK || this.state === TimerState.LONG_BREAK) {
      // Break ended, start work
      this.startWork()
    }
  }

  /**
   * Start work period
   */
  private startWork(): void {
    this.state = TimerState.WORK
    this.totalSeconds = this.config.workDuration * SECONDS_IN_MINUTE
    this.remainingSeconds = this.totalSeconds
    this.notificationShown = false
    this.startTicking()
    this.emitUpdate()
    this.emit('break-ended')
  }

  /**
   * Start short break
   */
  private startShortBreak(): void {
    this.state = TimerState.SHORT_BREAK
    this.totalSeconds = this.config.shortBreakDuration * SECONDS_IN_MINUTE
    this.remainingSeconds = this.totalSeconds
    this.notificationShown = false
    this.startTicking()
    this.emitUpdate()
    this.emit('break-started', 'short')
  }

  /**
   * Start long break
   */
  private startLongBreak(): void {
    this.state = TimerState.LONG_BREAK
    this.totalSeconds = this.config.longBreakDuration * SECONDS_IN_MINUTE
    this.remainingSeconds = this.totalSeconds
    this.notificationShown = false
    this.startTicking()
    this.emitUpdate()
    this.emit('break-started', 'long')
  }

  /**
   * Show notification before break
   */
  private showNotification(): void {
    const notification = new Notification({
      title: 'Pomowater',
      body: 'A pausa vai começar em 1 minuto. Prepare-se para se hidratar!',
      urgency: 'normal'
    })

    notification.show()
  }

  /**
   * Emit update event
   */
  private emitUpdate(): void {
    this.emit('update', this.getStatus())
  }

  /**
   * Save current state to store
   */
  private saveState(): void {
    saveTimerState(this.state, this.remainingSeconds, this.cyclesCompleted)
  }

  /**
   * Cleanup on destroy
   */
  destroy(): void {
    this.stopTicking()
    if (this.tempPauseTimeout) {
      clearTimeout(this.tempPauseTimeout)
    }
    if (this.schedulerCheckInterval) {
      clearInterval(this.schedulerCheckInterval)
    }
  }
}

let timerInstance: PomodoroTimer | null = null

export function getTimer(): PomodoroTimer {
  if (!timerInstance) {
    timerInstance = new PomodoroTimer()
  }
  return timerInstance
}

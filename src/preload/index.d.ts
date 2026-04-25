import { ElectronAPI } from '@electron-toolkit/preload'
import { TimerStatus, AppConfig, Stats } from '../shared/types'

interface PomowaterAPI {
  // Timer controls
  startTimer: () => void
  pauseTimer: () => void
  resumeTimer: () => void
  skipTimer: () => void
  resetTimer: () => void
  getStatus: () => Promise<TimerStatus>
  tempPause: (minutes: number) => void

  // Timer updates
  onTimerUpdate: (callback: (status: TimerStatus) => void) => () => void
  onTimerError: (callback: (message: string) => void) => () => void

  // Configuration
  getConfig: () => Promise<AppConfig>
  updateConfig: (config: Partial<AppConfig>) => void

  // Window controls
  showSettings: () => void
  showMain: () => void

  // Stats
  getStats: () => Promise<Stats>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: PomowaterAPI
  }
}


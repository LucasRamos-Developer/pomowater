// Timer States
export enum TimerState {
  IDLE = 'IDLE',
  WORK = 'WORK',
  SHORT_BREAK = 'SHORT_BREAK',
  LONG_BREAK = 'LONG_BREAK',
  PAUSED = 'PAUSED',
  TEMP_PAUSED = 'TEMP_PAUSED' // Temporarily paused by user
}

// Timer Status
export interface TimerStatus {
  state: TimerState
  remainingSeconds: number
  totalSeconds: number
  cyclesCompleted: number
  isPaused: boolean
  tempPauseEndsAt?: number // timestamp when temp pause ends
}

// Time Range for allowed hours
export interface TimeRange {
  id: string
  start: string // HH:MM format
  end: string // HH:MM format
}

// App Configuration
export interface AppConfig {
  workDuration: number // minutes
  shortBreakDuration: number // minutes
  longBreakDuration: number // minutes
  cyclesBeforeLongBreak: number
  notificationAdvance: number // seconds before break (default 60)
  allowedTimeRanges: TimeRange[]
  startOnBoot: boolean
  soundEnabled: boolean
  waterGoal: number // daily water goal in ml (0 = unlimited)
}

// Default Configuration
export const DEFAULT_CONFIG: AppConfig = {
  workDuration: 50,
  shortBreakDuration: 10,
  longBreakDuration: 30,
  cyclesBeforeLongBreak: 4,
  notificationAdvance: 60,
  allowedTimeRanges: [],
  startOnBoot: false,
  soundEnabled: true,
  waterGoal: 2000 // 2L por dia
}

// IPC Channels
export enum IpcChannels {
  // Timer controls
  START_TIMER = 'timer:start',
  PAUSE_TIMER = 'timer:pause',
  RESUME_TIMER = 'timer:resume',
  SKIP_TIMER = 'timer:skip',
  RESET_TIMER = 'timer:reset',
  
  // Timer status
  TIMER_UPDATE = 'timer:update',
  GET_STATUS = 'timer:get-status',
  
  // Configuration
  GET_CONFIG = 'config:get',
  UPDATE_CONFIG = 'config:update',
  
  // Temporary pause
  TEMP_PAUSE = 'timer:temp-pause',
  
  // Window controls
  SHOW_SETTINGS = 'window:show-settings',
  SHOW_MAIN = 'window:show-main',
  CLOSE_OVERLAY = 'window:close-overlay',
  
  // Stats
  GET_STATS = 'stats:get'
}

// Statistics
export interface Stats {
  today: number
  thisWeek: number
  lastReset: number // timestamp
}

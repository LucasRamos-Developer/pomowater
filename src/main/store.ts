import { app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'
import { AppConfig, DEFAULT_CONFIG, Stats, TimerState } from '../shared/types'

interface StoreSchema {
  config: AppConfig
  stats: Stats
  timerState?: {
    state: TimerState
    remainingSeconds: number
    cyclesCompleted: number
    lastUpdate: number
  }
}

class SimpleStore {
  private filePath: string
  private data: StoreSchema

  constructor() {
    const userDataPath = app.getPath('userData')
    this.filePath = path.join(userDataPath, 'pomowater-config.json')
    this.data = this.load()
  }

  private load(): StoreSchema {
    try {
      if (fs.existsSync(this.filePath)) {
        const fileContent = fs.readFileSync(this.filePath, 'utf-8')
        return JSON.parse(fileContent)
      }
    } catch (error) {
      console.error('Error loading store:', error)
    }

    // Return defaults if file doesn't exist or error occurred
    return {
      config: DEFAULT_CONFIG,
      stats: {
        today: 0,
        thisWeek: 0,
        lastReset: Date.now()
      }
    }
  }

  private save(): void {
    try {
      const dir = path.dirname(this.filePath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8')
    } catch (error) {
      console.error('Error saving store:', error)
    }
  }

  get<K extends keyof StoreSchema>(key: K): StoreSchema[K] {
    return this.data[key] as StoreSchema[K]
  }

  set<K extends keyof StoreSchema>(key: K, value: StoreSchema[K]): void {
    this.data[key] = value
    this.save()
  }

  delete<K extends keyof StoreSchema>(key: K): void {
    delete this.data[key]
    this.save()
  }
}

const store = new SimpleStore()

export function getConfig(): AppConfig {
  return store.get('config')
}

export function updateConfig(config: Partial<AppConfig>): void {
  const current = store.get('config')
  store.set('config', { ...current, ...config })
}

export function getStats(): Stats {
  const stats = store.get('stats')
  const now = Date.now()
  const lastReset = stats.lastReset
  
  // Reset daily stats if it's a new day
  const lastResetDate = new Date(lastReset).setHours(0, 0, 0, 0)
  const todayDate = new Date(now).setHours(0, 0, 0, 0)
  
  if (todayDate > lastResetDate) {
    stats.today = 0
    stats.lastReset = now
    store.set('stats', stats)
  }
  
  // Reset weekly stats if it's a new week (Monday)
  const daysSinceReset = Math.floor((now - lastReset) / (1000 * 60 * 60 * 24))
  const lastResetDay = new Date(lastReset).getDay()
  const shouldResetWeek = daysSinceReset >= 7 || (lastResetDay !== 1 && new Date(now).getDay() === 1)
  
  if (shouldResetWeek) {
    stats.thisWeek = 0
    stats.lastReset = now
    store.set('stats', stats)
  }
  
  return stats
}

export function incrementCycleStats(): void {
  const stats = getStats() // This already handles resets
  stats.today++
  stats.thisWeek++
  store.set('stats', stats)
}

export function saveTimerState(
  state: TimerState,
  remainingSeconds: number,
  cyclesCompleted: number
): void {
  store.set('timerState', {
    state,
    remainingSeconds,
    cyclesCompleted,
    lastUpdate: Date.now()
  })
}

export function getTimerState(): StoreSchema['timerState'] | undefined {
  return store.get('timerState')
}

export function clearTimerState(): void {
  store.delete('timerState')
}

export default store

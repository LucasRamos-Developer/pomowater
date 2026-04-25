import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { IpcChannels, TimerStatus, AppConfig, Stats } from '../shared/types'

// Custom APIs for renderer
const api = {
  // Timer controls
  startTimer: () => ipcRenderer.send(IpcChannels.START_TIMER),
  pauseTimer: () => ipcRenderer.send(IpcChannels.PAUSE_TIMER),
  resumeTimer: () => ipcRenderer.send(IpcChannels.RESUME_TIMER),
  skipTimer: () => ipcRenderer.send(IpcChannels.SKIP_TIMER),
  resetTimer: () => ipcRenderer.send(IpcChannels.RESET_TIMER),
  getStatus: (): Promise<TimerStatus> => ipcRenderer.invoke(IpcChannels.GET_STATUS),
  tempPause: (minutes: number) => ipcRenderer.send(IpcChannels.TEMP_PAUSE, minutes),

  // Timer updates
  onTimerUpdate: (callback: (status: TimerStatus) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, status: TimerStatus) => callback(status)
    ipcRenderer.on(IpcChannels.TIMER_UPDATE, subscription)
    return () => ipcRenderer.removeListener(IpcChannels.TIMER_UPDATE, subscription)
  },

  onTimerError: (callback: (message: string) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, message: string) => callback(message)
    ipcRenderer.on('timer:error', subscription)
    return () => ipcRenderer.removeListener('timer:error', subscription)
  },

  // Configuration
  getConfig: (): Promise<AppConfig> => ipcRenderer.invoke(IpcChannels.GET_CONFIG),
  updateConfig: (config: Partial<AppConfig>) => ipcRenderer.send(IpcChannels.UPDATE_CONFIG, config),

  // Window controls
  showSettings: () => ipcRenderer.send(IpcChannels.SHOW_SETTINGS),
  showMain: () => ipcRenderer.send(IpcChannels.SHOW_MAIN),

  // Stats
  getStats: (): Promise<Stats> => ipcRenderer.invoke(IpcChannels.GET_STATS)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}

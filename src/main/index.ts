import { app, ipcMain } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { IpcChannels, TimerState } from '../shared/types'
import { getTimer } from './pomodoro'
import { createMainWindow, showOverlayWindow, hideOverlayWindow, showSettingsWindow, showMainWindow, getMainWindow, destroyAllWindows } from './windows'
import { createTray, updateTrayMenu, destroyTray } from './tray'
import { getConfig, updateConfig as updateStoreConfig, getStats } from './store'

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    // Someone tried to run a second instance, focus our window
    const mainWindow = getMainWindow()
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    } else {
      showMainWindow()
    }
  })

  // This method will be called when Electron has finished
  // initialization and is ready to create browser windows.
  app.whenReady().then(() => {
    // Set app user model id for windows
    electronApp.setAppUserModelId('com.pomowater')

    // Default open or close DevTools by F12 in development
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    // Setup IPC handlers
    setupIpcHandlers()

    // Create main window and tray
    createMainWindow()
    createTray()

    // Setup timer event listeners
    setupTimerListeners()

    app.on('activate', function () {
      showMainWindow()
    })
  })

  // Don't quit when all windows are closed
  app.on('window-all-closed', () => {
    // Keep app running in tray
  })

  // Cleanup before quit
  app.on('before-quit', () => {
    const timer = getTimer()
    timer.destroy()
    destroyTray()
    destroyAllWindows()
  })
}

function setupIpcHandlers(): void {
  const timer = getTimer()

  // Timer controls
  ipcMain.on(IpcChannels.START_TIMER, () => {
    timer.start()
  })

  ipcMain.on(IpcChannels.PAUSE_TIMER, () => {
    timer.pause()
  })

  ipcMain.on(IpcChannels.RESUME_TIMER, () => {
    timer.resume()
  })

  ipcMain.on(IpcChannels.SKIP_TIMER, () => {
    timer.skip()
  })

  ipcMain.on(IpcChannels.RESET_TIMER, () => {
    timer.reset()
  })

  ipcMain.handle(IpcChannels.GET_STATUS, () => {
    return timer.getStatus()
  })

  ipcMain.on(IpcChannels.TEMP_PAUSE, (_event, minutes: number) => {
    timer.tempPause(minutes)
  })

  // Configuration
  ipcMain.handle(IpcChannels.GET_CONFIG, () => {
    return getConfig()
  })

  ipcMain.on(IpcChannels.UPDATE_CONFIG, (_event, config) => {
    updateStoreConfig(config)
    timer.updateConfig({ ...getConfig(), ...config })
  })

  // Window controls
  ipcMain.on(IpcChannels.SHOW_SETTINGS, () => {
    showSettingsWindow()
  })

  ipcMain.on(IpcChannels.SHOW_MAIN, () => {
    showMainWindow()
  })

  // Stats
  ipcMain.handle(IpcChannels.GET_STATS, () => {
    return getStats()
  })
}

function setupTimerListeners(): void {
  const timer = getTimer()

  // Update tray on timer updates
  timer.on('update', (status) => {
    updateTrayMenu(status.state, status.tempPauseEndsAt)
    
    // Send update to all windows
    const mainWindow = getMainWindow()
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IpcChannels.TIMER_UPDATE, status)
    }
  })

  // Show overlay when break starts
  timer.on('break-started', (breakType: 'short' | 'long') => {
    console.log(`Break started: ${breakType}`)
    showOverlayWindow()
  })

  // Hide overlay when break ends
  timer.on('break-ended', () => {
    console.log('Break ended')
    hideOverlayWindow()
  })

  // Handle errors
  timer.on('error', (message: string) => {
    console.error('Timer error:', message)
    const mainWindow = getMainWindow()
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('timer:error', message)
    }
  })
}

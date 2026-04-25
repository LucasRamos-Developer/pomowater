import { Tray, Menu, nativeImage, app } from 'electron'
import { join } from 'path'
import { TimerState } from '../shared/types'
import { TEMP_PAUSE_OPTIONS } from '../shared/constants'
import { showMainWindow, showSettingsWindow } from './windows'
import { getTimer } from './pomodoro'

let tray: Tray | null = null

export function createTray(): Tray {
  // Use the icon-water.png icon from resources
  const iconPath = join(__dirname, '../../resources/icon-water.png')
  const image = nativeImage.createFromPath(iconPath)
  const resizedImage = image.resize({ width: 16, height: 16 })

  tray = new Tray(resizedImage)
  tray.setToolTip('Pomowater')

  updateTrayMenu(TimerState.IDLE)

  tray.on('click', () => {
    showMainWindow()
  })

  return tray
}

export function updateTrayMenu(state: TimerState, tempPauseEndsAt?: number): void {
  if (!tray) return

  let statusText = 'Inativo'
  switch (state) {
    case TimerState.WORK:
      statusText = '🍅 Trabalhando'
      break
    case TimerState.SHORT_BREAK:
      statusText = '💧 Pausa curta'
      break
    case TimerState.LONG_BREAK:
      statusText = '💧 Pausa longa'
      break
    case TimerState.PAUSED:
      statusText = '⏸️ Pausado'
      break
    case TimerState.TEMP_PAUSED:
      if (tempPauseEndsAt) {
        const remaining = Math.ceil((tempPauseEndsAt - Date.now()) / 1000 / 60)
        statusText = `⏸️ Pausado (${remaining}min restantes)`
      } else {
        statusText = '⏸️ Pausado temporariamente'
      }
      break
  }

  const timer = getTimer()
  const isPaused = state === TimerState.PAUSED || state === TimerState.TEMP_PAUSED
  const canPause = state !== TimerState.IDLE && !isPaused

  const contextMenu = Menu.buildFromTemplate([
    {
      label: statusText,
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Mostrar',
      click: () => {
        showMainWindow()
      }
    },
    {
      label: 'Configurações',
      click: () => {
        showSettingsWindow()
      }
    },
    { type: 'separator' },
    {
      label: 'Pausar por...',
      enabled: canPause,
      submenu: TEMP_PAUSE_OPTIONS.map((option) => ({
        label: option.label,
        click: () => {
          timer.tempPause(option.minutes)
        }
      }))
    },
    { type: 'separator' },
    {
      label: 'Sair',
      click: () => {
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)
  tray.setToolTip(`Pomowater - ${statusText}`)
}

export function getTray(): Tray | null {
  return tray
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}

import React, { useEffect, useState } from 'react'
import { AppConfig, TimeRange } from '../../../shared/types'
import { validateTimeFormat, hasOverlap } from '../utils/timeUtils'
import './Settings.css'

const Settings: React.FC = () => {
  const [config, setConfig] = useState<AppConfig>({
    workDuration: 50,
    shortBreakDuration: 10,
    longBreakDuration: 30,
    cyclesBeforeLongBreak: 4,
    notificationAdvance: 60,
    allowedTimeRanges: [],
    startOnBoot: false,
    soundEnabled: true,
    waterGoal: 2000
  })

  const [newRangeStart, setNewRangeStart] = useState('')
  const [newRangeEnd, setNewRangeEnd] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    window.api.getConfig().then(setConfig)
  }, [])

  const handleSave = () => {
    setError('')
    setSuccess('')

    // Validate
    if (config.workDuration < 1 || config.workDuration > 120) {
      setError('Duração do trabalho deve estar entre 1 e 120 minutos')
      return
    }
    if (config.shortBreakDuration < 1 || config.shortBreakDuration > 60) {
      setError('Duração da pausa curta deve estar entre 1 e 60 minutos')
      return
    }
    if (config.longBreakDuration < 1 || config.longBreakDuration > 120) {
      setError('Duração da pausa longa deve estar entre 1 e 120 minutos')
      return
    }
    if (config.cyclesBeforeLongBreak < 2 || config.cyclesBeforeLongBreak > 10) {
      setError('Ciclos antes da pausa longa deve estar entre 2 e 10')
      return
    }
    if (config.notificationAdvance < 0 || config.notificationAdvance > 300) {
      setError('Antecedência da notificação deve estar entre 0 e 300 segundos')
      return
    }
    if (config.waterGoal < 0 || config.waterGoal > 10000) {
      setError('Meta de água deve estar entre 0 e 10000 ml (0 = ilimitado)')
      return
    }

    window.api.updateConfig(config)
    setSuccess('Configurações salvas com sucesso!')
    setTimeout(() => setSuccess(''), 3000)
  }

  const handleAddTimeRange = () => {
    setError('')

    if (!newRangeStart || !newRangeEnd) {
      setError('Preencha ambos os horários')
      return
    }

    if (!validateTimeFormat(newRangeStart) || !validateTimeFormat(newRangeEnd)) {
      setError('Formato de horário inválido. Use HH:MM')
      return
    }

    const newRange: TimeRange = {
      id: Date.now().toString(),
      start: newRangeStart,
      end: newRangeEnd
    }

    const testRanges = [...config.allowedTimeRanges, newRange]
    if (hasOverlap(testRanges)) {
      setError('Este horário sobrepõe outro horário existente')
      return
    }

    setConfig({
      ...config,
      allowedTimeRanges: testRanges
    })

    setNewRangeStart('')
    setNewRangeEnd('')
  }

  const handleRemoveTimeRange = (id: string) => {
    setConfig({
      ...config,
      allowedTimeRanges: config.allowedTimeRanges.filter((r) => r.id !== id)
    })
  }

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h1>Configurações</h1>
      </div>

      <div className="settings-content">
        {error && <div className="message error">{error}</div>}
        {success && <div className="message success">{success}</div>}

        <section className="settings-section">
          <h2>Durações</h2>
          
          <div className="setting-item">
            <label>Trabalho (minutos)</label>
            <input
              type="number"
              min="1"
              max="120"
              value={config.workDuration}
              onChange={(e) => setConfig({ ...config, workDuration: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="setting-item">
            <label>Pausa Curta (minutos)</label>
            <input
              type="number"
              min="1"
              max="60"
              value={config.shortBreakDuration}
              onChange={(e) => setConfig({ ...config, shortBreakDuration: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="setting-item">
            <label>Pausa Longa (minutos)</label>
            <input
              type="number"
              min="1"
              max="120"
              value={config.longBreakDuration}
              onChange={(e) => setConfig({ ...config, longBreakDuration: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="setting-item">
            <label>Ciclos antes da pausa longa</label>
            <input
              type="number"
              min="2"
              max="10"
              value={config.cyclesBeforeLongBreak}
              onChange={(e) => setConfig({ ...config, cyclesBeforeLongBreak: parseInt(e.target.value) || 0 })}
            />
          </div>

          <div className="setting-item">
            <label>Notificação (segundos antes)</label>
            <input
              type="number"
              min="0"
              max="300"
              value={config.notificationAdvance}
              onChange={(e) => setConfig({ ...config, notificationAdvance: parseInt(e.target.value) || 0 })}
            />
          </div>
        </section>

        <section className="settings-section">
          <h2>Horários Permitidos</h2>
          <p className="section-description">
            Configure os horários em que o timer PODE funcionar. Fora desses horários, o timer será pausado automaticamente. 
            Deixe vazio para permitir todos os horários.
          </p>

          <div className="time-range-input">
            <input
              type="time"
              value={newRangeStart}
              onChange={(e) => setNewRangeStart(e.target.value)}
              placeholder="HH:MM"
            />
            <span>até</span>
            <input
              type="time"
              value={newRangeEnd}
              onChange={(e) => setNewRangeEnd(e.target.value)}
              placeholder="HH:MM"
            />
            <button onClick={handleAddTimeRange} className="add-button">
              Adicionar
            </button>
          </div>

          <div className="time-ranges-list">
            {config.allowedTimeRanges.length === 0 ? (
              <p className="empty-message">Nenhum horário configurado (todos permitidos)</p>
            ) : (
              config.allowedTimeRanges.map((range) => (
                <div key={range.id} className="time-range-item">
                  <span>
                    {range.start} - {range.end}
                  </span>
                  <button onClick={() => handleRemoveTimeRange(range.id)} className="remove-button">
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="settings-section">
          <h2>💧 Meta de Hidratação</h2>
          <p className="section-description">
            Configure sua meta diária de água. Esta meta será exibida nas estatísticas e ajuda a acompanhar sua hidratação.
          </p>
          
          <div className="setting-item">
            <label>Meta Diária (ml) - Use 0 para ilimitado</label>
            <input
              type="number"
              min="0"
              max="10000"
              step="100"
              value={config.waterGoal}
              onChange={(e) => setConfig({ ...config, waterGoal: parseInt(e.target.value) || 0 })}
            />
            <p style={{ fontSize: '13px', color: '#64748b', marginTop: '8px' }}>
              {config.waterGoal === 0 ? '∞ Ilimitado' : `${(config.waterGoal / 1000).toFixed(1)}L por dia (≈ ${Math.ceil(config.waterGoal / 250)} copos de 250ml)`}
            </p>
          </div>
        </section>

        <section className="settings-section">
          <h2>Preferências</h2>

          <div className="setting-item checkbox">
            <label>
              <input
                type="checkbox"
                checked={config.soundEnabled}
                onChange={(e) => setConfig({ ...config, soundEnabled: e.target.checked })}
              />
              <span>Ativar som de notificação</span>
            </label>
          </div>

          <div className="setting-item checkbox">
            <label>
              <input
                type="checkbox"
                checked={config.startOnBoot}
                onChange={(e) => setConfig({ ...config, startOnBoot: e.target.checked })}
              />
              <span>Iniciar com o sistema</span>
            </label>
          </div>
        </section>

        <div className="settings-actions">
          <button onClick={handleSave} className="save-button">
            Salvar Configurações
          </button>
        </div>
      </div>
    </div>
  )
}

export default Settings

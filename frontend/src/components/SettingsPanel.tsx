import { useState } from 'react'
import { FaTimes } from 'react-icons/fa'
import './SettingsPanel.css'

import { Settings } from '../contexts/SettingsContext'

interface SettingsPanelProps {
  isOpen: boolean
  onClose: () => void
  settings: Settings
  onSettingsChange: (settings: Partial<Settings>) => void
}

export default function SettingsPanel({ isOpen, onClose, settings, onSettingsChange }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'project' | 'dimensions' | 'thumbnail'>('project')

  if (!isOpen) return null

  const handleToggle = (key: keyof SettingsPanelProps['settings'], value: boolean) => {
    onSettingsChange({ [key]: value })
  }

  const handleInputChange = (key: keyof SettingsPanelProps['settings'], value: string) => {
    onSettingsChange({ [key]: value })
  }

  const handleSelectChange = (key: keyof SettingsPanelProps['settings'], value: string) => {
    onSettingsChange({ [key]: value })
  }

  return (
    <>
      <div className="settings-overlay" onClick={onClose} />
      <div className="settings-panel">
        <div className="settings-header">
          <h2>Настройки</h2>
          <button className="settings-close" onClick={onClose}>
            <FaTimes size={20} />
          </button>
        </div>
        
        <div className="settings-tabs">
          <button 
            className={`settings-tab ${activeTab === 'project' ? 'active' : ''}`}
            onClick={() => setActiveTab('project')}
          >
            Проект
          </button>
          <button 
            className={`settings-tab ${activeTab === 'dimensions' ? 'active' : ''}`}
            onClick={() => setActiveTab('dimensions')}
          >
            Размеры
          </button>
          <button 
            className={`settings-tab ${activeTab === 'thumbnail' ? 'active' : ''}`}
            onClick={() => setActiveTab('thumbnail')}
          >
            Миниатюра
          </button>
        </div>

        <div className="settings-content">
          {activeTab === 'project' && (
            <div className="settings-tab-content">
              <div className="settings-item">
                <label className="settings-label">Название проекта</label>
                <input
                  type="text"
                  className="settings-input"
                  value={settings.projectName}
                  onChange={(e) => handleInputChange('projectName', e.target.value)}
                  placeholder="Новый проект"
                />
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Показывать объекты</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.showObjects}
                      onChange={(e) => handleToggle('showObjects', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
                <p className="settings-description">
                  Если вы отключите эту опцию, вы не сможете видеть окна, двери и т.д. на вашем плане
                </p>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Заблокировать стены</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.lockWalls}
                      onChange={(e) => handleToggle('lockWalls', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">
                    Скрытая крыша
                    <span className="settings-badge settings-badge-pro">PRO</span>
                  </label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.hideRoof}
                      onChange={(e) => handleToggle('hideRoof', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
                <p className="settings-description">
                  Если вы включите эту опцию, то не сможете увидеть все типы крыш в категории «Крыши»
                </p>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Привязка к сетке</label>
                  <select
                    className="settings-select"
                    value={settings.snapToGrid}
                    onChange={(e) => handleSelectChange('snapToGrid', e.target.value)}
                  >
                    <option value="none">Выключено</option>
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="20">20</option>
                  </select>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Привязка объекта</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.objectSnapping}
                      onChange={(e) => handleToggle('objectSnapping', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">
                    Спрячьте стены в 3D
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="settings-help-icon">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M12 16V12M12 8H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.hideWallsIn3D}
                      onChange={(e) => handleToggle('hideWallsIn3D', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
                <p className="settings-description">
                  Стены будут отображаться ниже вместо полного скрытия
                </p>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">
                    Показать крышу в 3D
                  </label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.showRoof}
                      onChange={(e) => handleToggle('showRoof', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
                <p className="settings-description">
                  Отображать крышу над стенами в 3D виде
                </p>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">
                    Вращение объекта по 3 осям
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="settings-help-icon">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M12 16V12M12 8H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    <span className="settings-badge settings-badge-new">NEW</span>
                  </label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.threeAxisRotation}
                      onChange={(e) => handleToggle('threeAxisRotation', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">
                    Отключить копирование
                    <span className="settings-badge settings-badge-pro">PRO</span>
                  </label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.disableCopying}
                      onChange={(e) => handleToggle('disableCopying', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
                <p className="settings-description">
                  Если вы активируете эту функцию, другие пользователи не смогут копировать ваши проекты
                </p>
              </div>

              <div className="settings-item">
                <label className="settings-label">Покрытие</label>
                <div className="settings-background-grid">
                  {[
                    { id: 'white', name: 'Белый', color: '#ffffff', border: '#e0e0e0' },
                    { id: 'blue', name: 'Голубой', color: '#e3f2fd' },
                    { id: 'beige', name: 'Бежевый', color: '#f5f5dc' },
                    { id: 'grid', name: 'Сетка', color: '#ffffff', border: '#10b981', pattern: 'grid' },
                    { id: 'grass', name: 'Трава', color: '#2e7d32', pattern: 'grass' },
                    { id: 'gray', name: 'Серый', color: '#616161', pattern: 'texture' },
                    { id: 'concrete', name: 'Бетон', color: '#9e9e9e', pattern: 'concrete' },
                    { id: 'stone', name: 'Камень', color: '#757575', pattern: 'stone' },
                  ].map((bg) => (
                    <button
                      key={bg.id}
                      className={`settings-background-item ${settings.background === bg.id ? 'active' : ''}`}
                      onClick={() => handleSelectChange('background', bg.id)}
                      title={bg.name}
                      style={{
                        backgroundColor: bg.color,
                        borderColor: bg.border || bg.color,
                        backgroundImage: bg.pattern === 'grid' 
                          ? 'repeating-linear-gradient(0deg, transparent, transparent 9px, #10b981 9px, #10b981 10px), repeating-linear-gradient(90deg, transparent, transparent 9px, #10b981 9px, #10b981 10px)'
                          : bg.pattern === 'grass'
                          ? 'radial-gradient(circle, #1b5e20 1px, transparent 1px)'
                          : bg.pattern === 'texture'
                          ? 'repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(0,0,0,0.1) 2px, rgba(0,0,0,0.1) 4px)'
                          : bg.pattern === 'concrete'
                          ? 'radial-gradient(circle, rgba(0,0,0,0.1) 1px, transparent 1px)'
                          : bg.pattern === 'stone'
                          ? 'radial-gradient(circle, #424242 1px, transparent 1px), radial-gradient(circle, #616161 2px, transparent 2px)'
                          : 'none',
                        backgroundSize: bg.pattern === 'grid' ? '10px 10px' 
                          : bg.pattern === 'grass' ? '8px 8px'
                          : bg.pattern === 'texture' ? '4px 4px'
                          : bg.pattern === 'concrete' ? '6px 6px'
                          : bg.pattern === 'stone' ? '8px 8px, 12px 12px'
                          : 'auto',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dimensions' && (
            <div className="settings-tab-content">
              <div className="settings-item">
                <label className="settings-label">Единица измерения показателей</label>
                <div className="settings-segmented-control">
                  <button
                    className={`settings-segment ${settings.measurementUnit === 'metric' ? 'active' : ''}`}
                    onClick={() => handleSelectChange('measurementUnit', 'metric')}
                  >
                    м, см
                  </button>
                  <button
                    className={`settings-segment ${settings.measurementUnit === 'imperial' ? 'active' : ''}`}
                    onClick={() => handleSelectChange('measurementUnit', 'imperial')}
                  >
                    фут, дюйм
                  </button>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Размеры</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.showDimensions}
                      onChange={(e) => handleToggle('showDimensions', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Внешние Размеры</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.showExternalDimensions}
                      onChange={(e) => handleToggle('showExternalDimensions', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Внутренние Размеры</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.showInternalDimensions}
                      onChange={(e) => handleToggle('showInternalDimensions', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Удлинительные линии</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.showExtensionLines}
                      onChange={(e) => handleToggle('showExtensionLines', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-item-header">
                  <label className="settings-label">Расстояние до объекта</label>
                  <label className="settings-toggle">
                    <input
                      type="checkbox"
                      checked={settings.showDistanceToObject}
                      onChange={(e) => handleToggle('showDistanceToObject', e.target.checked)}
                    />
                    <span className="settings-toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="settings-item">
                <label className="settings-label">Цвет линии</label>
                <div className="settings-color-picker">
                  {['#ffffff', '#27ae60'].map((color) => (
                    <button
                      key={color}
                      className={`settings-color-swatch ${settings.dimensionLineColor === color ? 'active' : ''}`}
                      onClick={() => handleSelectChange('dimensionLineColor', color)}
                      style={{
                        backgroundColor: color,
                        borderColor: color === '#ffffff' ? '#d1d5db' : color,
                      }}
                      title={color === '#ffffff' ? 'Белый' : 'Зеленый'}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'thumbnail' && (
            <div className="settings-tab-content">
              <p className="settings-placeholder">Настройки миниатюры будут добавлены позже</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

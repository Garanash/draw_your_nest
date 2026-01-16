import { useState } from 'react'
import './WindowDesigner.css'

interface WindowDesignerProps {
  onAdd: (config: {
    x: number
    y: number
    width: number
    height: number
    frameType: string
    glassType: string
    openingType: string
  }) => void
  onClose: () => void
}

// Стандартные размеры окон (ширина x высота в мм)
const STANDARD_WINDOW_SIZES = [
  { label: '600x1200', width: 600, height: 1200 },
  { label: '800x1200', width: 800, height: 1200 },
  { label: '1000x1200', width: 1000, height: 1200 },
  { label: '1200x1200', width: 1200, height: 1200 },
  { label: '1500x1200', width: 1500, height: 1200 },
  { label: '1200x1500', width: 1200, height: 1500 },
  { label: '1500x1500', width: 1500, height: 1500 },
  { label: '1800x1500', width: 1800, height: 1500 },
  { label: '2000x1500', width: 2000, height: 1500 },
  { label: '2400x1500', width: 2400, height: 1500 },
]

const FRAME_TYPES = [
  { value: 'plastic', label: 'Пластик (ПВХ)' },
  { value: 'aluminum', label: 'Алюминий' },
  { value: 'wood', label: 'Дерево' },
  { value: 'composite', label: 'Композит' },
]

const GLASS_TYPES = [
  { value: 'single', label: 'Однокамерный стеклопакет' },
  { value: 'double', label: 'Двухкамерный стеклопакет' },
  { value: 'triple', label: 'Трехкамерный стеклопакет' },
  { value: 'energy', label: 'Энергосберегающий' },
]

const OPENING_TYPES = [
  { value: 'fixed', label: 'Глухое (не открывается)' },
  { value: 'tilt', label: 'Откидное' },
  { value: 'turn', label: 'Поворотное' },
  { value: 'tilt-turn', label: 'Поворотно-откидное' },
]

// Функция для получения изображения окна в зависимости от параметров
const getWindowImage = (frameType: string, openingType: string, width: number, height: number): string => {
  // Генерируем SVG изображение окна
  const aspectRatio = width / height
  const svgWidth = 200
  const svgHeight = 200 / aspectRatio
  
  // Цвет рамы в зависимости от типа
  const frameColor = frameType === 'plastic' ? '#ffffff' : 
                     frameType === 'aluminum' ? '#c0c0c0' : 
                     frameType === 'wood' ? '#8b4513' : '#4a4a4a'
  
  // Стиль открывания
  const isOpen = openingType !== 'fixed'
  const openAngle = openingType === 'tilt' ? 15 : openingType === 'turn' ? 45 : openingType === 'tilt-turn' ? 30 : 0
  
  return `data:image/svg+xml;base64,${btoa(`
    <svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${svgWidth}" height="${svgHeight}" fill="#87CEEB" stroke="${frameColor}" stroke-width="4"/>
      ${openingType === 'fixed' ? `
        <rect x="10" y="10" width="${svgWidth - 20}" height="${svgHeight - 20}" fill="rgba(255,255,255,0.3)" stroke="${frameColor}" stroke-width="2"/>
      ` : `
        <rect x="10" y="10" width="${svgWidth - 20}" height="${svgHeight - 20}" fill="rgba(255,255,255,0.3)" stroke="${frameColor}" stroke-width="2"/>
        <line x1="${svgWidth / 2}" y1="10" x2="${svgWidth / 2}" y2="${svgHeight - 10}" stroke="${frameColor}" stroke-width="2"/>
        <line x1="10" y1="${svgHeight / 2}" x2="${svgWidth - 10}" y2="${svgHeight / 2}" stroke="${frameColor}" stroke-width="2"/>
      `}
    </svg>
  `)}`
}

export default function WindowDesigner({ onAdd, onClose }: WindowDesignerProps) {
  const [selectedSize, setSelectedSize] = useState(STANDARD_WINDOW_SIZES[2]) // По умолчанию 1200x1200
  const [customWidth, setCustomWidth] = useState(1200)
  const [customHeight, setCustomHeight] = useState(1200)
  const [useCustomSize, setUseCustomSize] = useState(false)
  const [frameType, setFrameType] = useState('plastic')
  const [glassType, setGlassType] = useState('double')
  const [openingType, setOpeningType] = useState('tilt-turn')
  const [x, setX] = useState(0)
  const [y, setY] = useState(0)
  
  const windowImage = getWindowImage(frameType, openingType, useCustomSize ? customWidth : selectedSize.width, useCustomSize ? customHeight : selectedSize.height)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const width = useCustomSize ? customWidth : selectedSize.width
    const height = useCustomSize ? customHeight : selectedSize.height
    onAdd({ x, y, width, height, frameType, glassType, openingType })
  }

  return (
    <div className="window-designer-overlay" onClick={onClose}>
      <div className="window-designer-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Проектирование окна</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-section">
            <h4>Размеры</h4>
            <div className="form-group">
              <label>
                <input
                  type="radio"
                  checked={!useCustomSize}
                  onChange={() => setUseCustomSize(false)}
                />
                Стандартный размер
              </label>
              {!useCustomSize && (
                <select
                  value={STANDARD_WINDOW_SIZES.findIndex(s => s.width === selectedSize.width && s.height === selectedSize.height)}
                  onChange={(e) => setSelectedSize(STANDARD_WINDOW_SIZES[parseInt(e.target.value)])}
                  className="size-select"
                >
                  {STANDARD_WINDOW_SIZES.map((size, idx) => (
                    <option key={idx} value={idx}>
                      {size.label} мм
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="form-group">
              <label>
                <input
                  type="radio"
                  checked={useCustomSize}
                  onChange={() => setUseCustomSize(true)}
                />
                Произвольный размер
              </label>
              {useCustomSize && (
                <div className="custom-size-inputs">
                  <input
                    type="number"
                    min="300"
                    max="3000"
                    step="50"
                    value={customWidth}
                    onChange={(e) => setCustomWidth(parseInt(e.target.value) || 1200)}
                    placeholder="Ширина (мм)"
                  />
                  <span>×</span>
                  <input
                    type="number"
                    min="300"
                    max="3000"
                    step="50"
                    value={customHeight}
                    onChange={(e) => setCustomHeight(parseInt(e.target.value) || 1200)}
                    placeholder="Высота (мм)"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="form-section">
            <h4>Тип рамы</h4>
            <select value={frameType} onChange={(e) => setFrameType(e.target.value)}>
              {FRAME_TYPES.map((frame) => (
                <option key={frame.value} value={frame.value}>
                  {frame.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-section">
            <h4>Стеклопакет</h4>
            <select value={glassType} onChange={(e) => setGlassType(e.target.value)}>
              {GLASS_TYPES.map((glass) => (
                <option key={glass.value} value={glass.value}>
                  {glass.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-section">
            <h4>Тип открывания</h4>
            <select value={openingType} onChange={(e) => setOpeningType(e.target.value)}>
              {OPENING_TYPES.map((opening) => (
                <option key={opening.value} value={opening.value}>
                  {opening.label}
                </option>
              ))}
            </select>
          </div>
          
          {/* Обновляем изображение при изменении параметров */}
          {windowImage && (
            <div className="window-preview" style={{ marginTop: '20px' }}>
              <img src={windowImage} alt="Предпросмотр окна" />
            </div>
          )}

          <div className="form-section">
            <h4>Позиция</h4>
            <div className="form-row">
              <div className="form-group">
                <label>X (мм):</label>
                <input
                  type="number"
                  step="10"
                  value={x}
                  onChange={(e) => setX(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="form-group">
                <label>Y (мм):</label>
                <input
                  type="number"
                  step="10"
                  value={y}
                  onChange={(e) => setY(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose}>Отмена</button>
            <button type="submit">Создать окно</button>
          </div>
        </form>
        <p className="hint">💡 Или кликните на canvas для размещения</p>
      </div>
    </div>
  )
}

import { useState } from 'react'
import './DoorDesigner.css'

interface DoorDesignerProps {
  onAdd: (config: {
    x: number
    y: number
    width: number
    height: number
    doorType: string
    openingSide: string
    material: string
  }) => void
  onClose: () => void
}

// Стандартные размеры дверей (ширина x высота в мм)
const STANDARD_DOOR_SIZES = [
  { label: '600x2000', width: 600, height: 2000 },
  { label: '700x2000', width: 700, height: 2000 },
  { label: '800x2000', width: 800, height: 2000 },
  { label: '900x2000', width: 900, height: 2000 },
  { label: '800x2100', width: 800, height: 2100 },
  { label: '900x2100', width: 900, height: 2100 },
  { label: '1000x2100', width: 1000, height: 2100 },
]

const DOOR_TYPES = [
  { value: 'single', label: 'Одностворчатая' },
  { value: 'double', label: 'Двустворчатая' },
  { value: 'sliding', label: 'Раздвижная' },
  { value: 'folding', label: 'Складная' },
]

const OPENING_SIDES = [
  { value: 'left', label: 'Открывается влево' },
  { value: 'right', label: 'Открывается вправо' },
  { value: 'both', label: 'Двусторонняя' },
]

const MATERIALS = [
  { value: 'wood', label: 'Дерево' },
  { value: 'mdf', label: 'МДФ' },
  { value: 'metal', label: 'Металл' },
  { value: 'glass', label: 'Стеклянная' },
  { value: 'composite', label: 'Композит' },
]

// Функция для получения изображения двери в зависимости от параметров
const getDoorImage = (doorType: string, openingSide: string, material: string, width: number, height: number): string => {
  // Генерируем SVG изображение двери
  const aspectRatio = width / height
  const svgWidth = 150
  const svgHeight = 300
  
  // Цвет двери в зависимости от материала
  const doorColor = material === 'wood' ? '#8b4513' : 
                    material === 'mdf' ? '#d2691e' : 
                    material === 'metal' ? '#708090' : 
                    material === 'glass' ? 'rgba(255,255,255,0.7)' : '#4a4a4a'
  
  // Стиль двери
  const isDouble = doorType === 'double'
  const isSliding = doorType === 'sliding'
  const isFolding = doorType === 'folding'
  
  return `data:image/svg+xml;base64,${btoa(`
    <svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${svgWidth}" height="${svgHeight}" fill="#f0f0f0" stroke="#333" stroke-width="2"/>
      ${isDouble ? `
        <rect x="5" y="5" width="${svgWidth / 2 - 7}" height="${svgHeight - 10}" fill="${doorColor}" stroke="#333" stroke-width="1"/>
        <rect x="${svgWidth / 2 + 2}" y="5" width="${svgWidth / 2 - 7}" height="${svgHeight - 10}" fill="${doorColor}" stroke="#333" stroke-width="1"/>
        <line x1="${svgWidth / 2}" y1="5" x2="${svgWidth / 2}" y2="${svgHeight - 5}" stroke="#333" stroke-width="2"/>
      ` : isSliding ? `
        <rect x="5" y="5" width="${svgWidth - 10}" height="${svgHeight - 10}" fill="${doorColor}" stroke="#333" stroke-width="1"/>
        <rect x="${svgWidth - 30}" y="10" width="20" height="20" fill="none" stroke="#333" stroke-width="1"/>
      ` : isFolding ? `
        <rect x="5" y="5" width="${svgWidth / 3 - 3}" height="${svgHeight - 10}" fill="${doorColor}" stroke="#333" stroke-width="1"/>
        <rect x="${svgWidth / 3 + 2}" y="5" width="${svgWidth / 3 - 3}" height="${svgHeight - 10}" fill="${doorColor}" stroke="#333" stroke-width="1"/>
        <rect x="${svgWidth * 2 / 3 - 1}" y="5" width="${svgWidth / 3 - 3}" height="${svgHeight - 10}" fill="${doorColor}" stroke="#333" stroke-width="1"/>
      ` : `
        <rect x="5" y="5" width="${svgWidth - 10}" height="${svgHeight - 10}" fill="${doorColor}" stroke="#333" stroke-width="1"/>
        <circle cx="${openingSide === 'left' ? 15 : svgWidth - 15}" cy="${svgHeight / 2}" r="3" fill="#333"/>
      `}
    </svg>
  `)}`
}

export default function DoorDesigner({ onAdd, onClose }: DoorDesignerProps) {
  const [selectedSize, setSelectedSize] = useState(STANDARD_DOOR_SIZES[2]) // По умолчанию 800x2000
  const [customWidth, setCustomWidth] = useState(800)
  const [customHeight, setCustomHeight] = useState(2000)
  const [useCustomSize, setUseCustomSize] = useState(false)
  const [doorType, setDoorType] = useState('single')
  const [openingSide, setOpeningSide] = useState('left')
  const [material, setMaterial] = useState('wood')
  const [x, setX] = useState(0)
  const [y, setY] = useState(0)
  
  const doorImage = getDoorImage(doorType, openingSide, material, useCustomSize ? customWidth : selectedSize.width, useCustomSize ? customHeight : selectedSize.height)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const width = useCustomSize ? customWidth : selectedSize.width
    const height = useCustomSize ? customHeight : selectedSize.height
    onAdd({ x, y, width, height, doorType, openingSide, material })
  }

  return (
    <div className="door-designer-overlay" onClick={onClose}>
      <div className="door-designer-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Проектирование двери</h3>
        <div className="door-preview">
          <img src={doorImage} alt="Предпросмотр двери" />
        </div>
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
                  value={STANDARD_DOOR_SIZES.findIndex(s => s.width === selectedSize.width && s.height === selectedSize.height)}
                  onChange={(e) => setSelectedSize(STANDARD_DOOR_SIZES[parseInt(e.target.value)])}
                  className="size-select"
                >
                  {STANDARD_DOOR_SIZES.map((size, idx) => (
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
                    min="400"
                    max="1200"
                    step="50"
                    value={customWidth}
                    onChange={(e) => setCustomWidth(parseInt(e.target.value) || 800)}
                    placeholder="Ширина (мм)"
                  />
                  <span>×</span>
                  <input
                    type="number"
                    min="1800"
                    max="2400"
                    step="50"
                    value={customHeight}
                    onChange={(e) => setCustomHeight(parseInt(e.target.value) || 2000)}
                    placeholder="Высота (мм)"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="form-section">
            <h4>Тип двери</h4>
            <select value={doorType} onChange={(e) => setDoorType(e.target.value)}>
              {DOOR_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-section">
            <h4>Сторона открывания</h4>
            <select value={openingSide} onChange={(e) => setOpeningSide(e.target.value)}>
              {OPENING_SIDES.map((side) => (
                <option key={side.value} value={side.value}>
                  {side.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-section">
            <h4>Материал</h4>
            <select value={material} onChange={(e) => setMaterial(e.target.value)}>
              {MATERIALS.map((mat) => (
                <option key={mat.value} value={mat.value}>
                  {mat.label}
                </option>
              ))}
            </select>
          </div>
          
          {/* Обновляем изображение при изменении параметров */}
          {doorImage && (
            <div className="door-preview" style={{ marginTop: '20px' }}>
              <img src={doorImage} alt="Предпросмотр двери" />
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
            <button type="submit">Создать дверь</button>
          </div>
        </form>
        <p className="hint">💡 Или кликните на canvas для размещения</p>
      </div>
    </div>
  )
}

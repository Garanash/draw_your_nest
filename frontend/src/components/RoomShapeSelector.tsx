import { useState } from 'react'
import './RoomShapeSelector.css'

interface RoomShape {
  id: string
  name: string
  shape: 'rectangle' | 'l-shape' | 'u-shape' | 't-shape' | 'custom'
  width: number // в метрах
  height: number // в метрах
  svgPath?: string // SVG путь для сложных форм
}

const ROOM_SHAPES: RoomShape[] = [
  // Прямоугольные комнаты
  { id: 'rect-1', name: 'Прямоугольная 3x3', shape: 'rectangle', width: 3, height: 3 },
  { id: 'rect-2', name: 'Прямоугольная 4x3', shape: 'rectangle', width: 4, height: 3 },
  { id: 'rect-3', name: 'Прямоугольная 5x4', shape: 'rectangle', width: 5, height: 4 },
  { id: 'rect-4', name: 'Прямоугольная 6x4', shape: 'rectangle', width: 6, height: 4 },
  
  // L-образные комнаты
  { 
    id: 'l-1', 
    name: 'L-образная малая', 
    shape: 'l-shape', 
    width: 4, 
    height: 4,
    svgPath: 'M 0,0 L 4,0 L 4,2 L 2,2 L 2,4 L 0,4 Z'
  },
  { 
    id: 'l-2', 
    name: 'L-образная средняя', 
    shape: 'l-shape', 
    width: 5, 
    height: 5,
    svgPath: 'M 0,0 L 5,0 L 5,3 L 3,3 L 3,5 L 0,5 Z'
  },
  { 
    id: 'l-3', 
    name: 'L-образная большая', 
    shape: 'l-shape', 
    width: 6, 
    height: 6,
    svgPath: 'M 0,0 L 6,0 L 6,4 L 4,4 L 4,6 L 0,6 Z'
  },
  
  // U-образные комнаты
  { 
    id: 'u-1', 
    name: 'U-образная', 
    shape: 'u-shape', 
    width: 5, 
    height: 4,
    svgPath: 'M 0,0 L 5,0 L 5,4 L 3,4 L 3,2 L 2,2 L 2,4 L 0,4 Z'
  },
  
  // T-образные комнаты
  { 
    id: 't-1', 
    name: 'T-образная', 
    shape: 't-shape', 
    width: 5, 
    height: 5,
    svgPath: 'M 0,0 L 5,0 L 5,2 L 3,2 L 3,5 L 2,5 L 2,2 L 0,2 Z'
  },
]

interface RoomShapeSelectorProps {
  onSelect: (shape: RoomShape) => void
  onClose: () => void
}

export default function RoomShapeSelector({ onSelect, onClose }: RoomShapeSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredShapes = ROOM_SHAPES.filter(shape =>
    shape.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const renderShapePreview = (shape: RoomShape) => {
    const size = 80 // Размер превью в пикселях
    const scale = size / Math.max(shape.width, shape.height)
    
    if (shape.shape === 'rectangle') {
      return (
        <svg width={size} height={size} viewBox={`0 0 ${shape.width} ${shape.height}`} className="shape-preview">
          <rect x="0" y="0" width={shape.width} height={shape.height} fill="#e3f2fd" stroke="#1976d2" strokeWidth="0.1" />
        </svg>
      )
    } else if (shape.svgPath) {
      return (
        <svg width={size} height={size} viewBox={`0 0 ${shape.width} ${shape.height}`} className="shape-preview">
          <path d={shape.svgPath} fill="#e3f2fd" stroke="#1976d2" strokeWidth="0.1" />
        </svg>
      )
    }
    
    return (
      <div className="shape-preview-placeholder">
        {shape.name}
      </div>
    )
  }

  return (
    <div className="room-shape-selector-overlay" onClick={onClose}>
      <div className="room-shape-selector-modal" onClick={(e) => e.stopPropagation()}>
        <div className="room-shape-selector-header">
          <button className="back-button" onClick={onClose}>
            ←
          </button>
          <h3>Комнаты</h3>
          <div className="header-actions">
            <button className="maximize-button" title="Развернуть">□</button>
            <button className="close-button" onClick={onClose} title="Закрыть">×</button>
          </div>
        </div>
        
        <div className="search-bar">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Поиск"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="room-shapes-grid">
          {filteredShapes.map((shape) => (
            <div
              key={shape.id}
              className="room-shape-item"
              onClick={() => onSelect(shape)}
            >
              {renderShapePreview(shape)}
              <span className="shape-name">{shape.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export type { RoomShape }

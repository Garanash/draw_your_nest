import { useState } from 'react'
import './RoomMaterialsPanel.css'
import { Room } from '../types'

interface RoomMaterialsPanelProps {
  room: Room
  onUpdate: (room: Room) => void
  onClose: () => void
}

type MaterialCategory = 'floor' | 'ceiling' | 'indoor' | 'outdoor'
type FloorMaterial = 'laminate' | 'wood' | 'carpet' | 'linoleum' | 'tile' | 'parquet' | 'concrete'
type WallMaterial = 'paint' | 'wallpaper' | 'brick' | 'drywall' | 'plaster' | 'tile'

// Генерация текстур через CSS patterns
const generateTextureStyle = (type: string, material: string): React.CSSProperties => {
  const baseStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    borderRadius: '8px',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }

  switch (material) {
    case 'laminate':
      return {
        ...baseStyle,
        background: 'linear-gradient(90deg, #d4a574 0%, #c8965f 50%, #d4a574 100%)',
        backgroundImage: `
          repeating-linear-gradient(90deg, transparent, transparent 20px, rgba(0,0,0,0.05) 20px, rgba(0,0,0,0.05) 21px),
          repeating-linear-gradient(0deg, transparent, transparent 20px, rgba(0,0,0,0.03) 20px, rgba(0,0,0,0.03) 21px),
          linear-gradient(135deg, #d4a574 0%, #c8965f 100%)
        `,
      }
    case 'wood':
      return {
        ...baseStyle,
        background: 'linear-gradient(90deg, #8b6f47 0%, #a0826d 50%, #8b6f47 100%)',
        backgroundImage: `
          repeating-linear-gradient(90deg, transparent, transparent 30px, rgba(0,0,0,0.1) 30px, rgba(0,0,0,0.1) 31px),
          repeating-linear-gradient(0deg, transparent, transparent 5px, rgba(255,255,255,0.1) 5px, rgba(255,255,255,0.1) 6px),
          linear-gradient(135deg, #8b6f47 0%, #a0826d 100%)
        `,
      }
    case 'carpet':
      return {
        ...baseStyle,
        background: 'linear-gradient(135deg, #c9a961 0%, #b8954f 100%)',
        backgroundImage: `
          radial-gradient(circle at 20% 30%, rgba(255,255,255,0.1) 1px, transparent 1px),
          radial-gradient(circle at 80% 70%, rgba(0,0,0,0.1) 1px, transparent 1px),
          linear-gradient(135deg, #c9a961 0%, #b8954f 100%)
        `,
        backgroundSize: '20px 20px, 20px 20px, 100% 100%',
      }
    case 'linoleum':
      return {
        ...baseStyle,
        background: 'linear-gradient(135deg, #e8e8e8 0%, #d0d0d0 100%)',
        backgroundImage: `
          repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(0,0,0,0.05) 10px, rgba(0,0,0,0.05) 11px),
          repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(0,0,0,0.05) 10px, rgba(0,0,0,0.05) 11px)
        `,
      }
    case 'tile':
      return {
        ...baseStyle,
        background: '#f5f5f5',
        backgroundImage: `
          linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px),
          linear-gradient(0deg, rgba(0,0,0,0.1) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
      }
    case 'parquet':
      return {
        ...baseStyle,
        background: 'linear-gradient(135deg, #d4a574 0%, #c8965f 100%)',
        backgroundImage: `
          repeating-linear-gradient(45deg, transparent, transparent 25px, rgba(0,0,0,0.1) 25px, rgba(0,0,0,0.1) 26px),
          repeating-linear-gradient(-45deg, transparent, transparent 25px, rgba(0,0,0,0.1) 25px, rgba(0,0,0,0.1) 26px)
        `,
      }
    case 'concrete':
      return {
        ...baseStyle,
        background: '#a0a0a0',
        backgroundImage: `
          radial-gradient(circle at 50% 50%, rgba(0,0,0,0.2) 1px, transparent 1px)
        `,
        backgroundSize: '10px 10px',
      }
    case 'paint':
      return {
        ...baseStyle,
        background: '#ffffff',
        backgroundImage: `
          radial-gradient(circle at 50% 50%, rgba(0,0,0,0.02) 1px, transparent 1px)
        `,
        backgroundSize: '20px 20px',
      }
    case 'wallpaper':
      return {
        ...baseStyle,
        background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
        backgroundImage: `
          repeating-linear-gradient(90deg, transparent, transparent 30px, rgba(0,0,0,0.05) 30px, rgba(0,0,0,0.05) 31px),
          repeating-linear-gradient(0deg, transparent, transparent 30px, rgba(0,0,0,0.05) 30px, rgba(0,0,0,0.05) 31px)
        `,
      }
    case 'brick':
      return {
        ...baseStyle,
        background: '#8b4513',
        backgroundImage: `
          linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px),
          linear-gradient(0deg, rgba(0,0,0,0.1) 1px, transparent 1px)
        `,
        backgroundSize: '60px 30px',
      }
    case 'drywall':
      return {
        ...baseStyle,
        background: '#f0f0f0',
        backgroundImage: `
          repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 3px)
        `,
      }
    case 'plaster':
      return {
        ...baseStyle,
        background: '#f8f8f8',
        backgroundImage: `
          radial-gradient(circle at 20% 30%, rgba(0,0,0,0.05) 1px, transparent 1px),
          radial-gradient(circle at 80% 70%, rgba(0,0,0,0.05) 1px, transparent 1px)
        `,
        backgroundSize: '30px 30px, 30px 30px',
      }
    default:
      return baseStyle
  }
}

const FLOOR_TEXTURES: Record<FloorMaterial, string> = {
  laminate: 'Ламинат',
  wood: 'Половая доска',
  carpet: 'Ковролин',
  linoleum: 'Линолеум',
  tile: 'Плитка',
  parquet: 'Паркет',
  concrete: 'Бетон',
}

const WALL_TEXTURES: Record<WallMaterial, string> = {
  paint: 'Краска',
  wallpaper: 'Обои',
  brick: 'Кирпич',
  drywall: 'Гипсокартон',
  plaster: 'Штукатурка',
  tile: 'Плитка',
}

export default function RoomMaterialsPanel({ room, onUpdate, onClose }: RoomMaterialsPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategory | null>(null)
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(null)

  const handleCategoryClick = (category: MaterialCategory) => {
    setSelectedCategory(category)
    setSelectedMaterial(null)
  }

  const handleMaterialSelect = (material: string) => {
    setSelectedMaterial(material)
    
    if (selectedCategory === 'floor') {
      onUpdate({
        ...room,
        floorMaterial: material as FloorMaterial,
      })
    } else if (selectedCategory === 'ceiling' || selectedCategory === 'indoor' || selectedCategory === 'outdoor') {
      onUpdate({
        ...room,
        wallTexture: material as WallMaterial,
      })
    }
    
    // Закрываем детальный вид после выбора
    setTimeout(() => {
      setSelectedCategory(null)
      setSelectedMaterial(null)
    }, 500)
  }

  if (selectedCategory) {
    // Детальный вид выбора текстур
    const materials = selectedCategory === 'floor' 
      ? Object.keys(FLOOR_TEXTURES) as FloorMaterial[]
      : Object.keys(WALL_TEXTURES) as WallMaterial[]
    const materialLabels = selectedCategory === 'floor' ? FLOOR_TEXTURES : WALL_TEXTURES

    return (
      <div className="room-materials-panel">
        <div className="room-materials-header">
          <button className="room-materials-back" onClick={() => setSelectedCategory(null)}>
            ← Назад
          </button>
          <h3>
            {selectedCategory === 'floor' && 'Пол'}
            {selectedCategory === 'ceiling' && 'Потолок'}
            {selectedCategory === 'indoor' && 'Внутренние стены'}
            {selectedCategory === 'outdoor' && 'Внешние стены'}
          </h3>
          <button className="room-materials-close" onClick={onClose}>×</button>
        </div>
        
        <div className="room-materials-grid">
          {materials.map((material) => (
            <div
              key={material}
              className={`room-material-item ${selectedMaterial === material ? 'selected' : ''}`}
              onClick={() => handleMaterialSelect(material)}
            >
              <div 
                className="room-material-preview"
                style={generateTextureStyle(selectedCategory, material)}
              />
              <div className="room-material-label">{materialLabels[material]}</div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Основной вид - 4 секции
  return (
    <div className="room-materials-panel">
      <div className="room-materials-header">
        <h3>Материалы</h3>
        <button className="room-materials-close" onClick={onClose}>×</button>
      </div>
      
      <div className="room-materials-categories">
        <div 
          className="room-materials-category"
          onClick={() => handleCategoryClick('floor')}
        >
          <div className="room-materials-category-preview" style={generateTextureStyle('floor', room.floorMaterial || 'laminate')} />
          <div className="room-materials-category-label">Floor</div>
        </div>
        
        <div 
          className="room-materials-category"
          onClick={() => handleCategoryClick('ceiling')}
        >
          <div className="room-materials-category-preview" style={generateTextureStyle('wall', 'paint')} />
          <div className="room-materials-category-label">Ceil</div>
        </div>
        
        <div 
          className="room-materials-category"
          onClick={() => handleCategoryClick('indoor')}
        >
          <div className="room-materials-category-preview" style={generateTextureStyle('wall', room.wallTexture || 'paint')} />
          <div className="room-materials-category-label">Indoor</div>
        </div>
        
        <div 
          className="room-materials-category"
          onClick={() => handleCategoryClick('outdoor')}
        >
          <div className="room-materials-category-preview" style={generateTextureStyle('wall', 'brick')} />
          <div className="room-materials-category-label">Outdoor</div>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { PlanObject } from '../types'
import './FurnitureSelector.css'

interface FurnitureItem {
  id: string
  name: string
  icon: string
  widthMm: number
  heightMm: number
  depthMm?: number
  category: string
}

const FURNITURE_ITEMS: FurnitureItem[] = [
  // Гостиная
  { id: 'sofa', name: 'Диван', icon: '🛋️', widthMm: 2000, heightMm: 900, depthMm: 800, category: 'Гостиная' },
  { id: 'armchair', name: 'Кресло', icon: '🪑', widthMm: 800, heightMm: 800, depthMm: 800, category: 'Гостиная' },
  { id: 'tv', name: 'Телевизор', icon: '📺', widthMm: 1200, heightMm: 700, depthMm: 100, category: 'Гостиная' },
  { id: 'coffee_table', name: 'Журнальный стол', icon: '🪑', widthMm: 1200, heightMm: 600, depthMm: 600, category: 'Гостиная' },
  
  // Спальня
  { id: 'bed', name: 'Кровать', icon: '🛏️', widthMm: 1600, heightMm: 2000, depthMm: 500, category: 'Спальня' },
  { id: 'wardrobe', name: 'Шкаф', icon: '🚪', widthMm: 2000, heightMm: 2400, depthMm: 600, category: 'Спальня' },
  { id: 'nightstand', name: 'Тумба', icon: '🗄️', widthMm: 500, heightMm: 500, depthMm: 400, category: 'Спальня' },
  
  // Кухня
  { id: 'refrigerator', name: 'Холодильник', icon: '❄️', widthMm: 600, heightMm: 1800, depthMm: 600, category: 'Кухня' },
  { id: 'stove', name: 'Плита', icon: '🔥', widthMm: 600, heightMm: 850, depthMm: 600, category: 'Кухня' },
  { id: 'sink', name: 'Раковина', icon: '🚿', widthMm: 600, heightMm: 600, depthMm: 500, category: 'Кухня' },
  { id: 'table', name: 'Стол', icon: '🪑', widthMm: 1200, heightMm: 800, depthMm: 800, category: 'Кухня' },
  { id: 'chair', name: 'Стул', icon: '🪑', widthMm: 450, heightMm: 450, depthMm: 450, category: 'Кухня' },
  
  // Ванная
  { id: 'bathtub', name: 'Ванна', icon: '🛁', widthMm: 1700, heightMm: 700, depthMm: 600, category: 'Ванная' },
  { id: 'toilet', name: 'Унитаз', icon: '🚽', widthMm: 400, heightMm: 700, depthMm: 650, category: 'Ванная' },
  { id: 'shower', name: 'Душевая', icon: '🚿', widthMm: 900, heightMm: 900, depthMm: 900, category: 'Ванная' },
]

interface FurnitureSelectorProps {
  onSelect: (item: FurnitureItem) => void
  onClose: () => void
}

export default function FurnitureSelector({ onSelect, onClose }: FurnitureSelectorProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Гостиная')
  
  const categories = Array.from(new Set(FURNITURE_ITEMS.map(item => item.category)))
  const filteredItems = FURNITURE_ITEMS.filter(item => item.category === selectedCategory)
  
  const PIXELS_PER_MM = 0.05 // 1мм = 0.05px
  
  const handleItemClick = (item: FurnitureItem) => {
    onSelect(item)
  }

  return (
    <div className="furniture-selector-overlay" onClick={onClose}>
      <div className="furniture-selector" onClick={(e) => e.stopPropagation()}>
        <div className="furniture-selector-header">
          <h3>Выберите мебель</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="furniture-categories">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={selectedCategory === category ? 'active' : ''}
            >
              {category}
            </button>
          ))}
        </div>
        
        <div className="furniture-items">
          {filteredItems.map(item => (
            <div
              key={item.id}
              className="furniture-item"
              onClick={() => handleItemClick(item)}
              title={`${item.name} (${item.widthMm}×${item.heightMm}мм)`}
            >
              <div className="furniture-icon">{item.icon}</div>
              <div className="furniture-name">{item.name}</div>
              <div className="furniture-size">
                {item.widthMm}×{item.heightMm}мм
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

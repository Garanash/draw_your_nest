import { useState } from 'react'
import './STLObjectSelector.css'

interface STLObjectSelectorProps {
  onAdd: (stlFile: string, name: string) => void
  onClose: () => void
}

// Список доступных STL объектов
const STL_OBJECTS = [
  {
    id: 'table_3',
    name: 'Стол 3',
    file: '/stl/table_3.stl',
  },
]

export default function STLObjectSelector({ onAdd, onClose }: STLObjectSelectorProps) {
  const [selectedObject, setSelectedObject] = useState<string | null>(null)

  const handleAdd = () => {
    if (selectedObject) {
      const obj = STL_OBJECTS.find(o => o.id === selectedObject)
      if (obj) {
        onAdd(obj.file, obj.name)
        onClose()
      }
    }
  }

  return (
    <div className="stl-selector-overlay" onClick={onClose}>
      <div className="stl-selector-modal" onClick={(e) => e.stopPropagation()}>
        <div className="stl-selector-header">
          <h2>Добавить 3D объект</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="stl-selector-content">
          <div className="stl-objects-list">
            {STL_OBJECTS.map((obj) => (
              <div
                key={obj.id}
                className={`stl-object-card ${selectedObject === obj.id ? 'selected' : ''}`}
                onClick={() => setSelectedObject(obj.id)}
              >
                <div className="stl-object-icon">📦</div>
                <div className="stl-object-name">{obj.name}</div>
              </div>
            ))}
          </div>
          
          <div className="stl-selector-actions">
            <button 
              className="add-button" 
              onClick={handleAdd}
              disabled={!selectedObject}
            >
              Добавить
            </button>
            <button className="cancel-button" onClick={onClose}>
              Отмена
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

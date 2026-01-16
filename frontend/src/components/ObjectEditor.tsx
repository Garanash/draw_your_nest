import { useState, useEffect } from 'react'
import { Object as PlanObject } from '../types'
import './ObjectEditor.css'

interface ObjectEditorProps {
  object: PlanObject
  onUpdate: (object: PlanObject) => void
  onClose: () => void
}

export default function ObjectEditor({ object, onUpdate, onClose }: ObjectEditorProps) {
  const [width, setWidth] = useState(object.width)
  const [height, setHeight] = useState(object.height)
  const [x, setX] = useState(object.x)
  const [y, setY] = useState(object.y)

  useEffect(() => {
    setWidth(object.width)
    setHeight(object.height)
    setX(object.x)
    setY(object.y)
  }, [object])

  const handleSave = () => {
    onUpdate({
      ...object,
      width,
      height,
      x,
      y,
    })
    onClose()
  }

  return (
    <div className="object-editor-overlay" onClick={onClose}>
      <div className="object-editor" onClick={(e) => e.stopPropagation()}>
        <h3>Редактировать {object.name}</h3>
        <div className="form-group">
          <label>Позиция X:</label>
          <input
            type="number"
            value={x}
            onChange={(e) => setX(Number(e.target.value))}
          />
        </div>
        <div className="form-group">
          <label>Позиция Y:</label>
          <input
            type="number"
            value={y}
            onChange={(e) => setY(Number(e.target.value))}
          />
        </div>
        <div className="form-group">
          <label>Ширина:</label>
          <input
            type="number"
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
            min="1"
          />
        </div>
        <div className="form-group">
          <label>Высота:</label>
          <input
            type="number"
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
            min="1"
          />
        </div>
        <div className="form-actions">
          <button onClick={handleSave}>Сохранить</button>
          <button onClick={onClose}>Отмена</button>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import './RoomCreator.css'

interface RoomCreatorProps {
  onRoomCreate: (room: {
    name: string
    type: 'bedroom' | 'kitchen' | 'living' | 'bathroom' | 'hall' | 'other'
    width: number
    height: number
    x: number
    y: number
  }) => void
  onClose: () => void
}

export default function RoomCreator({ onRoomCreate, onClose }: RoomCreatorProps) {
  // Получаем выбранную форму комнаты, если есть
  const selectedShape = (window as any).selectedRoomShape
  
  const [name, setName] = useState('')
  const [type, setType] = useState<'bedroom' | 'kitchen' | 'living' | 'bathroom' | 'hall' | 'other'>('bedroom')
  const [width, setWidth] = useState(selectedShape?.width || 3)
  const [height, setHeight] = useState(selectedShape?.height || 3)
  const [x, setX] = useState(0)
  const [y, setY] = useState(0)
  const [wallColor, setWallColor] = useState('#D3D3D3')
  const [floorColor, setFloorColor] = useState('#f0f0f0')
  
  // Очищаем выбранную форму после использования
  if (selectedShape) {
    delete (window as any).selectedRoomShape
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim()) {
      // Сразу создаем комнату с заданными размерами
      onRoomCreate({ 
        name, 
        type, 
        width, 
        height, 
        x, 
        y, 
        shape: selectedShape,
        wallColor,
        floorColor 
      })
      // Очищаем форму для следующей комнаты
      setName('')
      setWidth(3)
      setHeight(3)
      setX(0)
      setY(0)
      setWallColor('#D3D3D3')
      setFloorColor('#f0f0f0')
    }
  }

  return (
    <div className="room-creator-overlay" onClick={onClose}>
      <div className="room-creator-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Создать комнату</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Название комнаты:</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Спальня, Кухня и т.д."
              required
            />
          </div>

          <div className="form-group">
            <label>Тип:</label>
            <select value={type} onChange={(e) => setType(e.target.value as any)}>
              <option value="bedroom">Спальня</option>
              <option value="kitchen">Кухня</option>
              <option value="living">Гостиная</option>
              <option value="bathroom">Ванная</option>
              <option value="hall">Прихожая</option>
              <option value="other">Другое</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Ширина (м):</label>
              <input
                type="number"
                min="1"
                max="20"
                step="0.1"
                value={width}
                onChange={(e) => setWidth(parseFloat(e.target.value) || 0)}
                required
              />
            </div>

            <div className="form-group">
              <label>Высота (м):</label>
              <input
                type="number"
                min="1"
                max="20"
                step="0.1"
                value={height}
                onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Позиция X (м):</label>
              <input
                type="number"
                step="0.1"
                value={x}
                onChange={(e) => setX(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div className="form-group">
              <label>Позиция Y (м):</label>
              <input
                type="number"
                step="0.1"
                value={y}
                onChange={(e) => setY(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose}>Отмена</button>
            <button type="submit">Создать</button>
          </div>
        </form>
      </div>
    </div>
  )
}

import { useState } from 'react'
import './DoorWindowCreator.css'

interface DoorWindowCreatorProps {
  type: 'door' | 'window'
  onAdd: (x: number, y: number) => void
  onClose: () => void
}

export default function DoorWindowCreator({ type, onAdd, onClose }: DoorWindowCreatorProps) {
  const [x, setX] = useState(0)
  const [y, setY] = useState(0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onAdd(x, y)
  }

  return (
    <div className="door-window-creator-overlay" onClick={onClose}>
      <div className="door-window-creator-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Добавить {type === 'door' ? 'дверь' : 'окно'}</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Позиция X (м):</label>
              <input
                type="number"
                step="0.1"
                value={x}
                onChange={(e) => setX(parseFloat(e.target.value) || 0)}
                required
              />
            </div>

            <div className="form-group">
              <label>Позиция Y (м):</label>
              <input
                type="number"
                step="0.1"
                value={y}
                onChange={(e) => setY(parseFloat(e.target.value) || 0)}
                required
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose}>Отмена</button>
            <button type="submit">Добавить</button>
          </div>
        </form>
        <p className="hint">💡 Или кликните на canvas для размещения</p>
      </div>
    </div>
  )
}

import { useState, useRef, useEffect } from 'react'
import { PlanObject } from '../types'
import './ObjectRotation3D.css'

interface ObjectRotation3DProps {
  object: PlanObject
  onUpdate: (updates: Partial<PlanObject>) => void
  onClose: () => void
}

export default function ObjectRotation3D({ object, onUpdate, onClose }: ObjectRotation3DProps) {
  const [rotationX, setRotationX] = useState(object.rotationX || 0)
  const [rotationY, setRotationY] = useState(object.rotationY !== undefined ? object.rotationY : (object.rotation || 0))
  const [rotationZ, setRotationZ] = useState(object.rotationZ || 0)

  const handleApply = () => {
    onUpdate({
      rotationX,
      rotationY,
      rotationZ,
    })
    onClose()
  }

  const handleReset = () => {
    setRotationX(0)
    setRotationY(0)
    setRotationZ(0)
  }

  return (
    <div className="object-rotation-3d-overlay" onClick={onClose}>
      <div className="object-rotation-3d-modal" onClick={(e) => e.stopPropagation()}>
        <div className="object-rotation-3d-header">
          <h3>Вращение объекта: {object.name}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="object-rotation-3d-content">
          <div className="rotation-control">
            <label>
              <span>Вращение по оси X (вверх/вниз):</span>
              <div className="rotation-input-group">
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={rotationX}
                  onChange={(e) => setRotationX(Number(e.target.value))}
                />
                <input
                  type="number"
                  min="-180"
                  max="180"
                  value={rotationX}
                  onChange={(e) => setRotationX(Number(e.target.value))}
                />
                <span>°</span>
              </div>
            </label>
          </div>

          <div className="rotation-control">
            <label>
              <span>Вращение по оси Y (влево/вправо):</span>
              <div className="rotation-input-group">
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={rotationY}
                  onChange={(e) => setRotationY(Number(e.target.value))}
                />
                <input
                  type="number"
                  min="-180"
                  max="180"
                  value={rotationY}
                  onChange={(e) => setRotationY(Number(e.target.value))}
                />
                <span>°</span>
              </div>
            </label>
          </div>

          <div className="rotation-control">
            <label>
              <span>Вращение по оси Z (наклон):</span>
              <div className="rotation-input-group">
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={rotationZ}
                  onChange={(e) => setRotationZ(Number(e.target.value))}
                />
                <input
                  type="number"
                  min="-180"
                  max="180"
                  value={rotationZ}
                  onChange={(e) => setRotationZ(Number(e.target.value))}
                />
                <span>°</span>
              </div>
            </label>
          </div>

          <div className="object-rotation-3d-actions">
            <button className="reset-button" onClick={handleReset}>
              Сбросить
            </button>
            <button className="apply-button" onClick={handleApply}>
              Применить
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

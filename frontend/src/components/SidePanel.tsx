import { useState, useEffect } from 'react'
import { Wall, Room, Object as PlanObject } from '../types'
import { FaSave, FaTrash } from 'react-icons/fa'
import './SidePanel.css'

interface SidePanelProps {
  selectedObject: Wall | Room | PlanObject | null
  onUpdate: (updated: Wall | Room | PlanObject) => void
  onClose: () => void
  onDelete: () => void
}

export default function SidePanel({ selectedObject, onUpdate, onClose, onDelete }: SidePanelProps) {
  const [formData, setFormData] = useState<any>({})

  useEffect(() => {
    if (!selectedObject) return

    if ('x1' in selectedObject) {
      // Стена
      const wall = selectedObject as Wall
      const length = Math.sqrt(
        Math.pow(wall.x2 - wall.x1, 2) + Math.pow(wall.y2 - wall.y1, 2)
      )
      // Конвертируем из пикселей в мм, затем в см
      const PIXELS_PER_MM = 0.05 // 1мм = 0.05px
      const pxToMm = (px: number) => px / PIXELS_PER_MM
      const mmToCm = (mm: number) => mm / 10
      
      setFormData({
        x1: Math.round(wall.x1),
        y1: Math.round(wall.y1),
        x2: Math.round(wall.x2),
        y2: Math.round(wall.y2),
        thickness: mmToCm(pxToMm(wall.thickness || (200 * 0.05))), // Толщина в см, по умолчанию 20см (200мм * 0.05px/mm)
        height: mmToCm(wall.height || 2600), // Высота в см (по умолчанию 2600мм = 260см)
      })
    } else if ('type' in selectedObject && typeof (selectedObject as Room).type === 'string' && !('name' in selectedObject && (selectedObject as PlanObject).name)) {
      // Комната
      const room = selectedObject as Room
      setFormData({
        x: Math.round(room.x),
        y: Math.round(room.y),
        width: Math.round(room.width),
        height: Math.round(room.height),
        name: room.name,
        type: room.type,
        floorColor: room.floorColor || '#f0f0f0',
        floorMaterial: room.floorMaterial || 'laminate',
        wallTexture: room.wallTexture || 'paint',
      })
    } else {
      // Объект (дверь, окно, мебель)
      const obj = selectedObject as PlanObject
      setFormData({
        x: Math.round(obj.x),
        y: Math.round(obj.y),
        width: Math.round(obj.width),
        height: Math.round(obj.height),
        name: obj.name,
      })
    }
  }, [selectedObject])

  const handleSave = () => {
    if (!selectedObject) return

    let updated: Wall | Room | PlanObject

    if ('x1' in selectedObject) {
      // Обновление стены
      const wall = selectedObject as Wall
      const PIXELS_PER_MM = 0.05
      const cmToMm = (cm: number) => cm * 10
      const mmToPx = (mm: number) => mm * PIXELS_PER_MM
      
      updated = {
        ...wall,
        x1: formData.x1,
        y1: formData.y1,
        x2: formData.x2,
        y2: formData.y2,
        thickness: mmToPx(cmToMm(formData.thickness || 20)), // Толщина в пикселях, по умолчанию 20см
        height: cmToMm(formData.height || 260), // Высота в мм
      }
    } else if ('type' in selectedObject && typeof (selectedObject as Room).type === 'string' && !('name' in selectedObject && (selectedObject as PlanObject).name)) {
      // Обновление комнаты
      const room = selectedObject as Room
      updated = {
        ...room,
        x: formData.x,
        y: formData.y,
        width: formData.width,
        height: formData.height,
        name: formData.name,
        type: formData.type,
        floorColor: formData.floorColor,
        floorMaterial: formData.floorMaterial,
        wallTexture: formData.wallTexture,
      }
    } else {
      // Обновление объекта
      const obj = selectedObject as PlanObject
      updated = {
        ...obj,
        x: formData.x,
        y: formData.y,
        width: formData.width,
        height: formData.height,
      }
    }

    // Вызываем обновление
    onUpdate(updated)
    // Не закрываем панель, чтобы пользователь мог видеть изменения
  }

  if (!selectedObject) return null

  const isWall = 'x1' in selectedObject
  const isRoom = 'type' in selectedObject && typeof (selectedObject as Room).type === 'string' && !('name' in selectedObject && (selectedObject as PlanObject).name)
  const isObject = !isWall && !isRoom

  return (
    <div className="side-panel">
      <div className="side-panel-header">
        <h3>
          {isWall ? 'Редактировать стену' : isRoom ? 'Редактировать комнату' : `Редактировать ${(selectedObject as PlanObject).name}`}
        </h3>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="side-panel-content">
        {isWall && (
          <>
            <div className="form-group">
              <label>Высота:</label>
              <input
                type="number"
                step="0.01"
                value={formData.height?.toFixed(2) || '260.00'}
                onChange={(e) => setFormData({ ...formData, height: Number(e.target.value) })}
                min="1"
              />
              <span className="unit">см</span>
            </div>
            <div className="form-group">
              <label>Толщина:</label>
              <input
                type="number"
                step="0.01"
                value={formData.thickness?.toFixed(2) || '0.20'}
                onChange={(e) => setFormData({ ...formData, thickness: Number(e.target.value) })}
                min="0.1"
              />
              <span className="unit">см</span>
            </div>
          </>
        )}

        {isRoom && (
          <>
            <div className="form-group">
              <label>Название:</label>
              <input
                type="text"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Позиция X:</label>
              <input
                type="number"
                value={formData.x || ''}
                onChange={(e) => setFormData({ ...formData, x: Number(e.target.value) })}
              />
            </div>
            <div className="form-group">
              <label>Позиция Y:</label>
              <input
                type="number"
                value={formData.y || ''}
                onChange={(e) => setFormData({ ...formData, y: Number(e.target.value) })}
              />
            </div>
            <div className="form-group">
              <label>Ширина:</label>
              <input
                type="number"
                value={formData.width || ''}
                onChange={(e) => setFormData({ ...formData, width: Number(e.target.value) })}
                min="1"
              />
            </div>
            <div className="form-group">
              <label>Высота:</label>
              <input
                type="number"
                value={formData.height || ''}
                onChange={(e) => setFormData({ ...formData, height: Number(e.target.value) })}
                min="1"
              />
            </div>
          </>
        )}

        {isObject && (
          <>
            <div className="form-group">
              <label>Позиция X:</label>
              <input
                type="number"
                value={formData.x || ''}
                onChange={(e) => setFormData({ ...formData, x: Number(e.target.value) })}
              />
            </div>
            <div className="form-group">
              <label>Позиция Y:</label>
              <input
                type="number"
                value={formData.y || ''}
                onChange={(e) => setFormData({ ...formData, y: Number(e.target.value) })}
              />
            </div>
            <div className="form-group">
              <label>Ширина:</label>
              <input
                type="number"
                value={formData.width || ''}
                onChange={(e) => setFormData({ ...formData, width: Number(e.target.value) })}
                min="1"
              />
            </div>
            <div className="form-group">
              <label>Высота:</label>
              <input
                type="number"
                value={formData.height || ''}
                onChange={(e) => setFormData({ ...formData, height: Number(e.target.value) })}
                min="1"
              />
            </div>
          </>
        )}
      </div>

      <div className="side-panel-footer">
        <button className="btn-save" onClick={handleSave} title="Сохранить">
          <FaSave />
        </button>
        {isWall ? (
          <button 
            className="btn-delete" 
            onClick={() => {
              // Для стены Delete сбрасывает размер (internalDimension) к исходному, а не удаляет всю стену
              if (selectedObject && 'x1' in selectedObject) {
                const wall = selectedObject as Wall
                const PIXELS_PER_MM = 0.05
                const pxToMm = (px: number) => px / PIXELS_PER_MM
                const length = Math.sqrt(
                  Math.pow(wall.x2 - wall.x1, 2) + Math.pow(wall.y2 - wall.y1, 2)
                )
                const mmToCm = (mm: number) => mm / 10
                setFormData({ ...formData, internalDimension: mmToCm(pxToMm(length)) })
              }
            }} 
            title="Сбросить размер"
          >
            <FaTrash />
          </button>
        ) : (
          <button className="btn-delete" onClick={onDelete} title="Удалить">
            <FaTrash />
          </button>
        )}
      </div>
    </div>
  )
}

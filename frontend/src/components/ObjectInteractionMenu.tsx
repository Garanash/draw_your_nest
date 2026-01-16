/**
 * Меню взаимодействия с объектом (как в Planner5D)
 * Показывается вокруг выбранного объекта с 8 иконками действий
 */
import { useRef, useEffect, useState } from 'react'
import './ObjectInteractionMenu.css'

interface ObjectInteractionMenuProps {
  object: { x: number; y: number; width: number; height: number }
  onAction: (action: string) => void
  onClose: () => void
  scale?: number
  offset?: { x: number; y: number }
}

export default function ObjectInteractionMenu({ 
  object, 
  onAction, 
  onClose,
  scale = 1,
  offset = { x: 0, y: 0 }
}: ObjectInteractionMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  const actions = [
    { id: 'center', icon: '🎯', title: 'Центрировать' },
    { id: 'duplicate', icon: '📋', title: 'Дублировать' },
    { id: 'flip-vertical', icon: '↕️', title: 'Отразить по вертикали' },
    { id: 'flip-horizontal', icon: '↔️', title: 'Отразить по горизонтали' },
    { id: 'favorite', icon: '❤️', title: 'В избранное' },
    { id: 'color', icon: '🎨', title: 'Изменить цвет' },
    { id: 'delete', icon: '🗑️', title: 'Удалить' },
    { id: 'edit', icon: '✏️', title: 'Редактировать' },
  ]

  const handleAction = (actionId: string) => {
    onAction(actionId)
    if (actionId === 'delete') {
      onClose()
    }
  }

  // Расположение иконок по кругу вокруг объекта
  // Учитываем масштаб и смещение canvas
  const centerX = (object.x + object.width / 2) * scale + offset.x
  const centerY = (object.y + object.height / 2) * scale + offset.y
  const radius = (Math.max(object.width, object.height) / 2 + 40) * scale
  const angleStep = (Math.PI * 2) / actions.length

  return (
    <div className="object-interaction-menu" ref={menuRef}>
      {actions.map((action, index) => {
        const angle = index * angleStep - Math.PI / 2 // Начинаем сверху
        const x = centerX + Math.cos(angle) * radius
        const y = centerY + Math.sin(angle) * radius

        return (
          <button
            key={action.id}
            className="interaction-button"
            style={{
              position: 'absolute',
              left: `${x}px`,
              top: `${y}px`,
              transform: 'translate(-50%, -50%)',
            }}
            onClick={() => handleAction(action.id)}
            title={action.title}
          >
            <span className="interaction-icon">{action.icon}</span>
          </button>
        )
      })}
    </div>
  )
}

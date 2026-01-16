/**
 * Кнопка с валиком для выбора материалов комнаты
 * Показывается при выборе комнаты
 */
import './RoomStyleButton.css'

interface RoomStyleButtonProps {
  room: { x: number; y: number; width: number; height: number; points?: Array<{ x: number; y: number }> }
  scale?: number
  offset?: { x: number; y: number }
  onOpenMaterials: () => void
}

export default function RoomStyleButton({ 
  room, 
  scale = 1, 
  offset = { x: 0, y: 0 },
  onOpenMaterials 
}: RoomStyleButtonProps) {
  // Вычисляем центр комнаты
  let centerX: number
  let centerY: number
  
  if (room.points && room.points.length >= 3) {
    // Многоугольная комната - используем центроид
    centerX = room.points.reduce((sum, p) => sum + p.x, 0) / room.points.length
    centerY = room.points.reduce((sum, p) => sum + p.y, 0) / room.points.length
  } else {
    // Прямоугольная комната
    centerX = room.x + room.width / 2
    centerY = room.y + room.height / 2
  }
  
  // Позиция кнопки (над центром комнаты)
  const buttonX = centerX * scale + offset.x
  const buttonY = centerY * scale + offset.y - 60 // Над центром комнаты
  
  return (
    <button
      className="room-style-button"
      style={{
        position: 'absolute',
        left: `${buttonX}px`,
        top: `${buttonY}px`,
        transform: 'translate(-50%, -50%)',
      }}
      onClick={onOpenMaterials}
      title="Выбрать материалы"
      aria-label="Выбрать материалы"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Валик (paint roller) */}
        <rect x="6" y="4" width="12" height="16" rx="2" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.1"/>
        <rect x="8" y="6" width="8" height="12" rx="1" fill="currentColor" fillOpacity="0.2"/>
        {/* Ручка валика */}
        <rect x="10" y="2" width="4" height="4" rx="1" fill="currentColor"/>
        {/* Линии на валике */}
        <line x1="8" y1="10" x2="16" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="8" y1="14" x2="16" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        {/* Капли краски */}
        <circle cx="9" cy="18" r="1.5" fill="currentColor"/>
        <circle cx="15" cy="19" r="1.5" fill="currentColor"/>
      </svg>
    </button>
  )
}

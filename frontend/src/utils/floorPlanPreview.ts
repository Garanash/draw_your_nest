import { FloorPlan } from '../types'

/**
 * Генерирует превью 2D плана на canvas
 */
export function generateFloorPlanPreview(floorPlan: FloorPlan, width: number = 400, height: number = 300): string {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  // Фон
  ctx.fillStyle = '#f8f9fa'
  ctx.fillRect(0, 0, width, height)

  // Вычисляем границы плана для масштабирования
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  // Проверяем стены
  if (floorPlan.walls && floorPlan.walls.length > 0) {
    floorPlan.walls.forEach((wall) => {
      minX = Math.min(minX, wall.x1, wall.x2)
      minY = Math.min(minY, wall.y1, wall.y2)
      maxX = Math.max(maxX, wall.x1, wall.x2)
      maxY = Math.max(maxY, wall.y1, wall.y2)
    })
  }

  // Проверяем комнаты
  if (floorPlan.rooms && floorPlan.rooms.length > 0) {
    floorPlan.rooms.forEach((room) => {
      minX = Math.min(minX, room.x)
      minY = Math.min(minY, room.y)
      maxX = Math.max(maxX, room.x + room.width)
      maxY = Math.max(maxY, room.y + room.height)
    })
  }

  // Если нет элементов, возвращаем пустой canvas
  if (minX === Infinity) {
    return canvas.toDataURL('image/png')
  }

  // Добавляем отступы
  const padding = 20
  const planWidth = maxX - minX || 100
  const planHeight = maxY - minY || 100
  const scaleX = (width - padding * 2) / planWidth
  const scaleY = (height - padding * 2) / planHeight
  const scale = Math.min(scaleX, scaleY, 1) // Не увеличиваем, только уменьшаем

  const offsetX = (width - planWidth * scale) / 2 - minX * scale
  const offsetY = (height - planHeight * scale) / 2 - minY * scale

  // Рисуем комнаты
  if (floorPlan.rooms && floorPlan.rooms.length > 0) {
    floorPlan.rooms.forEach((room) => {
      ctx.fillStyle = 'rgba(52, 152, 219, 0.2)'
      ctx.strokeStyle = '#3498db'
      ctx.lineWidth = 2
      ctx.fillRect(
        room.x * scale + offsetX,
        room.y * scale + offsetY,
        room.width * scale,
        room.height * scale
      )
      ctx.strokeRect(
        room.x * scale + offsetX,
        room.y * scale + offsetY,
        room.width * scale,
        room.height * scale
      )
    })
  }

  // Рисуем стены
  if (floorPlan.walls && floorPlan.walls.length > 0) {
    ctx.strokeStyle = '#1a1a1a'
    ctx.lineWidth = Math.max(2, 3 * scale)
    floorPlan.walls.forEach((wall) => {
      ctx.beginPath()
      ctx.moveTo(wall.x1 * scale + offsetX, wall.y1 * scale + offsetY)
      ctx.lineTo(wall.x2 * scale + offsetX, wall.y2 * scale + offsetY)
      ctx.stroke()
    })
  }

  // Рисуем объекты (двери, окна, мебель)
  if (floorPlan.objects && floorPlan.objects.length > 0) {
    floorPlan.objects.forEach((obj) => {
      if (obj.name === 'Дверь') {
        ctx.fillStyle = '#8B4513'
      } else if (obj.name === 'Окно') {
        ctx.fillStyle = '#87CEEB'
      } else {
        ctx.fillStyle = '#95a5a6'
      }
      ctx.fillRect(
        obj.x * scale + offsetX,
        obj.y * scale + offsetY,
        obj.width * scale,
        obj.height * scale
      )
    })
  }

  return canvas.toDataURL('image/png')
}

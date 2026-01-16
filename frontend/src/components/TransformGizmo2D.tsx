import { useEffect, useRef, useState } from 'react'
import { PlanObject } from '../types'

interface TransformGizmo2DProps {
  object: PlanObject
  mode: 'translate' | 'rotate' | 'scale'
  canvasRef: React.RefObject<HTMLCanvasElement>
  scale: number
  offset: { x: number; y: number }
  onTranslateChange?: (axis: 'x' | 'y', delta: number) => void
  onRotationChange?: (angle: number) => void
  onScaleChange?: (axis: 'x' | 'y', scale: number) => void
  onResetRotation?: () => void
}

const GIZMO_SIZE = 60 // Размер гизмо в пикселях
const HANDLE_SIZE = 8 // Размер маркеров
const ARROW_LENGTH = 40 // Длина стрелок

export default function TransformGizmo2D({
  object,
  mode,
  canvasRef,
  scale: canvasScale,
  offset: canvasOffset,
  onTranslateChange,
  onRotationChange,
  onScaleChange,
  onResetRotation
}: TransformGizmo2DProps) {
  const [activeAxis, setActiveAxis] = useState<'x' | 'y' | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef<{ x: number; y: number; initialValue: number } | null>(null)

  // Позиция центра объекта
  const centerX = object.x + object.width / 2
  const centerY = object.y + object.height / 2

  // Конвертация координат canvas в мировые координаты
  const canvasToWorld = (clientX: number, clientY: number) => {
    if (!canvasRef.current) return { x: 0, y: 0 }
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: (clientX - rect.left - canvasOffset.x) / canvasScale,
      y: (clientY - rect.top - canvasOffset.y) / canvasScale
    }
  }

  // Конвертация мировых координат в координаты canvas
  const worldToCanvas = (x: number, y: number) => {
    return {
      x: x * canvasScale + canvasOffset.x,
      y: y * canvasScale + canvasOffset.y
    }
  }

  // Проверка клика по элементу гизмо
  const checkHit = (clientX: number, clientY: number, element: { x: number; y: number; size: number }) => {
    const world = canvasToWorld(clientX, clientY)
    const dist = Math.sqrt(Math.pow(world.x - element.x, 2) + Math.pow(world.y - element.y, 2))
    return dist < element.size / canvasScale
  }

  useEffect(() => {
    if (!isDragging || !activeAxis) {
      return
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return

      const world = canvasToWorld(e.clientX, e.clientY)
      const startWorld = canvasToWorld(dragStartRef.current.x, dragStartRef.current.y)

      if (mode === 'translate') {
        const deltaX = world.x - startWorld.x
        const deltaY = world.y - startWorld.y

        if (activeAxis === 'x') {
          onTranslateChange?.('x', deltaX)
        } else if (activeAxis === 'y') {
          onTranslateChange?.('y', deltaY)
        }
      } else if (mode === 'rotate') {
        const angle1 = Math.atan2(startWorld.y - centerY, startWorld.x - centerX)
        const angle2 = Math.atan2(world.y - centerY, world.x - centerX)
        let deltaAngle = (angle2 - angle1) * (180 / Math.PI)

        const currentAngle = object.rotationY !== undefined ? object.rotationY : (object.rotation || 0)
        const newAngleRaw = currentAngle + deltaAngle

        // Привязка к углам
        const snapAngles = [0, 45, 90, 135, 180, 225, 270, 315]
        let newAngle = newAngleRaw
        const snapThreshold = 8

        const normalizedAngle = ((newAngleRaw % 360) + 360) % 360

        for (const snapAngle of snapAngles) {
          const diff = Math.abs(normalizedAngle - snapAngle)
          const diffWrap = Math.abs(normalizedAngle - (snapAngle + 360))
          const diffWrap2 = Math.abs(normalizedAngle - (snapAngle - 360))

          if (diff < snapThreshold || diffWrap < snapThreshold || diffWrap2 < snapThreshold) {
            newAngle = snapAngle
            break
          }
        }

        if (newAngle === newAngleRaw) {
          newAngle = normalizedAngle
        }

        onRotationChange?.(newAngle)
      } else if (mode === 'scale') {
        // Масштабирование: вычисляем новый размер на основе движения мыши
        const sensitivity = 0.5
        const deltaX = world.x - startWorld.x
        const deltaY = world.y - startWorld.y

        let sizeDelta = 0
        if (activeAxis === 'x') {
          sizeDelta = deltaX * sensitivity
        } else if (activeAxis === 'y') {
          sizeDelta = -deltaY * sensitivity // Инвертируем Y
        }

        const newSize = Math.max(10, dragStartRef.current.initialValue + sizeDelta)
        const scale = newSize / dragStartRef.current.initialValue

        const minScale = 0.1
        const maxScale = 10.0
        const clampedScale = Math.max(minScale, Math.min(maxScale, scale))

        onScaleChange?.(activeAxis, clampedScale)
      }

      dragStartRef.current = { x: e.clientX, y: e.clientY, initialValue: dragStartRef.current.initialValue }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
      setActiveAxis(null)
      dragStartRef.current = null
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, activeAxis, mode, object, centerX, centerY, onTranslateChange, onRotationChange, onScaleChange, canvasScale, canvasOffset])

  // Отрисовка гизмо
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const draw = () => {
      // Очищаем область гизмо
      const canvasPos = worldToCanvas(centerX, centerY)
      const size = GIZMO_SIZE * canvasScale

      ctx.save()
      ctx.globalCompositeOperation = 'destination-over'

      if (mode === 'translate') {
        // Стрелки для перемещения
        const arrowLength = ARROW_LENGTH * canvasScale

        // Ось X (красная, горизонтальная)
        const xEnd = canvasPos.x + arrowLength
        ctx.strokeStyle = activeAxis === 'x' ? '#ff6666' : '#ff0000'
        ctx.fillStyle = activeAxis === 'x' ? '#ff6666' : '#ff0000'
        ctx.lineWidth = 3 * canvasScale
        ctx.beginPath()
        ctx.moveTo(canvasPos.x, canvasPos.y)
        ctx.lineTo(xEnd, canvasPos.y)
        ctx.stroke()

        // Стрелка X
        ctx.beginPath()
        ctx.moveTo(xEnd, canvasPos.y)
        ctx.lineTo(xEnd - 10 * canvasScale, canvasPos.y - 5 * canvasScale)
        ctx.lineTo(xEnd - 10 * canvasScale, canvasPos.y + 5 * canvasScale)
        ctx.closePath()
        ctx.fill()

        // Ось Y (зеленая, вертикальная)
        const yEnd = canvasPos.y - arrowLength
        ctx.strokeStyle = activeAxis === 'y' ? '#66ff66' : '#00ff00'
        ctx.fillStyle = activeAxis === 'y' ? '#66ff66' : '#00ff00'
        ctx.beginPath()
        ctx.moveTo(canvasPos.x, canvasPos.y)
        ctx.lineTo(canvasPos.x, yEnd)
        ctx.stroke()

        // Стрелка Y
        ctx.beginPath()
        ctx.moveTo(canvasPos.x, yEnd)
        ctx.lineTo(canvasPos.x - 5 * canvasScale, yEnd + 10 * canvasScale)
        ctx.lineTo(canvasPos.x + 5 * canvasScale, yEnd + 10 * canvasScale)
        ctx.closePath()
        ctx.fill()

        // Центральная точка
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(canvasPos.x, canvasPos.y, 4 * canvasScale, 0, Math.PI * 2)
        ctx.fill()

      } else if (mode === 'rotate') {
        // Дуга для вращения
        const radius = ARROW_LENGTH * canvasScale
        const rotation = object.rotationY !== undefined ? object.rotationY : (object.rotation || 0)

        // Внешняя дуга
        ctx.strokeStyle = '#888888'
        ctx.lineWidth = 2 * canvasScale
        ctx.beginPath()
        ctx.arc(canvasPos.x, canvasPos.y, radius, 0, Math.PI * 2)
        ctx.stroke()

        // Стрелка направления
        const angleRad = (rotation * Math.PI) / 180
        const arrowX = canvasPos.x + Math.cos(angleRad) * radius
        const arrowY = canvasPos.y - Math.sin(angleRad) * radius

        ctx.fillStyle = '#3B82F6'
        ctx.beginPath()
        ctx.arc(arrowX, arrowY, HANDLE_SIZE * canvasScale, 0, Math.PI * 2)
        ctx.fill()

        // Центральная точка
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(canvasPos.x, canvasPos.y, 4 * canvasScale, 0, Math.PI * 2)
        ctx.fill()

        // Кнопка сброса
        if (onResetRotation) {
          const resetY = canvasPos.y - radius - 20 * canvasScale
          ctx.fillStyle = '#888888'
          ctx.fillRect(canvasPos.x - 15 * canvasScale, resetY - 5 * canvasScale, 30 * canvasScale, 10 * canvasScale)
        }

      } else if (mode === 'scale') {
        // Маркеры для масштабирования
        const handleSize = HANDLE_SIZE * canvasScale

        // Ось X (красная)
        const xHandleX = canvasPos.x + ARROW_LENGTH * canvasScale
        ctx.fillStyle = activeAxis === 'x' ? '#ffff00' : '#ffaa00'
        ctx.fillRect(xHandleX - handleSize / 2, canvasPos.y - handleSize / 2, handleSize, handleSize)

        // Линия X
        ctx.strokeStyle = activeAxis === 'x' ? '#ff6666' : '#ff0000'
        ctx.lineWidth = 2 * canvasScale
        ctx.beginPath()
        ctx.moveTo(canvasPos.x, canvasPos.y)
        ctx.lineTo(xHandleX, canvasPos.y)
        ctx.stroke()

        // Ось Y (зеленая)
        const yHandleY = canvasPos.y - ARROW_LENGTH * canvasScale
        ctx.fillStyle = activeAxis === 'y' ? '#ffff00' : '#ffaa00'
        ctx.fillRect(canvasPos.x - handleSize / 2, yHandleY - handleSize / 2, handleSize, handleSize)

        // Линия Y
        ctx.strokeStyle = activeAxis === 'y' ? '#66ff66' : '#00ff00'
        ctx.beginPath()
        ctx.moveTo(canvasPos.x, canvasPos.y)
        ctx.lineTo(canvasPos.x, yHandleY)
        ctx.stroke()

        // Центральная точка
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(canvasPos.x, canvasPos.y, 4 * canvasScale, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
    }

    draw()
  }, [mode, activeAxis, object, centerX, centerY, canvasScale, canvasOffset, onResetRotation])

  // Обработка кликов
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const handleMouseDown = (e: MouseEvent) => {
      const world = canvasToWorld(e.clientX, e.clientY)
      const canvasPos = worldToCanvas(centerX, centerY)
      const handleSize = (HANDLE_SIZE / canvasScale) * 2

      if (mode === 'translate') {
        // Проверка клика по оси X
        const xEnd = centerX + ARROW_LENGTH / canvasScale
        if (Math.abs(world.y - centerY) < handleSize && world.x >= centerX && world.x <= xEnd) {
          setActiveAxis('x')
          setIsDragging(true)
          dragStartRef.current = { x: e.clientX, y: e.clientY, initialValue: object.x }
          e.preventDefault()
          return
        }

        // Проверка клика по оси Y
        const yEnd = centerY - ARROW_LENGTH / canvasScale
        if (Math.abs(world.x - centerX) < handleSize && world.y <= centerY && world.y >= yEnd) {
          setActiveAxis('y')
          setIsDragging(true)
          dragStartRef.current = { x: e.clientX, y: e.clientY, initialValue: object.y }
          e.preventDefault()
          return
        }
      } else if (mode === 'rotate') {
        const radius = ARROW_LENGTH / canvasScale
        const dist = Math.sqrt(Math.pow(world.x - centerX, 2) + Math.pow(world.y - centerY, 2))

        if (Math.abs(dist - radius) < handleSize) {
          setIsDragging(true)
          dragStartRef.current = { x: e.clientX, y: e.clientY, initialValue: object.rotationY !== undefined ? object.rotationY : (object.rotation || 0) }
          e.preventDefault()
          return
        }

        // Проверка клика по кнопке сброса
        if (onResetRotation) {
          const resetY = centerY - radius - 20 / canvasScale
          if (Math.abs(world.x - centerX) < 15 / canvasScale && Math.abs(world.y - resetY) < 5 / canvasScale) {
            onResetRotation()
            e.preventDefault()
            return
          }
        }
      } else if (mode === 'scale') {
        // Проверка клика по маркеру X
        const xHandleX = centerX + ARROW_LENGTH / canvasScale
        const distX = Math.sqrt(Math.pow(world.x - xHandleX, 2) + Math.pow(world.y - centerY, 2))
        if (distX < handleSize) {
          setActiveAxis('x')
          setIsDragging(true)
          dragStartRef.current = { x: e.clientX, y: e.clientY, initialValue: object.width }
          e.preventDefault()
          return
        }

        // Проверка клика по маркеру Y
        const yHandleY = centerY - ARROW_LENGTH / canvasScale
        const distY = Math.sqrt(Math.pow(world.x - centerX, 2) + Math.pow(world.y - yHandleY, 2))
        if (distY < handleSize) {
          setActiveAxis('y')
          setIsDragging(true)
          dragStartRef.current = { x: e.clientX, y: e.clientY, initialValue: object.height }
          e.preventDefault()
          return
        }
      }
    }

    canvas.addEventListener('mousedown', handleMouseDown)
    return () => canvas.removeEventListener('mousedown', handleMouseDown)
  }, [mode, object, centerX, centerY, canvasScale, onResetRotation])

  return null // Компонент не рендерит DOM, только рисует на canvas
}

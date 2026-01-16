import { useEffect, useRef, useState, useCallback } from 'react'
import './CanvasEditor.css'
import { FloorPlan, Wall, Room, Object as PlanObject } from '../types'
import { projectService } from '../services/projectService'
import RoomCreator from './RoomCreator'
import RoomShapeSelector, { RoomShape } from './RoomShapeSelector'
import WindowDesigner from './WindowDesigner'
import DoorDesigner from './DoorDesigner'
import View3D from './View3D'
import SidePanel from './SidePanel'
import FurnitureSelector from './FurnitureSelector'
import STLObjectSelector from './STLObjectSelector'
import ObjectRotation3D from './ObjectRotation3D'
import ObjectInteractionMenu from './ObjectInteractionMenu'
import NavigationButtons from './NavigationButtons'
import SidebarMenu from './SidebarMenu'
import RoomMaterialsPanel from './RoomMaterialsPanel'
import RoomStyleButton from './RoomStyleButton'
import { SelectIcon, MoveIcon, EditIcon, CreateIcon, SnapOnIcon, SnapOffIcon, WallIcon, RoomIcon, DoorIcon, WindowIcon, FurnitureIcon } from './Icons'
import { findNearestWallSnapPoint, getDistanceToWalls, formatDistance, getWallSideForDimensions, findClosedRegions, getBoundingBox, isPointInPolygon, isPolygonInsidePolygon, calculatePolygonArea, getPolygonCentroid } from '../utils/canvasUtils'
import { useSettings } from '../contexts/SettingsContext'

interface CanvasEditorProps {
  mode: '2d' | '3d'
  projectId?: string
}

type Tool = 'select' | 'wall' | 'room' | 'door' | 'window' | 'furniture'
type CursorMode = 'select' | 'move' | 'edit' | 'create'

export default function CanvasEditor({ mode, projectId }: CanvasEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawAnimationFrameRef = useRef<number | null>(null) // Для оптимизации рендеринга
  const rotationUpdateRef = useRef<number | null>(null) // Для оптимизации вращения
  const mouseMoveRef = useRef<{ x: number; y: number } | null>(null) // Для оптимизации предпросмотра стены
  const [tool, setTool] = useState<Tool>('select')
  const [cursorMode, setCursorMode] = useState<CursorMode>('select')
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null)
  const [draggedObject, setDraggedObject] = useState<PlanObject | Wall | Room | null>(null)
  const [mouseDownPos, setMouseDownPos] = useState<{ x: number; y: number } | null>(null) // Позиция клика для определения начала drag
  const [editHandle, setEditHandle] = useState<string | null>(null)
  const [wallEndBeingDragged, setWallEndBeingDragged] = useState<{ wallId: string; end: 'start' | 'end' } | null>(null)
  const [connectedWalls, setConnectedWalls] = useState<Map<string, Set<string>>>(new Map()) // Карта соединений стен
  const [floorPlan, setFloorPlan] = useState<FloorPlan>({
    walls: [],
    rooms: [],
    objects: [],
  })
  const [isDrawing, setIsDrawing] = useState(false)
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [panStart, setPanStart] = useState<{ x: number; y: number } | null>(null)
  const [spacePressed, setSpacePressed] = useState(false) // Для панорамирования через Space
  const [lastWallEnd, setLastWallEnd] = useState<{ x: number; y: number } | null>(null)
  const [showRoomCreator, setShowRoomCreator] = useState(false)
  const [showRoomShapeSelector, setShowRoomShapeSelector] = useState(false)
  const [showWindowDesigner, setShowWindowDesigner] = useState(false)
  const [showDoorDesigner, setShowDoorDesigner] = useState(false)
  const [selectedObject, setSelectedObject] = useState<PlanObject | Wall | Room | null>(null)
  const [showSidePanel, setShowSidePanel] = useState(false)
  const [isMoving, setIsMoving] = useState(false) // Флаг для режима переноса (toggle)
  const [showFurnitureSelector, setShowFurnitureSelector] = useState(false)
  const [showSTLSelector, setShowSTLSelector] = useState(false)
  const [showObjectRotation3D, setShowObjectRotation3D] = useState(false)
  const [selectedObject3D, setSelectedObject3D] = useState<PlanObject | null>(null)
  const [showRoomMaterialsPanel, setShowRoomMaterialsPanel] = useState(false)
  const { settings, updateSettings } = useSettings()
  // Привязка к сетке включена если не 'none', но сетка всегда отображается
  const snapToGridEnabled = settings.snapToGrid !== 'none'
  // Размер сетки всегда 100мм (5px), независимо от настройки привязки
  const gridSizeMm = 100 // Размер сетки всегда 100мм
  const PIXELS_PER_MM = 0.05 // 1мм = 0.05px (20px = 1000мм)
  const gridSize = gridSizeMm * PIXELS_PER_MM // Размер сетки в пикселях (100мм = 5px)
  // Размер привязки зависит от настройки
  const snapGridSizeMm = settings.snapToGrid === 'none' ? 100 : parseInt(settings.snapToGrid) || 100
  const snapGridSize = snapGridSizeMm * PIXELS_PER_MM
  const WALL_HEIGHT_MM = 2600 // Стандартная высота стены в мм

  // Функция привязки к сетке (использует размер из настроек)
  const snapToGrid = useCallback((value: number): number => {
    if (!snapToGridEnabled) return value
    return Math.round(value / snapGridSize) * snapGridSize
  }, [snapGridSize, snapToGridEnabled])
  
  // Функция привязки к большим узлам сетки (каждые 5 клеток) для стен
  const snapToLargeGrid = useCallback((value: number): number => {
    if (!snapToGridEnabled) return value
    const largeGridSize = gridSize * 5 // 500мм = 25px (всегда по базовой сетке)
    return Math.round(value / largeGridSize) * largeGridSize
  }, [gridSize, snapToGridEnabled])
  
  // Конвертация мм в пиксели
  const mmToPx = useCallback((mm: number): number => {
    return mm * PIXELS_PER_MM
  }, [])
  
  // Конвертация пикселей в мм
  const pxToMm = useCallback((px: number): number => {
    return px / PIXELS_PER_MM
  }, [])

  const loadFloorPlan = async () => {
    if (!projectId) return
    try {
      const plan = await projectService.getFloorPlan(projectId)
      // Убеждаемся, что план имеет правильную структуру
      if (plan && typeof plan === 'object') {
        setFloorPlan({
          walls: plan.walls || [],
          rooms: plan.rooms || [],
          objects: plan.objects || [],
        })
      } else {
        setFloorPlan({ walls: [], rooms: [], objects: [] })
      }
    } catch (error) {
      console.error('Ошибка загрузки плана:', error)
      // При ошибке устанавливаем пустой план
      setFloorPlan({ walls: [], rooms: [], objects: [] })
    }
  }

  const saveFloorPlan = useCallback(async () => {
    if (!projectId) return
    try {
      console.log('Сохранение плана:', { projectId, floorPlan })
      await projectService.saveFloorPlan(projectId, floorPlan)
      console.log('План успешно сохранен')
      // Отправляем событие об успешном сохранении
      window.dispatchEvent(new CustomEvent('save-project-success'))
    } catch (error: any) {
      console.error('Ошибка сохранения плана:', error)
      
      // Правильно извлекаем сообщение об ошибке
      let errorMessage = 'Ошибка при сохранении плана'
      
      if (error.response?.data) {
        const data = error.response.data
        if (typeof data.detail === 'string') {
          errorMessage = data.detail
        } else if (typeof data.detail === 'object' && data.detail !== null) {
          errorMessage = data.detail.message || data.detail.msg || JSON.stringify(data.detail)
        } else if (typeof data.message === 'string') {
          errorMessage = data.message
        } else if (typeof data === 'string') {
          errorMessage = data
        }
      } else if (error.message) {
        errorMessage = error.message
      }
      
      // Отправляем событие об ошибке с деталями
      window.dispatchEvent(new CustomEvent('save-project-error', { detail: new Error(errorMessage) }))
      throw error // Пробрасываем ошибку дальше, чтобы Layout мог её обработать
    }
  }, [projectId, floorPlan])

  // Загрузка плана при монтировании
  useEffect(() => {
    if (projectId) {
      loadFloorPlan()
    }
  }, [projectId])

  // Слушаем событие сохранения из Layout
  useEffect(() => {
    const handleSaveEvent = () => {
      if (projectId && projectId !== 'new') {
        saveFloorPlan()
      }
    }
    
    window.addEventListener('save-project', handleSaveEvent)
    return () => {
      window.removeEventListener('save-project', handleSaveEvent)
    }
  }, [projectId, saveFloorPlan])

  const handleAddWindow = useCallback((config: {
    x: number
    y: number
    width: number
    height: number
    frameType: string
    glassType: string
    openingType: string
  }) => {
    // Добавляем окно как объект (размеры в мм, конвертируем в пиксели)
    const newItem: PlanObject = {
      id: `window_${Date.now()}`,
      type: 'decoration',
      name: 'Окно',
      x: mmToPx(config.x),
      y: mmToPx(config.y),
      width: mmToPx(config.width),
      height: mmToPx(config.height),
    }
    // Сохраняем дополнительную информацию в объекте (можно расширить типы позже)
    ;(newItem as any).windowConfig = {
      frameType: config.frameType,
      glassType: config.glassType,
      openingType: config.openingType,
    }
    setFloorPlan((prev) => ({
      ...prev,
      objects: [...prev.objects, newItem],
    }))
    setShowWindowDesigner(false)
  }, [mmToPx])

  const handleAddDoor = useCallback((config: {
    x: number
    y: number
    width: number
    height: number
    doorType: string
    openingSide: string
    material: string
  }) => {
    // Добавляем дверь как объект (размеры в мм, конвертируем в пиксели)
    const newItem: PlanObject = {
      id: `door_${Date.now()}`,
      type: 'furniture',
      name: 'Дверь',
      x: mmToPx(config.x),
      y: mmToPx(config.y),
      width: mmToPx(config.width),
      height: mmToPx(config.height),
    }
    // Сохраняем дополнительную информацию в объекте (можно расширить типы позже)
    ;(newItem as any).doorConfig = {
      doorType: config.doorType,
      openingSide: config.openingSide,
      material: config.material,
    }
    setFloorPlan((prev) => ({
      ...prev,
      objects: [...prev.objects, newItem],
    }))
    setShowDoorDesigner(false)
  }, [mmToPx])

  const handleAddSTLObject = useCallback((stlFile: string, name: string) => {
    // Размещаем STL объект в центре экрана
    const centerX = canvasRef.current ? canvasRef.current.width / 2 : 400
    const centerY = canvasRef.current ? canvasRef.current.height / 2 : 300
    const x = (centerX - offset.x) / scale
    const y = (centerY - offset.y) / scale
    const snappedX = snapToGrid(x)
    const snappedY = snapToGrid(y)
    
    // Размеры по умолчанию для STL объекта (можно будет изменить)
    const defaultWidth = mmToPx(1000) // 1 метр
    const defaultHeight = mmToPx(800) // 0.8 метра
    
    const newItem: PlanObject = {
      id: `stl_${Date.now()}`,
      type: 'furniture',
      name: name,
      x: snappedX,
      y: snappedY,
      width: defaultWidth,
      height: defaultHeight,
      stlFile: stlFile,
    }
    
    setFloorPlan((prev) => ({
      ...prev,
      objects: [...prev.objects, newItem],
    }))
    setShowSTLSelector(false)
  }, [mmToPx, offset, scale, snapToGrid])

  const handleRoomShapeSelect = useCallback((shape: RoomShape) => {
    // Открываем форму создания комнаты с выбранной формой
    setShowRoomShapeSelector(false)
    setShowRoomCreator(true)
    // Сохраняем выбранную форму для использования в RoomCreator
    ;(window as any).selectedRoomShape = shape
  }, [])

  const handleRoomCreate = useCallback((roomData: {
    name: string
    type: 'bedroom' | 'kitchen' | 'living' | 'bathroom' | 'hall' | 'other'
    width: number
    height: number
    x: number
    y: number
    shape?: RoomShape
    wallColor?: string
    floorColor?: string
  }) => {
    // Конвертируем метры в пиксели (1м = 1000мм)
    const widthMm = roomData.width * 1000
    const heightMm = roomData.height * 1000
    const xMm = roomData.x * 1000
    const yMm = roomData.y * 1000
    
    const xPx = mmToPx(xMm)
    const yPx = mmToPx(yMm)
    const widthPx = mmToPx(widthMm)
    const heightPx = mmToPx(heightMm)
    
    const roomId = `room_${Date.now()}`
    const wallIds: string[] = []
    const newWalls: Wall[] = []
    
    // Создаем стены в зависимости от формы комнаты
    if (roomData.shape && roomData.shape.shape !== 'rectangle' && roomData.shape.svgPath) {
      // Для сложных форм парсим SVG путь и создаем стены
      const wallThickness = mmToPx(200) // Толщина стены по умолчанию 20см (200мм)
      const svgPath = roomData.shape.svgPath
      
      // Парсим SVG путь и создаем стены
      const points: { x: number; y: number }[] = []
      const commands = svgPath.match(/[MmLlHhVvCcSsQqTtAaZz][^MmLlHhVvCcSsQqTtAaZz]*/g) || []
      let currentX = 0
      let currentY = 0
      let startX = 0
      let startY = 0

      commands.forEach((cmd, index) => {
        const type = cmd[0]
        const values = cmd.slice(1).trim().split(/[\s,]+/).map(Number).filter(v => !isNaN(v))

        if (type === 'M' || type === 'm') {
          // Move to
          if (type === 'M') {
            currentX = values[0] * 1000 // Конвертируем метры в мм
            currentY = values[1] * 1000
          } else {
            currentX += values[0] * 1000
            currentY += values[1] * 1000
          }
          startX = currentX
          startY = currentY
          points.push({ x: currentX, y: currentY })
        } else if (type === 'L' || type === 'l') {
          // Line to
          let nextX: number
          let nextY: number
          if (type === 'L') {
            nextX = values[0] * 1000
            nextY = values[1] * 1000
          } else {
            nextX = currentX + values[0] * 1000
            nextY = currentY + values[1] * 1000
          }
          
          // Создаем стену от текущей точки до следующей
          const wall: Wall = {
            id: `${roomId}_wall_${newWalls.length}`,
            x1: xPx + mmToPx(currentX),
            y1: yPx + mmToPx(currentY),
            x2: xPx + mmToPx(nextX),
            y2: yPx + mmToPx(nextY),
            thickness: wallThickness,
            color: roomData.wallColor || '#D3D3D3',
          }
          newWalls.push(wall)
          wallIds.push(wall.id)
          
          currentX = nextX
          currentY = nextY
          points.push({ x: currentX, y: currentY })
        } else if (type === 'Z' || type === 'z') {
          // Close path - соединяем последнюю точку с первой
          if (points.length > 1 && (currentX !== startX || currentY !== startY)) {
            const wall: Wall = {
              id: `${roomId}_wall_${newWalls.length}`,
              x1: xPx + mmToPx(currentX),
              y1: yPx + mmToPx(currentY),
              x2: xPx + mmToPx(startX),
              y2: yPx + mmToPx(startY),
              thickness: wallThickness,
              color: roomData.wallColor || '#D3D3D3',
            }
            newWalls.push(wall)
            wallIds.push(wall.id)
          }
        }
        // TODO: Добавить обработку других SVG команд (H, V, C, S, Q, T, A)
      })
    } else {
      // Прямоугольная комната - создаем 4 стены
      const wallThickness = mmToPx(200) // Толщина стены по умолчанию 20см (200мм)
      
      // Верхняя стена
      const topWall: Wall = {
        id: `${roomId}_wall_top`,
        x1: xPx,
        y1: yPx,
        x2: xPx + widthPx,
        y2: yPx,
        thickness: wallThickness,
        color: roomData.wallColor || '#D3D3D3',
      }
      newWalls.push(topWall)
      wallIds.push(topWall.id)
      
      // Правая стена
      const rightWall: Wall = {
        id: `${roomId}_wall_right`,
        x1: xPx + widthPx,
        y1: yPx,
        x2: xPx + widthPx,
        y2: yPx + heightPx,
        thickness: wallThickness,
        color: roomData.wallColor || '#D3D3D3',
      }
      newWalls.push(rightWall)
      wallIds.push(rightWall.id)
      
      // Нижняя стена
      const bottomWall: Wall = {
        id: `${roomId}_wall_bottom`,
        x1: xPx + widthPx,
        y1: yPx + heightPx,
        x2: xPx,
        y2: yPx + heightPx,
        thickness: wallThickness,
        color: roomData.wallColor || '#D3D3D3',
      }
      newWalls.push(bottomWall)
      wallIds.push(bottomWall.id)
      
      // Левая стена
      const leftWall: Wall = {
        id: `${roomId}_wall_left`,
        x1: xPx,
        y1: yPx + heightPx,
        x2: xPx,
        y2: yPx,
        thickness: wallThickness,
        color: roomData.wallColor || '#D3D3D3',
      }
      newWalls.push(leftWall)
      wallIds.push(leftWall.id)
    }
    
    const newRoom: Room = {
      id: roomId,
      name: roomData.name,
      type: roomData.type,
      x: xPx,
      y: yPx,
      width: widthPx,
      height: heightPx,
      floorColor: roomData.floorColor || '#f0f0f0',
      wallIds: wallIds,
    }
    
    setFloorPlan((prev) => ({
      ...prev,
      walls: [...prev.walls, ...newWalls],
      rooms: [...prev.rooms, newRoom],
    }))
    setShowRoomCreator(false)
  }, [mmToPx])
  
  const handleObjectUpdate = useCallback((updatedObject: PlanObject | Wall | Room) => {
    if ('x1' in updatedObject) {
      // Обновление стены
      const wall = updatedObject as Wall
      setFloorPlan((prev) => ({
        ...prev,
        walls: prev.walls.map((w) => (w.id === wall.id ? wall : w)),
      }))
      // Обновляем выбранный объект
      setSelectedObject(wall)
    } else if ('type' in updatedObject && typeof (updatedObject as Room).type === 'string' && !('name' in updatedObject && (updatedObject as PlanObject).name)) {
      // Обновление комнаты
      const room = updatedObject as Room
      setFloorPlan((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => (r.id === room.id ? room : r)),
      }))
      // Обновляем выбранный объект
      setSelectedObject(room)
    } else {
      // Обновление объекта
      const obj = updatedObject as PlanObject
      setFloorPlan((prev) => ({
        ...prev,
        objects: prev.objects.map((o) => (o.id === obj.id ? obj : o)),
      }))
      // Обновляем выбранный объект
      setSelectedObject(obj)
    }
  }, [])
  
  const handleDeleteObject = useCallback(() => {
    if (!selectedObject) return
    
    // Проверка на стену
    if ('x1' in selectedObject && 'x2' in selectedObject) {
      setFloorPlan((prev) => ({
        ...prev,
        walls: prev.walls.filter((wall) => wall.id !== selectedObject.id),
      }))
    }
    // Комнаты нельзя удалять - они создаются автоматически из замкнутых контуров
    // else if ('type' in selectedObject && typeof (selectedObject as any).type === 'string' && !('name' in selectedObject && (selectedObject as any).name === 'Дверь' || (selectedObject as any).name === 'Окно')) {
    //   // Комнаты не удаляются - они управляются автоматически
    // }
    // Удаление объекта (дверь/окно/мебель)
    else {
      setFloorPlan((prev) => ({
        ...prev,
        objects: prev.objects.filter((obj) => obj.id !== selectedObject.id),
      }))
    }
    setSelectedObject(null)
    setShowSidePanel(false)
  }, [selectedObject])

  // Автосохранение каждые 5 секунд
  useEffect(() => {
    if (!projectId) return
    const interval = setInterval(() => {
      saveFloorPlan()
    }, 5000)
    return () => clearInterval(interval)
  }, [saveFloorPlan, projectId])

  // Автоматическое создание комнат из замкнутых контуров стен
  useEffect(() => {
    if (floorPlan.walls.length < 3) return // Нужно минимум 3 стены для замкнутого контура

    // Используем debounce для оптимизации - проверяем только после небольшой задержки
    const timeoutId = setTimeout(() => {
      // Находим все замкнутые области
      const closedRegions = findClosedRegions(floorPlan.walls)
      
      console.log('Найдено замкнутых контуров:', closedRegions.length)
      console.log('Контуры:', closedRegions)
      
      if (closedRegions.length === 0) {
        console.log('Замкнутые контуры не найдены. Количество стен:', floorPlan.walls.length)
        return
      }
      
      // Для каждой замкнутой области создаем комнату, если её еще нет
      const newRooms: Room[] = []
      
      const MIN_ROOM_SIZE_MM = 500 // 0.5 метра = 500мм
      const MIN_ROOM_SIZE_PX = MIN_ROOM_SIZE_MM * PIXELS_PER_MM // 500мм * 0.05 = 25px
      const MIN_ROOM_AREA_M2 = 0.25 // 0.5м x 0.5м = 0.25 м²
      
      // Обрабатываем все контуры и вычисляем их площадь
      const regionsWithArea = closedRegions.map((region, index) => {
        const uniquePoints = region.slice(0, -1)
        if (uniquePoints.length < 3) return null
        
        const bbox = getBoundingBox(uniquePoints)
        if (!bbox) return null
        
        const areaPx2 = calculatePolygonArea(uniquePoints)
        const areaMm2 = areaPx2 / (PIXELS_PER_MM * PIXELS_PER_MM)
        const areaM2 = areaMm2 / 1000000
        
        return { index, region, uniquePoints, bbox, areaM2, areaPx2 }
      }).filter(r => {
        if (!r) return false
        // Минимум 0.5м x 0.5м (25px x 25px) и площадь минимум 0.25 м²
        return r.areaM2 >= MIN_ROOM_AREA_M2 && r.bbox.width >= MIN_ROOM_SIZE_PX && r.bbox.height >= MIN_ROOM_SIZE_PX
      })
      
      // Сортируем по убыванию площади (большие сначала)
      regionsWithArea.sort((a, b) => b!.areaM2 - a!.areaM2)
      
      console.log(`Найдено ${regionsWithArea.length} регионов после фильтрации`)
      
      // Строгая проверка на вложенность: удаляем все регионы, которые находятся внутри других
      const validRegions: typeof regionsWithArea = []
      
      for (let i = 0; i < regionsWithArea.length; i++) {
        const currentRegion = regionsWithArea[i]
        if (!currentRegion) continue
        
        let isInsideOther = false
        
        // Проверяем, не находится ли этот регион внутри другого (более крупного)
        for (let j = 0; j < i; j++) {
          const otherRegion = regionsWithArea[j]
          if (!otherRegion) continue
          
          // Если текущий регион меньше другого, проверяем вложенность
          if (currentRegion.areaM2 < otherRegion.areaM2) {
            if (isPolygonInsidePolygon(currentRegion.uniquePoints, otherRegion.uniquePoints)) {
              isInsideOther = true
              console.log(`Регион ${currentRegion.index} (${currentRegion.areaM2.toFixed(2)} m²) находится внутри региона ${otherRegion.index} (${otherRegion.areaM2.toFixed(2)} m²) - пропускаем`)
              break
            }
          }
        }
        
        // Также проверяем, не находится ли этот регион внутри уже существующих комнат
        if (!isInsideOther) {
          const isInsideExistingRoom = floorPlan.rooms.some(room => {
            const roomPolygon = room.points && room.points.length >= 3 
              ? room.points 
              : [
                  { x: room.x, y: room.y },
                  { x: room.x + room.width, y: room.y },
                  { x: room.x + room.width, y: room.y + room.height },
                  { x: room.x, y: room.y + room.height },
                ]
            return isPolygonInsidePolygon(currentRegion.uniquePoints, roomPolygon)
          })
          
          if (isInsideExistingRoom) {
            isInsideOther = true
            console.log(`Регион ${currentRegion.index} находится внутри существующей комнаты - пропускаем`)
          }
        }
        
        // Также проверяем, не находится ли этот регион внутри уже созданных новых комнат
        if (!isInsideOther) {
          const isInsideNewRoom = newRooms.some(room => {
            const roomPolygon = room.points && room.points.length >= 3 
              ? room.points 
              : [
                  { x: room.x, y: room.y },
                  { x: room.x + room.width, y: room.y },
                  { x: room.x + room.width, y: room.y + room.height },
                  { x: room.x, y: room.y + room.height },
                ]
            return isPolygonInsidePolygon(currentRegion.uniquePoints, roomPolygon)
          })
          
          if (isInsideNewRoom) {
            isInsideOther = true
            console.log(`Регион ${currentRegion.index} находится внутри новой комнаты - пропускаем`)
          }
        }
        
        // Также проверяем, не содержит ли этот регион другие регионы внутри себя
        // Если содержит - пропускаем его (он слишком большой и включает другие комнаты)
        if (!isInsideOther) {
          let containsOtherRegions = false
          
          // Проверяем, содержит ли этот регион другие валидные регионы
          for (let k = 0; k < validRegions.length; k++) {
            const otherValidRegion = validRegions[k]
            if (!otherValidRegion) continue
            
            if (otherValidRegion.areaM2 < currentRegion.areaM2) {
              if (isPolygonInsidePolygon(otherValidRegion.uniquePoints, currentRegion.uniquePoints)) {
                containsOtherRegions = true
                console.log(`Регион ${currentRegion.index} (${currentRegion.areaM2.toFixed(2)} m²) содержит регион ${otherValidRegion.index} (${otherValidRegion.areaM2.toFixed(2)} m²) - пропускаем больший`)
                break
              }
            }
          }
          
          // Также проверяем существующие комнаты
          if (!containsOtherRegions) {
            const containsExistingRoom = floorPlan.rooms.some(room => {
              const roomPolygon = room.points && room.points.length >= 3 
                ? room.points 
                : [
                    { x: room.x, y: room.y },
                    { x: room.x + room.width, y: room.y },
                    { x: room.x + room.width, y: room.y + room.height },
                    { x: room.x, y: room.y + room.height },
                  ]
              return isPolygonInsidePolygon(roomPolygon, currentRegion.uniquePoints)
            })
            
            if (containsExistingRoom) {
              containsOtherRegions = true
              console.log(`Регион ${currentRegion.index} содержит существующую комнату - пропускаем`)
            }
          }
          
          if (!containsOtherRegions && !isInsideOther) {
            validRegions.push(currentRegion)
            console.log(`Добавлен валидный регион ${currentRegion.index} с площадью ${currentRegion.areaM2.toFixed(2)} m²`)
          }
        }
      }
      
      console.log(`После фильтрации вложенности осталось ${validRegions.length} валидных регионов`)
      
      // Создаем комнаты из валидных регионов
      validRegions.forEach((regionData) => {
        if (!regionData) return
        
        const { index, uniquePoints, bbox, areaM2 } = regionData
        
        const roomId = `auto_room_${Date.now()}_${index}`
        const newRoom: Room = {
          id: roomId,
          name: `Комната ${floorPlan.rooms.length + newRooms.length + 1}`,
          type: 'other',
          x: bbox.x,
          y: bbox.y,
          width: bbox.width,
          height: bbox.height,
          points: uniquePoints,
          floorColor: '#f0f0f0',
          floorMaterial: 'laminate',
          wallTexture: 'paint',
        }
        newRooms.push(newRoom)
        console.log(`Создана комната ${newRoom.name} с площадью ${areaM2.toFixed(2)} m²`)
      })
      
      // Добавляем все новые комнаты за один раз
      if (newRooms.length > 0) {
        console.log(`Создано новых комнат: ${newRooms.length}`, newRooms)
        setFloorPlan(prev => {
          const updatedRooms = [...prev.rooms, ...newRooms]
          console.log(`Всего комнат после добавления: ${updatedRooms.length}`)
          return {
            ...prev,
            rooms: updatedRooms,
          }
        })
      } else {
        console.log('Новых комнат не создано. Текущее количество комнат:', floorPlan.rooms.length)
      }
    }, 200) // Уменьшена задержка до 200мс для более быстрого определения
    
    return () => clearTimeout(timeoutId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floorPlan.walls.length, JSON.stringify(floorPlan.walls.map(w => ({ x1: Math.round(w.x1/5)*5, y1: Math.round(w.y1/5)*5, x2: Math.round(w.x2/5)*5, y2: Math.round(w.y2/5)*5 })))]) // Запускается при изменении стен

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Функции рисования (объявляем перед использованием)
    const drawBackground = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      // Рисуем фон в зависимости от настройки покрытия
      const bg = settings.background || 'white'
      
      if (bg === 'white') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      } else if (bg === 'blue') {
        ctx.fillStyle = '#e3f2fd'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      } else if (bg === 'beige') {
        ctx.fillStyle = '#f5f5dc'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      } else if (bg === 'grid') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        // Сетка будет нарисована отдельно
      } else if (bg === 'grass') {
        ctx.fillStyle = '#2e7d32'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        // Рисуем текстуру травы (более плотная)
        ctx.fillStyle = '#1b5e20'
        const patternSize = 6
        for (let x = 0; x < canvas.width; x += patternSize) {
          for (let y = 0; y < canvas.height; y += patternSize) {
            if ((x + y) % (patternSize * 2) < patternSize) {
              ctx.beginPath()
              ctx.arc(x, y, 1.5, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        }
      } else if (bg === 'gray') {
        ctx.fillStyle = '#616161'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        // Рисуем текстуру (диагональные линии)
        ctx.strokeStyle = 'rgba(0,0,0,0.15)'
        ctx.lineWidth = 1
        const patternSize = 3
        for (let i = -canvas.height; i < canvas.width + canvas.height; i += patternSize) {
          ctx.beginPath()
          ctx.moveTo(i, 0)
          ctx.lineTo(i + canvas.height, canvas.height)
          ctx.stroke()
        }
      } else if (bg === 'concrete') {
        ctx.fillStyle = '#9e9e9e'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        // Рисуем текстуру бетона (детерминированная, не случайная)
        ctx.fillStyle = 'rgba(0,0,0,0.1)'
        const patternSize = 6
        for (let x = 0; x < canvas.width; x += patternSize) {
          for (let y = 0; y < canvas.height; y += patternSize) {
            // Используем детерминированный паттерн вместо Math.random()
            if ((x + y * 2) % (patternSize * 3) < patternSize) {
              ctx.beginPath()
              ctx.arc(x, y, 1, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        }
      } else if (bg === 'stone') {
        ctx.fillStyle = '#757575'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        // Рисуем текстуру камня (более видимая)
        ctx.fillStyle = '#424242'
        const patternSize = 6
        for (let x = 0; x < canvas.width; x += patternSize) {
          for (let y = 0; y < canvas.height; y += patternSize) {
            if ((x + y) % (patternSize * 2) < patternSize) {
              ctx.beginPath()
              ctx.arc(x, y, 2, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        }
        ctx.fillStyle = '#616161'
        for (let x = 0; x < canvas.width; x += patternSize * 1.5) {
          for (let y = 0; y < canvas.height; y += patternSize * 1.5) {
            if ((x + y) % (patternSize * 3) < patternSize) {
              ctx.beginPath()
              ctx.arc(x, y, 1.5, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        }
      }
    }
    
    const drawGrid = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      // Бесконечная сетка - рисуется в ЭКРАННЫХ координатах
      // Правильно привязана к мировым координатам и масштабируется
      // Сетка с разбивкой: 5 маленьких клеток в одной большой (как в Planner5D)
      
      // Вычисляем видимую область в мировых координатах
      const worldLeft = -offset.x / scale
      const worldTop = -offset.y / scale
      const worldRight = worldLeft + canvas.width / scale
      const worldBottom = worldTop + canvas.height / scale
      
      // Маленькие клетки (каждые gridSize)
      const smallGridSize = gridSize
      // Большие клетки (каждые 5 маленьких)
      const largeGridSize = gridSize * 5
      
      // Находим начальные координаты сетки в мировых координатах
      const smallGridStartX = Math.floor(worldLeft / smallGridSize) * smallGridSize
      const smallGridStartY = Math.floor(worldTop / smallGridSize) * smallGridSize
      const largeGridStartX = Math.floor(worldLeft / largeGridSize) * largeGridSize
      const largeGridStartY = Math.floor(worldTop / largeGridSize) * largeGridSize
      
      // Сначала рисуем большие линии (толще и темнее)
      ctx.strokeStyle = '#b0b0b0' // Средне-серый для больших линий
      ctx.lineWidth = 0.7
      
      // Вертикальные большие линии
      for (let worldX = largeGridStartX; worldX <= worldRight + largeGridSize; worldX += largeGridSize) {
        const screenX = worldX * scale + offset.x
        if (screenX < -1 || screenX > canvas.width + 1) continue
        ctx.beginPath()
        ctx.moveTo(screenX, 0)
        ctx.lineTo(screenX, canvas.height)
        ctx.stroke()
      }
      
      // Горизонтальные большие линии
      for (let worldY = largeGridStartY; worldY <= worldBottom + largeGridSize; worldY += largeGridSize) {
        const screenY = worldY * scale + offset.y
        if (screenY < -1 || screenY > canvas.height + 1) continue
        ctx.beginPath()
        ctx.moveTo(0, screenY)
        ctx.lineTo(canvas.width, screenY)
        ctx.stroke()
      }
      
      // Затем рисуем маленькие линии (тоньше и светлее)
      ctx.strokeStyle = '#d0d0d0' // Светло-серый для маленьких линий
      ctx.lineWidth = 0.5
      
      // Вертикальные маленькие линии
      for (let worldX = smallGridStartX; worldX <= worldRight + smallGridSize; worldX += smallGridSize) {
        // Пропускаем большие линии (они уже нарисованы)
        if (worldX % largeGridSize === 0) continue
        const screenX = worldX * scale + offset.x
        if (screenX < -1 || screenX > canvas.width + 1) continue
        ctx.beginPath()
        ctx.moveTo(screenX, 0)
        ctx.lineTo(screenX, canvas.height)
        ctx.stroke()
      }
      
      // Горизонтальные маленькие линии
      for (let worldY = smallGridStartY; worldY <= worldBottom + smallGridSize; worldY += smallGridSize) {
        // Пропускаем большие линии (они уже нарисованы)
        if (worldY % largeGridSize === 0) continue
        const screenY = worldY * scale + offset.y
        if (screenY < -1 || screenY > canvas.height + 1) continue
        ctx.beginPath()
        ctx.moveTo(0, screenY)
        ctx.lineTo(canvas.width, screenY)
        ctx.stroke()
      }
    }

    const drawWall = (ctx: CanvasRenderingContext2D, wall: Wall) => {
      // Рисуем стену в мировых координатах (уже применена трансформация)
      // Проверяем, что стена имеет валидные координаты
      if (wall.x1 === wall.x2 && wall.y1 === wall.y2) {
        return // Пропускаем стены нулевой длины
      }
      
      ctx.strokeStyle = wall.color || '#1a1a1a'
      ctx.fillStyle = wall.color || '#808080'
      const thickness = Math.max(wall.thickness || mmToPx(200), 1) // Минимальная толщина 1px в мировых координатах, по умолчанию 20см
      ctx.lineWidth = Math.max(0.5 / scale, 0.5) // Тонкая обводка, которая масштабируется, но не меньше 0.5px
      
      // Рисуем стену как прямоугольник
      const dx = wall.x2 - wall.x1
      const dy = wall.y2 - wall.y1
      const length = Math.sqrt(dx * dx + dy * dy)
      if (length < 0.1) return // Пропускаем очень короткие стены
      
      const angle = Math.atan2(dy, dx)
      
      ctx.save()
      ctx.translate(wall.x1, wall.y1)
      ctx.rotate(angle)
      // Рисуем только fill для более чистого вида
      ctx.fillRect(0, -thickness / 2, length, thickness)
      // Добавляем тонкую обводку для четкости
      ctx.strokeRect(0, -thickness / 2, length, thickness)
      ctx.restore()
    }
    
    // Функция для отрисовки углов на стыке стен
    const drawWallJoints = (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = '#2c3e50'
      const jointRadius = 8 / scale
      
      // Находим все точки соединения стен
      const joints = new Map<string, number[]>()
      
      if (floorPlan.walls && Array.isArray(floorPlan.walls)) {
        floorPlan.walls.forEach(wall => {
        const key1 = `${wall.x1.toFixed(2)},${wall.y1.toFixed(2)}`
        const key2 = `${wall.x2.toFixed(2)},${wall.y2.toFixed(2)}`
        
        if (!joints.has(key1)) {
          joints.set(key1, [wall.x1, wall.y1])
        }
        if (!joints.has(key2)) {
          joints.set(key2, [wall.x2, wall.y2])
        }
      })
      }
      
      // Рисуем углы только там, где соединяются 2+ стены
      joints.forEach((point, key) => {
        const [x, y] = point
        let wallCount = 0
        
        if (floorPlan.walls && Array.isArray(floorPlan.walls)) {
          floorPlan.walls.forEach(wall => {
            const dist1 = Math.sqrt(Math.pow(wall.x1 - x, 2) + Math.pow(wall.y1 - y, 2))
            const dist2 = Math.sqrt(Math.pow(wall.x2 - x, 2) + Math.pow(wall.y2 - y, 2))
            if (dist1 < 5 || dist2 < 5) {
              wallCount++
            }
          })
        }
        
        if (wallCount >= 2) {
          ctx.beginPath()
          ctx.arc(x, y, jointRadius, 0, Math.PI * 2)
          ctx.fill()
        }
      })
    }

    // Функция для рисования текстуры деревянного пола
    const drawWoodTexture = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) => {
      // Базовый цвет дерева
      ctx.fillStyle = '#D2B48C'
      ctx.fillRect(x, y, width, height)
      
      // Рисуем доски (горизонтальные линии)
      ctx.strokeStyle = '#C19A6B'
      ctx.lineWidth = 1
      const boardHeight = 20 // Высота одной доски в пикселях
      
      for (let i = 0; i < height; i += boardHeight) {
        ctx.beginPath()
        ctx.moveTo(x, y + i)
        ctx.lineTo(x + width, y + i)
        ctx.stroke()
      }
      
      // Добавляем текстуру (вертикальные линии для досок)
      ctx.strokeStyle = '#B8860B'
      ctx.lineWidth = 0.5
      const boardWidth = 50 // Ширина одной доски
      
      for (let i = 0; i < width; i += boardWidth) {
        ctx.beginPath()
        ctx.moveTo(x + i, y)
        ctx.lineTo(x + i, y + height)
        ctx.stroke()
      }
    }

    // Функция для отображения размеров комнаты
    const drawRoomDimensions = (ctx: CanvasRenderingContext2D, room: Room) => {
      const widthMm = pxToMm(room.width)
      const heightMm = pxToMm(room.height)
      
      ctx.strokeStyle = '#666'
      ctx.fillStyle = '#333'
      ctx.lineWidth = 1
      ctx.font = '11px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      
      const dimensionOffset = 30 // Отступ для линий размеров
      const arrowSize = 5
      
      // Верхняя линия размера (ширина)
      const topY = room.y - dimensionOffset
      ctx.beginPath()
      ctx.moveTo(room.x, topY)
      ctx.lineTo(room.x + room.width, topY)
      ctx.stroke()
      
      // Стрелки на верхней линии
      ctx.beginPath()
      ctx.moveTo(room.x, topY)
      ctx.lineTo(room.x + arrowSize, topY - arrowSize)
      ctx.moveTo(room.x, topY)
      ctx.lineTo(room.x + arrowSize, topY + arrowSize)
      ctx.moveTo(room.x + room.width, topY)
      ctx.lineTo(room.x + room.width - arrowSize, topY - arrowSize)
      ctx.moveTo(room.x + room.width, topY)
      ctx.lineTo(room.x + room.width - arrowSize, topY + arrowSize)
      ctx.stroke()
      
      // Текст размера сверху
      ctx.fillText(`${(widthMm / 1000).toFixed(2)} m`, room.x + room.width / 2, topY - 8)
      
      // Правая линия размера (высота)
      const rightX = room.x + room.width + dimensionOffset
      ctx.beginPath()
      ctx.moveTo(rightX, room.y)
      ctx.lineTo(rightX, room.y + room.height)
      ctx.stroke()
      
      // Стрелки на правой линии
      ctx.beginPath()
      ctx.moveTo(rightX, room.y)
      ctx.lineTo(rightX - arrowSize, room.y + arrowSize)
      ctx.moveTo(rightX, room.y)
      ctx.lineTo(rightX + arrowSize, room.y + arrowSize)
      ctx.moveTo(rightX, room.y + room.height)
      ctx.lineTo(rightX - arrowSize, room.y + room.height - arrowSize)
      ctx.moveTo(rightX, room.y + room.height)
      ctx.lineTo(rightX + arrowSize, room.y + room.height - arrowSize)
      ctx.stroke()
      
      // Текст размера справа
      ctx.save()
      ctx.translate(rightX + 8, room.y + room.height / 2)
      ctx.rotate(Math.PI / 2)
      ctx.fillText(`${(heightMm / 1000).toFixed(2)} m`, 0, 0)
      ctx.restore()
    }

    const drawRoom = (ctx: CanvasRenderingContext2D, room: Room) => {
      // Если есть многоугольник - рисуем его, иначе прямоугольник
      if (room.points && room.points.length >= 3) {
        // Рисуем многоугольник
        ctx.fillStyle = room.floorColor || '#f0f0f0'
        ctx.beginPath()
        ctx.moveTo(room.points[0].x, room.points[0].y)
        for (let i = 1; i < room.points.length; i++) {
          ctx.lineTo(room.points[i].x, room.points[i].y)
        }
        ctx.closePath()
        ctx.fill()
        
        // Тонкая обводка многоугольника (не слишком заметная)
        ctx.strokeStyle = 'rgba(139, 115, 85, 0.3)'
        ctx.lineWidth = 1 / scale
        ctx.stroke()
        
        // Вычисляем площадь многоугольника в м²
        // Площадь в пикселях -> мм² -> м²
        // 1px = 1/PIXELS_PER_MM мм, значит 1px² = (1/PIXELS_PER_MM)² мм²
        const areaPx2 = calculatePolygonArea(room.points)
        if (areaPx2 > 0) {
          const areaMm2 = areaPx2 / (PIXELS_PER_MM * PIXELS_PER_MM) // Площадь в мм²
          const areaM2 = areaMm2 / 1000000 // Площадь в м²
          const areaText = `${areaM2.toFixed(2)} m²`
          
          // Используем правильный центроид многоугольника
          const centroid = getPolygonCentroid(room.points)
          const centerX = centroid.x
          const centerY = centroid.y
          
          // Отображаем площадь только если включено
          if (settings.showRoomAreas && areaM2 >= 0.01) {
            ctx.font = `bold ${Math.max(14 / scale, 12)}px Arial`
            const textMetrics = ctx.measureText(areaText)
            const labelPadding = 8 / scale
            const labelWidth = textMetrics.width + labelPadding * 2
            const labelHeight = Math.max(20 / scale, 18)
            
            // Фон для площади (белый с прозрачностью)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
            ctx.strokeStyle = 'rgba(44, 62, 80, 0.3)'
            ctx.lineWidth = 1 / scale
            ctx.fillRect(centerX - labelWidth / 2, centerY - labelHeight / 2, labelWidth, labelHeight)
            ctx.strokeRect(centerX - labelWidth / 2, centerY - labelHeight / 2, labelWidth, labelHeight)
            
            // Текст площади
            ctx.fillStyle = '#2c3e50'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(areaText, centerX, centerY)
          }
        }
      } else {
        // Рисуем прямоугольник (обратная совместимость)
        ctx.fillStyle = room.floorColor || '#f0f0f0'
        ctx.fillRect(room.x, room.y, room.width, room.height)
        
        // Тонкая обводка комнаты (не слишком заметная)
        ctx.strokeStyle = 'rgba(139, 115, 85, 0.3)'
        ctx.lineWidth = 1 / scale
        ctx.strokeRect(room.x, room.y, room.width, room.height)

        // Вычисляем площадь в м²
        const widthMm = pxToMm(room.width)
        const heightMm = pxToMm(room.height)
        const areaM2 = (widthMm * heightMm) / 1000000 // мм² -> м²
        const areaText = `${areaM2.toFixed(2)} m²`
        
        // Отображаем только площадь посередине комнаты
        const centerX = room.x + room.width / 2
        const centerY = room.y + room.height / 2
        
        // Отображаем площадь только если включено и площадь больше 0.01 м²
        if (settings.showRoomAreas && areaM2 >= 0.01) {
          ctx.font = `bold ${Math.max(14 / scale, 12)}px Arial`
          const textMetrics = ctx.measureText(areaText)
          const labelPadding = 8 / scale
          const labelWidth = textMetrics.width + labelPadding * 2
          const labelHeight = Math.max(20 / scale, 18)
          
          // Фон для площади (белый с прозрачностью)
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
          ctx.strokeStyle = 'rgba(44, 62, 80, 0.3)'
          ctx.lineWidth = 1 / scale
          ctx.fillRect(centerX - labelWidth / 2, centerY - labelHeight / 2, labelWidth, labelHeight)
          ctx.strokeRect(centerX - labelWidth / 2, centerY - labelHeight / 2, labelWidth, labelHeight)
          
          // Текст площади
          ctx.fillStyle = '#2c3e50'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(areaText, centerX, centerY)
        }
        
        // Рисуем размеры комнаты (только для прямоугольных, если включено)
        if (settings.showDimensions) {
          drawRoomDimensions(ctx, room)
        }
      }
    }

    const drawDoorOrWindow = (ctx: CanvasRenderingContext2D, obj: PlanObject) => {
      if (obj.name === 'Дверь') {
        ctx.strokeStyle = '#8b4513'
        ctx.fillStyle = '#d2691e'
      } else {
        ctx.strokeStyle = '#3498db'
        ctx.fillStyle = 'rgba(52, 152, 219, 0.3)'
      }
      ctx.lineWidth = 2 / scale
      
      // Для двери/окна: width - длина вдоль стены, height - толщина перпендикулярно стене
      // Рисуем прямоугольник с учетом поворота
      const centerX = obj.x + obj.width / 2
      const centerY = obj.y + obj.height / 2
      const rotation = obj.rotationY !== undefined ? obj.rotationY : (obj.rotation || 0)
      
      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate((rotation * Math.PI) / 180)
      
      // Рисуем прямоугольник относительно центра
      ctx.fillRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height)
      ctx.strokeRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height)
      
      ctx.restore()
      
      // Подпись (без поворота)
      ctx.fillStyle = '#2c3e50'
      ctx.font = `${10 / scale}px Arial`
      ctx.fillText(obj.name, obj.x + 2, obj.y - 5)
    }

    const drawObject = (ctx: CanvasRenderingContext2D, obj: PlanObject) => {
      const centerX = obj.x + obj.width / 2
      const centerY = obj.y + obj.height / 2
      const rotation = obj.rotation || 0
      
      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.translate(-centerX, -centerY)
      
      ctx.fillStyle = '#95a5a6'
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height)
      ctx.strokeStyle = '#7f8c8d'
      ctx.lineWidth = 1 / scale
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height)
      
      ctx.restore()
    }

    // Основная функция рисования (оптимизированная)
    const draw = () => {
      if (canvas.width === 0 || canvas.height === 0) return
      
      // Отменяем предыдущий запрос на анимацию, если он есть
      if (drawAnimationFrameRef.current !== null) {
        cancelAnimationFrame(drawAnimationFrameRef.current)
      }
      
      // Используем requestAnimationFrame для оптимизации
      drawAnimationFrameRef.current = requestAnimationFrame(() => {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        
        // Рисуем фон в зависимости от настройки покрытия
        drawBackground(ctx, canvas)
        
        // Рисование сетки (без трансформации) - всегда отображается
        // Но только если покрытие не скрывает сетку (белый, сетка или не задано)
        const bg = settings.background || 'grid'
        if (bg === 'grid' || bg === 'white') {
          drawGrid(ctx, canvas)
        }
        
        ctx.save()
        ctx.translate(offset.x, offset.y)
        ctx.scale(scale, scale)

        // Сначала рисуем комнаты (под стенами)
        if (floorPlan.rooms && Array.isArray(floorPlan.rooms)) {
          floorPlan.rooms.forEach((room) => {
            // Пропускаем комнаты с нулевой или очень маленькой площадью
            if (room.points && room.points.length >= 3) {
              const areaPx2 = calculatePolygonArea(room.points)
              if (areaPx2 <= 0) return
              const areaMm2 = areaPx2 / (PIXELS_PER_MM * PIXELS_PER_MM)
              const areaM2 = areaMm2 / 1000000
              if (areaM2 < 0.01) return // Пропускаем комнаты меньше 0.01 м²
            } else {
              const widthMm = pxToMm(room.width)
              const heightMm = pxToMm(room.height)
              const areaM2 = (widthMm * heightMm) / 1000000
              if (areaM2 < 0.01) return // Пропускаем комнаты меньше 0.01 м²
            }
            drawRoom(ctx, room)
          })
        }
        
        // Затем рисуем стены (поверх комнат)
        // КРИТИЧЕСКАЯ ОПТИМИЗАЦИЯ: фильтруем дубликаты и стены нулевой длины
        const drawnWallIds = new Set<string>()
        if (floorPlan.walls && Array.isArray(floorPlan.walls)) {
          floorPlan.walls.forEach((wall) => {
            // Пропускаем дубликаты
            if (drawnWallIds.has(wall.id)) return
            
            // Пропускаем стены нулевой длины
            const dx = wall.x2 - wall.x1
            const dy = wall.y2 - wall.y1
            const length = Math.sqrt(dx * dx + dy * dy)
            if (length < 0.1) return
            
            drawWall(ctx, wall)
            drawnWallIds.add(wall.id)
          })
        }
        
        // Рисование углов на стыке стен
        drawWallJoints(ctx)

        // Рисование выносок размеров для всех стен (если включено)
        if (settings.showDimensions && floorPlan.walls && Array.isArray(floorPlan.walls)) {
          floorPlan.walls.forEach((wall) => {
            const dx = wall.x2 - wall.x1
            const dy = wall.y2 - wall.y1
            const length = Math.sqrt(dx * dx + dy * dy)
            if (length < 0.1) return // Пропускаем очень короткие стены
            
            const angle = Math.atan2(dy, dx)
            const midX = (wall.x1 + wall.x2) / 2
            const midY = (wall.y1 + wall.y2) / 2
            const dimensionOffset = 30 / scale // Отступ для линии размера от стены
            
            // Определяем, с какой стороны стены должны быть размеры (снаружи комнаты)
            const wallSide = getWallSideForDimensions(wall, floorPlan.rooms || [])
            // Вычисляем нормаль к стене (перпендикуляр, указывающий наружу)
            // Для стены (dx, dy) нормаль = (-dy, dx) или (dy, -dx)
            // Выбираем ту, которая указывает наружу от комнаты
            const normalX = -dy / length
            const normalY = dx / length
            
            // Определяем знак offset: если wallSide === 'inside', значит размеры должны быть снаружи (в противоположную сторону)
            const offsetSign = wallSide === 'inside' ? 1 : -1
            
            ctx.save()
            ctx.translate(midX, midY)
            ctx.rotate(angle)
            
            // Линия размера параллельна стене
            ctx.strokeStyle = '#666'
            ctx.fillStyle = '#666'
            ctx.lineWidth = 1 / scale
            
            // Горизонтальная линия размера (параллельна стене)
            // offsetSign определяет, с какой стороны стены будет линия размера
            const halfLength = length / 2
            const offsetY = offsetSign * dimensionOffset
            ctx.beginPath()
            ctx.moveTo(-halfLength, offsetY)
            ctx.lineTo(halfLength, offsetY)
            ctx.stroke()
            
            // Стрелки на концах линии размера (указывают наружу)
            const arrowSize = 5 / scale
            // Левая стрелка (указывает влево)
            ctx.beginPath()
            ctx.moveTo(-halfLength, offsetY)
            ctx.lineTo(-halfLength + arrowSize, offsetY - arrowSize)
            ctx.moveTo(-halfLength, offsetY)
            ctx.lineTo(-halfLength + arrowSize, offsetY + arrowSize)
            ctx.stroke()
            
            // Правая стрелка (указывает вправо)
            ctx.beginPath()
            ctx.moveTo(halfLength, offsetY)
            ctx.lineTo(halfLength - arrowSize, offsetY - arrowSize)
            ctx.moveTo(halfLength, offsetY)
            ctx.lineTo(halfLength - arrowSize, offsetY + arrowSize)
            ctx.stroke()
            
            // Текст размера на линии
            const lengthMm = pxToMm(length)
            const text = lengthMm < 1000 ? `${lengthMm.toFixed(0)} мм` : `${(lengthMm / 1000).toFixed(2)} m`
            ctx.font = `bold ${Math.max(11 / scale, 9)}px Arial`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            
            const textMetrics = ctx.measureText(text)
            const textWidth = textMetrics.width
            const textHeight = Math.max(14 / scale, 12)
            
            // Фон для текста (белый прямоугольник)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
            ctx.fillRect(-textWidth / 2 - 4 / scale, offsetY - textHeight / 2, textWidth + 8 / scale, textHeight)
            
            // Текст на линии размера
            ctx.fillStyle = '#333'
            ctx.fillText(text, 0, offsetY)
            
            ctx.restore()
          })
        }

        // Комнаты уже нарисованы выше (под стенами)

        // Рисование объектов (двери, окна, мебель)
        if (settings.showObjects && floorPlan.objects && Array.isArray(floorPlan.objects)) {
          floorPlan.objects.forEach((obj) => {
            if (obj.name === 'Дверь' || obj.name === 'Окно') {
              drawDoorOrWindow(ctx, obj)
            } else {
              drawObject(ctx, obj)
            }
            
            // Выделение выбранного объекта
            if (selectedObject && selectedObject.id === obj.id) {
              ctx.strokeStyle = '#e74c3c'
              ctx.lineWidth = 3 / scale
              ctx.setLineDash([5 / scale, 5 / scale])
              ctx.strokeRect(obj.x - 2, obj.y - 2, obj.width + 4, obj.height + 4)
              ctx.setLineDash([])
              
              // Рисуем маркеры редактирования
              const handleSize = 8 / scale
              const centerX = obj.x + obj.width / 2
              const centerY = obj.y + obj.height / 2
              
              // Точка вращения (выше объекта)
              const rotationHandleY = obj.y - 20 / scale
              ctx.fillStyle = '#3498db'
              ctx.strokeStyle = '#2980b9'
              ctx.lineWidth = 2 / scale
              ctx.beginPath()
              ctx.arc(centerX, rotationHandleY, handleSize * 1.2, 0, Math.PI * 2)
              ctx.fill()
              ctx.stroke()
              
              // Линия от центра к точке вращения
              ctx.strokeStyle = '#3498db'
              ctx.lineWidth = 1 / scale
              ctx.beginPath()
              ctx.moveTo(centerX, centerY)
              ctx.lineTo(centerX, rotationHandleY)
              ctx.stroke()
              
              // Маркеры изменения размера
              ctx.fillStyle = '#e74c3c'
              ctx.strokeStyle = '#c0392b'
              const handles = [
                { x: obj.x, y: obj.y },
                { x: obj.x + obj.width, y: obj.y },
                { x: obj.x, y: obj.y + obj.height },
                { x: obj.x + obj.width, y: obj.y + obj.height },
                { x: centerX, y: obj.y },
                { x: centerX, y: obj.y + obj.height },
                { x: obj.x, y: centerY },
                { x: obj.x + obj.width, y: centerY },
              ]
              handles.forEach(handle => {
                ctx.beginPath()
                ctx.arc(handle.x, handle.y, handleSize, 0, Math.PI * 2)
                ctx.fill()
                ctx.stroke()
              })
            }
          })
        }
        
        // Выделение выбранной стены
        if (selectedObject && 'x1' in selectedObject) {
          const wall = selectedObject as Wall
          ctx.strokeStyle = '#e74c3c'
          ctx.lineWidth = 4 / scale
          ctx.setLineDash([5 / scale, 5 / scale])
          ctx.beginPath()
          ctx.moveTo(wall.x1, wall.y1)
          ctx.lineTo(wall.x2, wall.y2)
          ctx.stroke()
          ctx.setLineDash([])
          
          // Маркеры редактирования в режиме редактирования
          if (cursorMode === 'edit') {
            const handleSize = 12 / scale // Увеличиваем размер маркера
            ctx.fillStyle = '#3498db'
            ctx.strokeStyle = '#2980b9'
            ctx.lineWidth = 2 / scale
            
            // Маркер на начале стены
            ctx.beginPath()
            ctx.arc(wall.x1, wall.y1, handleSize, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
            
            // Маркер на конце стены
            ctx.beginPath()
            ctx.arc(wall.x2, wall.y2, handleSize, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
          }
        }
        
        // Выделение выбранной комнаты
        if (selectedObject && 'type' in selectedObject && 'width' in selectedObject && !('x1' in selectedObject)) {
          const room = selectedObject as Room
          ctx.strokeStyle = '#e74c3c'
          ctx.lineWidth = 4 / scale
          ctx.setLineDash([5 / scale, 5 / scale])
          
          if (room.points && room.points.length >= 3) {
            // Выделение многоугольной комнаты
            ctx.beginPath()
            ctx.moveTo(room.points[0].x, room.points[0].y)
            for (let i = 1; i < room.points.length; i++) {
              ctx.lineTo(room.points[i].x, room.points[i].y)
            }
            ctx.closePath()
            ctx.stroke()
          } else {
            // Выделение прямоугольной комнаты
            ctx.strokeRect(room.x - 2, room.y - 2, room.width + 4, room.height + 4)
          }
          ctx.setLineDash([])
          
          // Маркеры редактирования в режиме редактирования
          if (cursorMode === 'edit') {
            const handleSize = 8 / scale
            const handles = [
              { x: room.x, y: room.y },
              { x: room.x + room.width, y: room.y },
              { x: room.x, y: room.y + room.height },
              { x: room.x + room.width, y: room.y + room.height },
              { x: room.x + room.width / 2, y: room.y },
              { x: room.x + room.width / 2, y: room.y + room.height },
              { x: room.x, y: room.y + room.height / 2 },
              { x: room.x + room.width, y: room.y + room.height / 2 },
            ]
            
            ctx.fillStyle = '#3498db'
            ctx.strokeStyle = '#2980b9'
            ctx.lineWidth = 2 / scale
            handles.forEach(handle => {
              ctx.beginPath()
              ctx.arc(handle.x, handle.y, handleSize, 0, Math.PI * 2)
              ctx.fill()
              ctx.stroke()
            })
          }
        }
        
        // Маркеры редактирования для объектов в режиме редактирования
        if (cursorMode === 'edit' && selectedObject && 'width' in selectedObject && 'name' in selectedObject && !('x1' in selectedObject)) {
          const obj = selectedObject as PlanObject
          const handleSize = 8 / scale
          const handles = [
            { x: obj.x, y: obj.y },
            { x: obj.x + obj.width, y: obj.y },
            { x: obj.x, y: obj.y + obj.height },
            { x: obj.x + obj.width, y: obj.y + obj.height },
            { x: obj.x + obj.width / 2, y: obj.y },
            { x: obj.x + obj.width / 2, y: obj.y + obj.height },
            { x: obj.x, y: obj.y + obj.height / 2 },
            { x: obj.x + obj.width, y: obj.y + obj.height / 2 },
          ]
          
          ctx.fillStyle = '#3498db'
          ctx.strokeStyle = '#2980b9'
          ctx.lineWidth = 2 / scale
          handles.forEach(handle => {
            ctx.beginPath()
            ctx.arc(handle.x, handle.y, handleSize, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
          })
        }

        // Отображение расстояний до стен для выбранного объекта или при перетаскивании
        const objToShow = (isDragging && draggedObject && 'width' in draggedObject && 'name' in draggedObject && !('x1' in draggedObject)) 
          ? draggedObject as PlanObject 
          : (selectedObject && 'width' in selectedObject && 'name' in selectedObject && !('x1' in selectedObject) && cursorMode === 'select')
          ? selectedObject as PlanObject
          : null
          
        if (objToShow) {
          const obj = objToShow
          const distances = getDistanceToWalls(obj, floorPlan.walls)
          
          ctx.strokeStyle = '#27ae60'
          ctx.fillStyle = '#27ae60'
          ctx.lineWidth = 1 / scale
          ctx.font = `${10 / scale}px Arial`
          ctx.textAlign = 'center'
          
          // Если это дверь или окно, показываем расстояние до стены, к которой прилипаем
          if ((obj.name === 'Окно' || obj.name === 'Дверь') && (obj as any)._snappedToWall) {
            const snapInfo = (obj as any)._snappedToWall
            const wall = snapInfo.wall
            const point = snapInfo.point
            const distance = snapInfo.distance
            
            // Вычисляем расстояние от центра объекта до точки прилипания
            const centerX = obj.x + obj.width / 2
            const centerY = obj.y + obj.height / 2
            const distToPoint = Math.sqrt(Math.pow(centerX - point.x, 2) + Math.pow(centerY - point.y, 2))
            
            if (distToPoint > 5) {
              // Рисуем линию от центра объекта до точки на стене
              ctx.beginPath()
              ctx.moveTo(centerX, centerY)
              ctx.lineTo(point.x, point.y)
              ctx.stroke()
              
              // Текст с размером
              const distMm = pxToMm(distToPoint)
              const text = distMm < 1000 ? `${distMm.toFixed(0)} мм` : `${(distMm / 1000).toFixed(2)} m`
              const midX = (centerX + point.x) / 2
              const midY = (centerY + point.y) / 2
              
              // Фон для текста
              const textMetrics = ctx.measureText(text)
              ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
              ctx.fillRect(midX - textMetrics.width / 2 - 4 / scale, midY - 7 / scale, textMetrics.width + 8 / scale, 14 / scale)
              
              // Текст
              ctx.fillStyle = '#27ae60'
              ctx.fillText(text, midX, midY)
            }
          }
          
          // Верхнее расстояние
          if (distances.top > 0 && distances.top < 10000) {
            const topY = obj.y - 20
            ctx.beginPath()
            ctx.moveTo(obj.x + obj.width / 2, obj.y)
            ctx.lineTo(obj.x + obj.width / 2, topY)
            ctx.stroke()
            ctx.fillText(formatDistance(pxToMm(distances.top)), obj.x + obj.width / 2, topY - 5)
          }
          
          // Правое расстояние
          if (distances.right > 0 && distances.right < 10000) {
            const rightX = obj.x + obj.width + 20
            ctx.beginPath()
            ctx.moveTo(obj.x + obj.width, obj.y + obj.height / 2)
            ctx.lineTo(rightX, obj.y + obj.height / 2)
            ctx.stroke()
            ctx.save()
            ctx.translate(rightX + 5, obj.y + obj.height / 2)
            ctx.rotate(Math.PI / 2)
            ctx.fillText(formatDistance(pxToMm(distances.right)), 0, 0)
            ctx.restore()
          }
          
          // Нижнее расстояние
          if (distances.bottom > 0 && distances.bottom < 10000) {
            const bottomY = obj.y + obj.height + 20
            ctx.beginPath()
            ctx.moveTo(obj.x + obj.width / 2, obj.y + obj.height)
            ctx.lineTo(obj.x + obj.width / 2, bottomY)
            ctx.stroke()
            ctx.fillText(formatDistance(pxToMm(distances.bottom)), obj.x + obj.width / 2, bottomY + 15)
          }
          
          // Левое расстояние
          if (distances.left > 0 && distances.left < 10000) {
            const leftX = obj.x - 20
            ctx.beginPath()
            ctx.moveTo(obj.x, obj.y + obj.height / 2)
            ctx.lineTo(leftX, obj.y + obj.height / 2)
            ctx.stroke()
            ctx.save()
            ctx.translate(leftX - 5, obj.y + obj.height / 2)
            ctx.rotate(Math.PI / 2)
            ctx.fillText(formatDistance(pxToMm(distances.left)), 0, 0)
            ctx.restore()
          }
        }

      // Рисование предпросмотра стены (если создается новая стена)
      if (isDrawing && startPoint && cursorMode === 'create' && tool === 'wall' && mouseMoveRef.current) {
          const { x, y } = mouseMoveRef.current
          let snappedX = snapToLargeGrid(x)
          let snappedY = snapToLargeGrid(y)
          
          // Магнитное соединение к концам стен
          const snapPoint = settings.objectSnapping ? findNearestWallSnapPoint(snappedX, snappedY, floorPlan.walls, 30) : null
          if (snapPoint) {
            snappedX = snapPoint.x
            snappedY = snapPoint.y
          }
          
          // Определяем начальную точку (от последней стены или от startPoint)
          let wallStartX = startPoint.x
          let wallStartY = startPoint.y
          if (lastWallEnd) {
            const distToLastEnd = Math.sqrt(
              Math.pow(startPoint.x - lastWallEnd.x, 2) + Math.pow(startPoint.y - lastWallEnd.y, 2)
            )
            if (distToLastEnd < 30) {
              wallStartX = lastWallEnd.x
              wallStartY = lastWallEnd.y
            }
          }

          // Предпросмотр стены с размером (светло-серая линия, как в Planner5D)
          const dx = snappedX - wallStartX
          const dy = snappedY - wallStartY
          const lengthPx = Math.sqrt(dx * dx + dy * dy)
          
          // Всегда показываем начальную точку (синяя точка)
          ctx.fillStyle = '#3498db'
          ctx.beginPath()
          ctx.arc(wallStartX, wallStartY, 5 / scale, 0, Math.PI * 2)
          ctx.fill()
          
          if (lengthPx > 1) {
            // Рисуем видимую линию предпросмотра (сплошная линия с полупрозрачностью)
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.6)' // Полупрозрачный синий цвет
            ctx.lineWidth = Math.max((mmToPx(200) || 5), 1)
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.setLineDash([]) // Сплошная линия
            ctx.beginPath()
            ctx.moveTo(wallStartX, wallStartY)
            ctx.lineTo(snappedX, snappedY)
            ctx.stroke()
            
            // Добавляем тонкую обводку для лучшей видимости
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.3)'
            ctx.lineWidth = Math.max((mmToPx(200) || 5), 1) + 2
            ctx.beginPath()
            ctx.moveTo(wallStartX, wallStartY)
            ctx.lineTo(snappedX, snappedY)
            ctx.stroke()
            
            // Возвращаем основной цвет и толщину для текста
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.6)'
            ctx.lineWidth = Math.max((mmToPx(200) || 5), 1)
            
            // Вычисляем длину стены и отображаем размер в метрах
            const lengthMm = pxToMm(lengthPx)
            const lengthM = lengthMm / 1000
            const midX = (wallStartX + snappedX) / 2
            const midY = (wallStartY + snappedY) / 2
            const angle = Math.atan2(dy, dx)
            
            ctx.save()
            ctx.translate(midX, midY)
            ctx.rotate(angle)
            
            // Текст размера в метрах с выноской
            const text = `${lengthM.toFixed(2)} м`
            const fontSize = Math.max(14 / scale, 12)
            ctx.font = `bold ${fontSize}px Arial`
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            
            const textMetrics = ctx.measureText(text)
            const textWidth = textMetrics.width
            const textHeight = Math.max(18 / scale, 14)
            const padding = 6 / scale
            
            // Рисуем выноску (линию от текста к линии стены)
            const offsetY = -20 / scale // Смещение текста от линии
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.4)'
            ctx.lineWidth = 1 / scale
            ctx.setLineDash([3 / scale, 3 / scale])
            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.lineTo(0, offsetY)
            ctx.stroke()
            ctx.setLineDash([])
            
            // Фон для текста с закругленными углами (имитация через прямоугольник)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.3)'
            ctx.lineWidth = 1 / scale
            ctx.fillRect(-textWidth / 2 - padding, offsetY - textHeight / 2, textWidth + padding * 2, textHeight)
            ctx.strokeRect(-textWidth / 2 - padding, offsetY - textHeight / 2, textWidth + padding * 2, textHeight)
            
            // Текст размера
            ctx.fillStyle = '#2c3e50'
            ctx.fillText(text, 0, offsetY)
            ctx.restore()
          }
          
          // Показываем точку привязки (красная точка)
          if (snapPoint) {
            ctx.fillStyle = '#e74c3c'
            ctx.beginPath()
            ctx.arc(snapPoint.x, snapPoint.y, 5 / scale, 0, Math.PI * 2)
            ctx.fill()
          }
        }
        
        ctx.restore()
        
        drawAnimationFrameRef.current = null
      })
    }

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
      draw()
    }
    
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    
    // Установка курсора в зависимости от режима
    if (cursorMode === 'select') {
      canvas.style.cursor = 'default'
    } else if (cursorMode === 'move') {
      canvas.style.cursor = 'move'
    } else if (cursorMode === 'edit') {
      canvas.style.cursor = 'default'
    } else if (cursorMode === 'create') {
      canvas.style.cursor = 'crosshair'
    }

    // Функция для проверки клика по маркеру редактирования
    const getEditHandle = (x: number, y: number, obj: PlanObject | Room): string | null => {
      const handleSize = 8 / scale
      const centerX = obj.x + obj.width / 2
      const centerY = obj.y + obj.height / 2
      
      // Проверяем точку вращения (выше объекта)
      const rotationHandleY = obj.y - 20 / scale
      const distToRotation = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - rotationHandleY, 2))
      if (distToRotation < handleSize * 1.5) {
        return 'rotate'
      }
      
      const handles = [
        { name: 'nw', x: obj.x, y: obj.y },
        { name: 'ne', x: obj.x + obj.width, y: obj.y },
        { name: 'sw', x: obj.x, y: obj.y + obj.height },
        { name: 'se', x: obj.x + obj.width, y: obj.y + obj.height },
        { name: 'n', x: obj.x + obj.width / 2, y: obj.y },
        { name: 's', x: obj.x + obj.width / 2, y: obj.y + obj.height },
        { name: 'w', x: obj.x, y: obj.y + obj.height / 2 },
        { name: 'e', x: obj.x + obj.width, y: obj.y + obj.height / 2 },
      ]
      
      for (const handle of handles) {
        const dist = Math.sqrt(Math.pow(x - handle.x, 2) + Math.pow(y - handle.y, 2))
        if (dist < handleSize) {
          return handle.name
        }
      }
      return null
    }

    // Обработка мыши
    const handleMouseDown = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left - offset.x) / scale
      const y = (e.clientY - rect.top - offset.y) / scale

      // НЕ обрабатываем клики если панорамируем через Space
      if (spacePressed) {
        return
      }
      
      // Автоматическое определение режима редактирования (свободное редактирование)
      // Сначала проверяем клик по маркерам редактирования
      if (selectedObject && 'width' in selectedObject && !('x1' in selectedObject)) {
        const obj = selectedObject as PlanObject | Room
        const handle = getEditHandle(x, y, obj)
        if (handle) {
          setEditHandle(handle)
          setIsDragging(true)
          setDragStart({ x, y })
          setCursorMode('edit')
          return
        }
      }

      // Проверяем клик по маркерам редактирования стен
      for (const wall of floorPlan.walls) {
        const handleSize = 12 / scale
        const distToStart = Math.sqrt(Math.pow(x - wall.x1, 2) + Math.pow(y - wall.y1, 2))
        const distToEnd = Math.sqrt(Math.pow(x - wall.x2, 2) + Math.pow(y - wall.y2, 2))
        if (distToStart < handleSize || distToEnd < handleSize) {
          setSelectedObject(wall)
          if (!settings.lockWalls) {
            setWallEndBeingDragged({ wallId: wall.id, end: distToStart < distToEnd ? 'start' : 'end' })
          }
          setIsDragging(true)
          setDragStart({ x, y })
          setCursorMode('edit')
          return
        }
      }

      // Режим редактирования (если выбран)
      if (cursorMode === 'edit') {
        // Сначала проверяем клик по маркеру редактирования стены (концы стены)
        // Проверяем все стены, не только выбранную
        for (const wall of floorPlan.walls) {
          const handleSize = 12 / scale // Увеличиваем размер маркера для лучшего захвата
          
          // Проверяем клик по началу стены
          const distToStart = Math.sqrt(Math.pow(x - wall.x1, 2) + Math.pow(y - wall.y1, 2))
          if (distToStart < handleSize) {
            setSelectedObject(wall)
            setWallEndBeingDragged({ wallId: wall.id, end: 'start' })
            setIsDragging(true)
            setDragStart({ x, y })
            return
          }
          
          // Проверяем клик по концу стены
          const distToEnd = Math.sqrt(Math.pow(x - wall.x2, 2) + Math.pow(y - wall.y2, 2))
          if (distToEnd < handleSize) {
            setSelectedObject(wall)
            setWallEndBeingDragged({ wallId: wall.id, end: 'end' })
            setIsDragging(true)
            setDragStart({ x, y })
            return
          }
        }
        
        // Если клик по уже выбранной стене, проверяем маркеры еще раз
        if (selectedObject && 'x1' in selectedObject) {
          const wall = selectedObject as Wall
          const handleSize = 12 / scale
          
          const distToStart = Math.sqrt(Math.pow(x - wall.x1, 2) + Math.pow(y - wall.y1, 2))
          if (distToStart < handleSize) {
            setWallEndBeingDragged({ wallId: wall.id, end: 'start' })
            setIsDragging(true)
            setDragStart({ x, y })
            return
          }
          
          const distToEnd = Math.sqrt(Math.pow(x - wall.x2, 2) + Math.pow(y - wall.y2, 2))
          if (distToEnd < handleSize) {
            setWallEndBeingDragged({ wallId: wall.id, end: 'end' })
            setIsDragging(true)
            setDragStart({ x, y })
            return
          }
        }
        
        // Проверяем клик по маркеру редактирования объектов/комнат
        if (selectedObject && 'width' in selectedObject && !('x1' in selectedObject)) {
          const obj = selectedObject as PlanObject | Room
          const handle = getEditHandle(x, y, obj)
          if (handle) {
            setEditHandle(handle)
            setIsDragging(true)
            setDragStart({ x, y })
            return
          }
        }
        
        // Если клик не по маркеру, выбираем объект
        let clicked = false
        
        // Проверка клика по стенам (для выбора)
        // НЕ выбираем если панорамируем через Space
        if (!spacePressed && !isPanning) {
          for (const wall of floorPlan.walls) {
            const dist = distanceToLineSegment(x, y, wall.x1, wall.y1, wall.x2, wall.y2)
            if (dist < 10) {
              setSelectedObject(wall)
              clicked = true
              break
            }
          }
        }
        
        // Проверка клика по объектам (с учетом вращения)
        if (!clicked && !spacePressed && !isPanning) {
          for (const obj of floorPlan.objects) {
            const centerX = obj.x + obj.width / 2
            const centerY = obj.y + obj.height / 2
            const rotation = obj.rotation || 0
            
            // Преобразуем координаты в локальную систему объекта
            const dx = x - centerX
            const dy = y - centerY
            const cos = Math.cos(-rotation * Math.PI / 180)
            const sin = Math.sin(-rotation * Math.PI / 180)
            const localX = dx * cos - dy * sin
            const localY = dx * sin + dy * cos
            
            if (localX >= -obj.width / 2 && localX <= obj.width / 2 && 
                localY >= -obj.height / 2 && localY <= obj.height / 2) {
              setSelectedObject(obj)
              clicked = true
              break
            }
          }
        }
        
        // Проверка клика по комнатам
        if (!clicked && !spacePressed && !isPanning) {
          for (const room of floorPlan.rooms) {
            let isInside = false
            if (room.points && room.points.length >= 3) {
              // Многоугольная комната - проверяем точку в многоугольнике
              isInside = isPointInPolygon(x, y, room.points)
            } else {
              // Прямоугольная комната
              isInside = x >= room.x && x <= room.x + room.width && y >= room.y && y <= room.y + room.height
            }
            if (isInside) {
              setSelectedObject(room)
              setShowSidePanel(true) // Автоматически открываем панель редактирования для комнаты
              clicked = true
              break
            }
          }
        }
        
        if (!clicked && !spacePressed) {
          setSelectedObject(null)
          setShowSidePanel(false)
          setShowRoomMaterialsPanel(false)
        }
        return
      }

      // Режим переноса (устаревший, теперь используется автоматическое определение)
      if (cursorMode === 'move') {
        let clicked = false
        
        // Проверка клика по объектам
        for (const obj of floorPlan.objects) {
          if (x >= obj.x && x <= obj.x + obj.width && y >= obj.y && y <= obj.y + obj.height) {
            setSelectedObject(obj)
            setDraggedObject(obj)
            setIsDragging(true)
            setDragStart({ x: x - obj.x, y: y - obj.y })
            clicked = true
            break
          }
        }
        
        // Проверка клика по стенам
        if (!clicked) {
          for (const wall of floorPlan.walls) {
            const dist = distanceToLineSegment(x, y, wall.x1, wall.y1, wall.x2, wall.y2)
            if (dist < 10) {
              setSelectedObject(wall)
              setDraggedObject(wall)
              setIsDragging(true)
              const centerX = (wall.x1 + wall.x2) / 2
              const centerY = (wall.y1 + wall.y2) / 2
              setDragStart({ x: x - centerX, y: y - centerY })
              clicked = true
              break
            }
          }
        }
        
        // Проверка клика по комнатам
        if (!clicked) {
          for (const room of floorPlan.rooms) {
            let isInside = false
            if (room.points && room.points.length >= 3) {
              // Многоугольная комната - проверяем точку в многоугольнике
              isInside = isPointInPolygon(x, y, room.points)
            } else {
              // Прямоугольная комната
              isInside = x >= room.x && x <= room.x + room.width && y >= room.y && y <= room.y + room.height
            }
            if (isInside) {
              setSelectedObject(room)
              setDraggedObject(room)
              setIsDragging(true)
              setDragStart({ x: x - room.x, y: y - room.y })
              clicked = true
              break
            }
          }
        }
        
        // Не открываем боковое меню в режиме переноса
        return
      }

      // Режим выбора
      if (cursorMode === 'select' || tool === 'select') {
        let clicked = false
        
        // Проверка клика по объектам
        for (const obj of floorPlan.objects) {
          if (x >= obj.x && x <= obj.x + obj.width && y >= obj.y && y <= obj.y + obj.height) {
            setSelectedObject(obj)
            // Устанавливаем позицию клика для начала drag
            setMouseDownPos({ x: e.clientX, y: e.clientY })
            clicked = true
            break
          }
        }
        
        // Проверка клика по стенам
        if (!clicked) {
          for (const wall of floorPlan.walls) {
            const dist = distanceToLineSegment(x, y, wall.x1, wall.y1, wall.x2, wall.y2)
            if (dist < 10) {
              setSelectedObject(wall)
              // Устанавливаем позицию клика для начала drag
              setMouseDownPos({ x: e.clientX, y: e.clientY })
              clicked = true
              break
            }
          }
        }
        
        // Проверка клика по комнатам
        if (!clicked) {
          for (const room of floorPlan.rooms) {
            let isInside = false
            if (room.points && room.points.length >= 3) {
              // Многоугольная комната - проверяем точку в многоугольнике
              isInside = isPointInPolygon(x, y, room.points)
            } else {
              // Прямоугольная комната
              isInside = x >= room.x && x <= room.x + room.width && y >= room.y && y <= room.y + room.height
            }
            if (isInside) {
              setSelectedObject(room)
              // Устанавливаем позицию клика для начала drag
              setMouseDownPos({ x: e.clientX, y: e.clientY })
              clicked = true
              break
            }
          }
        }
        
        if (!clicked) {
          setSelectedObject(null)
          setShowSidePanel(false)
          setMouseDownPos(null)
        }
        // Не открываем SidePanel автоматически - только ObjectInteractionMenu
      } else if (cursorMode === 'create' && tool === 'wall') {
        // Если уже рисуем, второй клик обрабатывается в handleMouseUp
        if (isDrawing && startPoint) {
          return
        }
        // Первый клик - начинаем рисование, сразу показываем точку
        // Сначала привязка к большим узлам сетки (каждые 5 клеток)
        let snappedX = snapToLargeGrid(x)
        let snappedY = snapToLargeGrid(y)
        
        // Магнитное соединение к концам других стен
        const snapPoint = findNearestWallSnapPoint(snappedX, snappedY, floorPlan.walls, 30)
        if (snapPoint) {
          snappedX = snapPoint.x
          snappedY = snapPoint.y
        }
        
        setIsDrawing(true)
        setStartPoint({ x: snappedX, y: snappedY })
        // Сохраняем позицию мыши для предпросмотра (пока та же, что и начальная точка)
        mouseMoveRef.current = { x: snappedX, y: snappedY }
        // Вызываем draw() для показа начальной точки
        if (drawAnimationFrameRef.current === null) {
          drawAnimationFrameRef.current = requestAnimationFrame(() => {
            draw()
            drawAnimationFrameRef.current = null
          })
        }
      } else if (cursorMode === 'create' && tool === 'window') {
        // Открываем дизайнер окна
        setShowWindowDesigner(true)
      } else if (cursorMode === 'create' && tool === 'door') {
        // Открываем дизайнер двери
        setShowDoorDesigner(true)
      } else if (cursorMode === 'create' && tool === 'furniture') {
        // Открываем селектор мебели
        setShowFurnitureSelector(true)
      }
    }
    
    // Функция для вычисления расстояния до отрезка
    const distanceToLineSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number): number => {
      const A = px - x1
      const B = py - y1
      const C = x2 - x1
      const D = y2 - y1
      const dot = A * C + B * D
      const lenSq = C * C + D * D
      let param = -1
      if (lenSq !== 0) param = dot / lenSq
      let xx, yy
      if (param < 0) {
        xx = x1
        yy = y1
      } else if (param > 1) {
        xx = x2
        yy = y2
      } else {
        xx = x1 + param * C
        yy = y1 + param * D
      }
      const dx = px - xx
      const dy = py - yy
      return Math.sqrt(dx * dx + dy * dy)
    }

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left - offset.x) / scale
      const y = (e.clientY - rect.top - offset.y) / scale
      
      // Автоматическое начало drag при движении мыши после клика на объект (как в Planner5D)
      if (!isDragging && !spacePressed && !isPanning && selectedObject && mouseDownPos && e.buttons === 1) {
        const moveDistance = Math.sqrt(
          Math.pow(e.clientX - mouseDownPos.x, 2) + Math.pow(e.clientY - mouseDownPos.y, 2)
        )
        // Начинаем drag если мышь переместилась больше чем на 5px
        if (moveDistance > 5) {
          setDraggedObject(selectedObject)
          setIsDragging(true)
          if ('x1' in selectedObject) {
            // Для стены
            const wall = selectedObject as Wall
            const centerX = (wall.x1 + wall.x2) / 2
            const centerY = (wall.y1 + wall.y2) / 2
            setDragStart({ x: x - centerX, y: y - centerY })
          } else {
            // Для объекта или комнаты
            const obj = selectedObject as PlanObject | Room
            setDragStart({ x: x - obj.x, y: y - obj.y })
          }
        }
      }

      // Режим редактирования - перетаскивание конца стены для соединения
      if (cursorMode === 'edit' && isDragging && wallEndBeingDragged && !settings.lockWalls) {
        const wall = floorPlan.walls.find(w => w.id === wallEndBeingDragged.wallId)
        if (!wall) return
        
        // Привязываем к большим узлам сетки (каждые 5 клеток)
        let snappedX = snapToLargeGrid(x)
        let snappedY = snapToLargeGrid(y)
        
        // Ищем ближайшую точку соединения с другой стеной
        let connectedPoint: { x: number; y: number; wallId: string } | null = null
        const snapThreshold = 20
        
        for (const otherWall of floorPlan.walls) {
          if (otherWall.id === wall.id) continue
          
          // Проверяем начало другой стены
          const distToStart = Math.sqrt(Math.pow(snappedX - otherWall.x1, 2) + Math.pow(snappedY - otherWall.y1, 2))
          if (distToStart < snapThreshold) {
            connectedPoint = { x: otherWall.x1, y: otherWall.y1, wallId: otherWall.id }
            snappedX = otherWall.x1
            snappedY = otherWall.y1
            break
          }
          
          // Проверяем конец другой стены
          const distToEnd = Math.sqrt(Math.pow(snappedX - otherWall.x2, 2) + Math.pow(snappedY - otherWall.y2, 2))
          if (distToEnd < snapThreshold) {
            connectedPoint = { x: otherWall.x2, y: otherWall.y2, wallId: otherWall.id }
            snappedX = otherWall.x2
            snappedY = otherWall.y2
            break
          }
        }
        
        // Обновляем стену (оптимизированно, без множественных обновлений)
        setFloorPlan((prev) => {
          // Сначала находим все стены, которые нужно обновить
          const wallsToUpdate = new Map<string, { x1?: number; y1?: number; x2?: number; y2?: number }>()
          
          // Обновляем перетаскиваемую стену
          if (wallEndBeingDragged.end === 'start') {
            wallsToUpdate.set(wall.id, { x1: snappedX, y1: snappedY })
          } else {
            wallsToUpdate.set(wall.id, { x2: snappedX, y2: snappedY })
          }
          
          // Обновляем соединенные стены
          const connectedToThis = connectedWalls.get(wall.id)
          if (connectedToThis) {
            const wallPoint = wallEndBeingDragged.end === 'start' 
              ? { x: wall.x1, y: wall.y1 } 
              : { x: wall.x2, y: wall.y2 }
            
            connectedToThis.forEach((connectedWallId) => {
              const connectedWall = prev.walls.find(w => w.id === connectedWallId)
              if (connectedWall) {
                const distToStart = Math.sqrt(Math.pow(wallPoint.x - connectedWall.x1, 2) + Math.pow(wallPoint.y - connectedWall.y1, 2))
                const distToEnd = Math.sqrt(Math.pow(wallPoint.x - connectedWall.x2, 2) + Math.pow(wallPoint.y - connectedWall.y2, 2))
                
                if (distToStart < 5) {
                  wallsToUpdate.set(connectedWallId, { x1: snappedX, y1: snappedY })
                } else if (distToEnd < 5) {
                  wallsToUpdate.set(connectedWallId, { x2: snappedX, y2: snappedY })
                }
              }
            })
          }
          
          // Обновляем соединения, если есть новая точка соединения
          if (connectedPoint) {
            const cp = connectedPoint // Сохраняем в локальную переменную для TypeScript
            setConnectedWalls((prevConnected) => {
              const newConnected = new Map(prevConnected)
              if (!newConnected.has(wall.id)) {
                newConnected.set(wall.id, new Set())
              }
              if (!newConnected.has(cp.wallId)) {
                newConnected.set(cp.wallId, new Set())
              }
              newConnected.get(wall.id)!.add(cp.wallId)
              newConnected.get(cp.wallId)!.add(wall.id)
              return newConnected
            })
          }
          
          // Применяем все обновления за один раз
          const updatedWalls = prev.walls.map((w) => {
            const update = wallsToUpdate.get(w.id)
            if (update) {
              return { ...w, ...update }
            }
            return w
          })
          
          return { ...prev, walls: updatedWalls }
        })
        
        // Обновляем selectedObject
        setSelectedObject((prev) => {
          if (prev && 'x1' in prev && prev.id === wall.id) {
            const newWall = { ...wall }
            if (wallEndBeingDragged.end === 'start') {
              newWall.x1 = snappedX
              newWall.y1 = snappedY
            } else {
              newWall.x2 = snappedX
              newWall.y2 = snappedY
            }
            return newWall
          }
          return prev
        })
        
        return
      }

      // Режим редактирования - вращение объекта (полностью оптимизированно)
      if (isDragging && editHandle === 'rotate' && selectedObject && 'width' in selectedObject && !('x1' in selectedObject) && 'name' in selectedObject) {
        const obj = selectedObject as PlanObject
        const centerX = obj.x + obj.width / 2
        const centerY = obj.y + obj.height / 2
        
        const angle = Math.atan2(y - centerY, x - centerX)
        let rotation = (angle * 180) / Math.PI
        
        // Нормализуем угол от 0 до 360
        if (rotation < 0) rotation += 360
        
        // Округляем до ближайших 5 градусов для плавности (вместо 15)
        rotation = Math.round(rotation / 5) * 5
        
        // Оптимизация: обновляем только если угол изменился значительно
        const currentRotation = obj.rotation || 0
        if (Math.abs(currentRotation - rotation) < 5) {
          return // Угол не изменился достаточно, не обновляем
        }
        
        const updated = { ...obj, rotation: rotation } as PlanObject
        
        // КРИТИЧЕСКАЯ ОПТИМИЗАЦИЯ: отменяем предыдущий запрос и создаем новый
        if (rotationUpdateRef.current !== null) {
          cancelAnimationFrame(rotationUpdateRef.current)
        }
        
        // Обновляем selectedObject сразу для визуального отклика, но floorPlan через RAF
        setSelectedObject(updated)
        
        rotationUpdateRef.current = requestAnimationFrame(() => {
          setFloorPlan((prev) => ({
            ...prev,
            objects: prev.objects.map((o) => (o.id === obj.id ? updated : o)),
          }))
          rotationUpdateRef.current = null
        })
        
        // Вращение обрабатывается через rotationUpdateRef
        return
      }

      // Режим редактирования - изменение размера
      if (isDragging && editHandle && selectedObject && 'width' in selectedObject && !('x1' in selectedObject)) {
        const obj = selectedObject as PlanObject | Room
        const snappedX = snapToGrid(x)
        const snappedY = snapToGrid(y)
        
        let newX = obj.x
        let newY = obj.y
        let newWidth = obj.width
        let newHeight = obj.height

        if (editHandle.includes('n')) {
          const deltaY = obj.y - snappedY
          newY = snappedY
          newHeight = obj.height + deltaY
        }
        if (editHandle.includes('s')) {
          newHeight = snappedY - obj.y
        }
        if (editHandle.includes('w')) {
          const deltaX = obj.x - snappedX
          newX = snappedX
          newWidth = obj.width + deltaX
        }
        if (editHandle.includes('e')) {
          newWidth = snappedX - obj.x
        }

        if (newWidth > 10 && newHeight > 10) {
          if ('name' in obj) {
            // Объект
            const updated = { ...obj, x: newX, y: newY, width: newWidth, height: newHeight } as PlanObject
            setFloorPlan((prev) => ({
              ...prev,
              objects: prev.objects.map((o) => (o.id === obj.id ? updated : o)),
            }))
            setSelectedObject(updated)
          } else if ('type' in obj && 'width' in obj && !('name' in obj)) {
            // Комната
            const roomObj = obj as Room
            const updated: Room = { ...roomObj, x: newX, y: newY, width: newWidth, height: newHeight }
            setFloorPlan((prev) => ({
              ...prev,
              rooms: prev.rooms.map((r) => (r.id === roomObj.id ? updated : r)),
            }))
            setSelectedObject(updated)
          }
        }
        return
      }

      // Режим переноса - перемещение объекта (drag & drop)
      // НЕ перемещаем если панорамируем через Space
      if (isDragging && draggedObject && dragStart && !editHandle && !wallEndBeingDragged && cursorMode !== 'create' && !isPanning && !spacePressed) {
        if ('x1' in draggedObject) {
          // Перемещение стены с растягиванием соединенных стен
          const wall = draggedObject as Wall
          const centerX = (wall.x1 + wall.x2) / 2
          const centerY = (wall.y1 + wall.y2) / 2
          const dx = x - centerX - dragStart.x
          const dy = y - centerY - dragStart.y
          // Привязываем к большим узлам сетки
          const snappedDx = snapToLargeGrid(dx)
          const snappedDy = snapToLargeGrid(dy)
          
          // Находим все стены, соединенные с этой стеной
          const connectedWallsSet = connectedWalls.get(wall.id) || new Set<string>()
          const wallsToUpdate = new Map<string, Partial<Wall>>()
          
          // Обновляем текущую стену
          wallsToUpdate.set(wall.id, {
            x1: wall.x1 + snappedDx,
            y1: wall.y1 + snappedDy,
            x2: wall.x2 + snappedDx,
            y2: wall.y2 + snappedDy,
          })
          
          // Обновляем соединенные стены - растягиваем их концы
          connectedWallsSet.forEach((connectedWallId) => {
            const connectedWall = floorPlan.walls.find(w => w.id === connectedWallId)
            if (!connectedWall) return
            
            // Проверяем, какой конец соединен
            const distToStart1 = Math.sqrt(Math.pow(wall.x1 - connectedWall.x1, 2) + Math.pow(wall.y1 - connectedWall.y1, 2))
            const distToEnd1 = Math.sqrt(Math.pow(wall.x1 - connectedWall.x2, 2) + Math.pow(wall.y1 - connectedWall.y2, 2))
            const distToStart2 = Math.sqrt(Math.pow(wall.x2 - connectedWall.x1, 2) + Math.pow(wall.y2 - connectedWall.y1, 2))
            const distToEnd2 = Math.sqrt(Math.pow(wall.x2 - connectedWall.x2, 2) + Math.pow(wall.y2 - connectedWall.y2, 2))
            
            const threshold = 5 // Порог соединения
            
            if (distToStart1 < threshold) {
              // Начало текущей стены соединено с началом другой
              wallsToUpdate.set(connectedWallId, {
                x1: connectedWall.x1 + snappedDx,
                y1: connectedWall.y1 + snappedDy,
              })
            } else if (distToEnd1 < threshold) {
              // Начало текущей стены соединено с концом другой
              wallsToUpdate.set(connectedWallId, {
                x2: connectedWall.x2 + snappedDx,
                y2: connectedWall.y2 + snappedDy,
              })
            } else if (distToStart2 < threshold) {
              // Конец текущей стены соединен с началом другой
              wallsToUpdate.set(connectedWallId, {
                x1: connectedWall.x1 + snappedDx,
                y1: connectedWall.y1 + snappedDy,
              })
            } else if (distToEnd2 < threshold) {
              // Конец текущей стены соединен с концом другой
              wallsToUpdate.set(connectedWallId, {
                x2: connectedWall.x2 + snappedDx,
                y2: connectedWall.y2 + snappedDy,
              })
            }
          })
          
          // Применяем все обновления
          setFloorPlan((prev) => ({
            ...prev,
            walls: prev.walls.map((w) => {
              const updates = wallsToUpdate.get(w.id)
              if (updates) {
                return { ...w, ...updates } as Wall
              }
              return w
            }),
          }))
          
          const updated = { ...wall, ...wallsToUpdate.get(wall.id) } as Wall
          setSelectedObject(updated)
          setDraggedObject(updated)
        } else if ('width' in draggedObject) {
          if ('name' in draggedObject) {
            // Перемещение объекта
            const obj = draggedObject as PlanObject
            const dx = x - obj.x - dragStart.x
            const dy = y - obj.y - dragStart.y
            let newX = snapToGrid(obj.x + dx)
            let newY = snapToGrid(obj.y + dy)
            
            // Если это окно или дверь, прилипаем к стене
            if (obj.name === 'Окно' || obj.name === 'Дверь') {
              const centerX = newX + obj.width / 2
              const centerY = newY + obj.height / 2
              
              // Ищем ближайшую стену
              let nearestWall: Wall | null = null
              let nearestDist = Infinity
              let nearestPoint: { x: number; y: number } | null = null
              let nearestT = 0 // Параметр позиции на стене (0-1)
              
              for (const wall of floorPlan.walls) {
                const dist = distanceToLineSegment(centerX, centerY, wall.x1, wall.y1, wall.x2, wall.y2)
                // Увеличиваем порог прилипания до 80px для лучшего UX
                if (dist < nearestDist && dist < 80) {
                  nearestDist = dist
                  nearestWall = wall
                  
                  // Вычисляем ближайшую точку на стене
                  const dx = wall.x2 - wall.x1
                  const dy = wall.y2 - wall.y1
                  const length = Math.sqrt(dx * dx + dy * dy)
                  if (length > 0) {
                    nearestT = Math.max(0, Math.min(1, ((centerX - wall.x1) * dx + (centerY - wall.y1) * dy) / (length * length)))
                    nearestPoint = {
                      x: wall.x1 + nearestT * dx,
                      y: wall.y1 + nearestT * dy,
                    }
                  }
                }
              }
              
              // Если нашли ближайшую стену, прилипаем к ней
              if (nearestWall && nearestPoint) {
                // Вычисляем направление стены (единичный вектор)
                const wallDx = nearestWall.x2 - nearestWall.x1
                const wallDy = nearestWall.y2 - nearestWall.y1
                const wallLength = Math.sqrt(wallDx * wallDx + wallDy * wallDy)
                
                if (wallLength > 0) {
                  const wallDirX = wallDx / wallLength
                  const wallDirY = wallDy / wallLength
                  
                  // Вычисляем угол стены в градусах
                  // atan2 возвращает угол от -180° до 180°
                  const wallAngleRad = Math.atan2(wallDy, wallDx)
                  const wallAngleDeg = wallAngleRad * (180 / Math.PI)
                  
                  // Нормализуем угол в диапазон [0, 360)
                  let normalizedWallAngle = ((wallAngleDeg % 360) + 360) % 360
                  
                  // Определяем ориентацию стены
                  // Горизонтальная: угол близок к 0° или 180° (±45°)
                  // Вертикальная: угол близок к 90° или 270° (±45°)
                  const isHorizontal = (normalizedWallAngle < 45 || normalizedWallAngle > 315) || 
                                      (normalizedWallAngle > 135 && normalizedWallAngle < 225)
                  const isVertical = (normalizedWallAngle > 45 && normalizedWallAngle < 135) || 
                                     (normalizedWallAngle > 225 && normalizedWallAngle < 315)
                  
                  // Автоматически поворачиваем дверь/окно в соответствии с ориентацией стены
                  let rotationY = 0
                  if (isHorizontal) {
                    // Горизонтальная стена - дверь/окно горизонтально
                    // Стена слева направо (0°): дверь 0°
                    // Стена справа налево (180°): дверь 180°
                    if (normalizedWallAngle < 45 || normalizedWallAngle > 315) {
                      rotationY = 0 // Стена идет слева направо
                    } else {
                      rotationY = 180 // Стена идет справа налево
                    }
                  } else if (isVertical) {
                    // Вертикальная стена - дверь/окно вертикально
                    // Стена снизу вверх (90°): дверь 90°
                    // Стена сверху вниз (270°): дверь 270°
                    if (normalizedWallAngle > 45 && normalizedWallAngle < 135) {
                      rotationY = 90 // Стена идет снизу вверх
                    } else {
                      rotationY = 270 // Стена идет сверху вниз
                    }
                  } else {
                    // Наклонная стена - используем угол стены напрямую
                    rotationY = normalizedWallAngle
                  }
                  
                  // Для двери/окна: width - размер вдоль стены, height - размер перпендикулярно стене
                  // Убеждаемся, что width > height (длинная сторона параллельна стене)
                  let doorWidth = obj.width
                  let doorHeight = obj.height
                  
                  // Если height > width, меняем местами (чтобы длинная сторона была width)
                  if (doorHeight > doorWidth) {
                    const temp = doorWidth
                    doorWidth = doorHeight
                    doorHeight = temp
                  }
                  
                  // Ограничиваем позицию, чтобы дверь/окно не выходили за границы стены
                  const objLength = doorWidth // Длина объекта вдоль стены
                  const minT = (objLength / 2) / wallLength
                  const maxT = 1 - (objLength / 2) / wallLength
                  const clampedT = Math.max(minT, Math.min(maxT, nearestT))
                  
                  // Пересчитываем точку прилипания с учетом ограничений
                  // Это будет центр стены, к которому прилипает центр двери
                  const wallCenterPoint = {
                    x: nearestWall.x1 + clampedT * wallDx,
                    y: nearestWall.y1 + clampedT * wallDy,
                  }
                  
                  // Позиционируем дверь/окно так, чтобы ЦЕНТР двери/окна совпадал с центром стены
                  // Центр двери/окна: (newX + doorWidth/2, newY + doorHeight/2)
                  // Должен совпадать с wallCenterPoint
                  newX = wallCenterPoint.x - doorWidth / 2
                  newY = wallCenterPoint.y - doorHeight / 2
                  
                  // Сохраняем информацию о прилипании для отображения размеров
                  ;(obj as any)._snappedToWall = { 
                    wall: nearestWall, 
                    point: wallCenterPoint, 
                    distance: nearestDist, 
                    t: clampedT 
                  }
                  
                  // Обновляем объект с новой позицией, размерами и поворотом
                  const updated: PlanObject = {
                    ...obj,
                    x: newX,
                    y: newY,
                    width: doorWidth, // Длинная сторона вдоль стены
                    height: doorHeight, // Короткая сторона перпендикулярно стене
                    rotationY: rotationY,
                  }
                  setFloorPlan((prev) => ({
                    ...prev,
                    objects: prev.objects.map((o) => (o.id === obj.id ? updated : o)),
                  }))
                  setSelectedObject(updated)
                  setDraggedObject(updated)
                  return // Выходим, так как уже обновили объект
                }
              } else {
                // Убираем информацию о прилипании и сбрасываем поворот, если объект не прилип к стене
                delete (obj as any)._snappedToWall
              }
            }
            
            // Обновляем объект без изменения поворота (если не дверь/окно или не прилип к стене)
            const updated: PlanObject = {
              ...obj,
              x: newX,
              y: newY,
            }
            setFloorPlan((prev) => ({
              ...prev,
              objects: prev.objects.map((o) => (o.id === obj.id ? updated : o)),
            }))
            setSelectedObject(updated)
            setDraggedObject(updated)
          } else {
            // Перемещение комнаты
            const room = draggedObject as Room
            const dx = x - room.x - dragStart.x
            const dy = y - room.y - dragStart.y
            const updated: Room = {
              ...room,
              x: snapToGrid(room.x + dx),
              y: snapToGrid(room.y + dy),
            }
            setFloorPlan((prev) => ({
              ...prev,
              rooms: prev.rooms.map((r) => (r.id === room.id ? updated : r)),
            }))
            setSelectedObject(updated)
            setDraggedObject(updated)
          }
        }
        return
      }

      // Обновление предпросмотра линии при рисовании стены
      if (isDrawing && startPoint && cursorMode === 'create' && tool === 'wall') {
        const snappedX = snapToGrid(x)
        const snappedY = snapToGrid(y)
        
        // Обновляем позицию мыши для предпросмотра
        mouseMoveRef.current = { x: snappedX, y: snappedY }
        
        // Запрашиваем перерисовку для обновления предпросмотра
        if (drawAnimationFrameRef.current === null) {
          drawAnimationFrameRef.current = requestAnimationFrame(() => {
            draw()
            drawAnimationFrameRef.current = null
          })
        }
      }
    }

    const handleMouseUp = (e: MouseEvent) => {
      // Режим редактирования - отпускаем маркер
      if (isDragging && (editHandle || wallEndBeingDragged) && !(wallEndBeingDragged && settings.lockWalls)) {
        setIsDragging(false)
        setEditHandle(null)
        setWallEndBeingDragged(null)
        setDragStart(null)
        setMouseDownPos(null)
        return
      }
      
      // Режим переноса - отпускаем объект
      if (isDragging && draggedObject && !editHandle && !wallEndBeingDragged) {
        setIsDragging(false)
        setDragStart(null)
        setDraggedObject(null)
        setMouseDownPos(null)
        // Не снимаем выделение после переноса - оставляем объект выбранным
        return
      }
      
      // Сбрасываем позицию клика
      setMouseDownPos(null)

      // Режим создания стены
      if (isDrawing && startPoint && cursorMode === 'create' && tool === 'wall') {
        const rect = canvas.getBoundingClientRect()
        const x = (e.clientX - rect.left - offset.x) / scale
        const y = (e.clientY - rect.top - offset.y) / scale
        
        // Сначала привязка к большим узлам сетки (каждые 5 клеток)
        let snappedX = snapToLargeGrid(x)
        let snappedY = snapToLargeGrid(y)
        
        // Затем магнитное соединение к концам предыдущих стен
        const snapPoint = findNearestWallSnapPoint(snappedX, snappedY, floorPlan.walls, 30)
        if (snapPoint) {
          snappedX = snapPoint.x
          snappedY = snapPoint.y
        }
        
        // Если есть последняя стена, начинаем новую от её конца
        let wallStartX = startPoint.x
        let wallStartY = startPoint.y
        if (lastWallEnd) {
          const distToLastEnd = Math.sqrt(
            Math.pow(startPoint.x - lastWallEnd.x, 2) + Math.pow(startPoint.y - lastWallEnd.y, 2)
          )
          if (distToLastEnd < 30) {
            wallStartX = lastWallEnd.x
            wallStartY = lastWallEnd.y
          }
        }

        // Проверяем, что стена имеет минимальную длину
        const wallLength = Math.sqrt(
          Math.pow(snappedX - wallStartX, 2) + Math.pow(snappedY - wallStartY, 2)
        )
        if (wallLength < 10) {
          // Слишком короткая стена, не добавляем
          setIsDrawing(false)
          setStartPoint(null)
          return
        }

        const newWall: Wall = {
          id: `wall_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, // Уникальный ID
          x1: wallStartX,
          y1: wallStartY,
          x2: snappedX,
          y2: snappedY,
          thickness: mmToPx(200), // Толщина стены 20см (200мм) в пикселях
        }
        
        // Проверяем на дублирование перед добавлением (оптимизированно)
        setFloorPlan((prev) => {
          // Проверяем, нет ли уже такой стены (более строгая проверка)
          const isDuplicate = prev.walls.some(w => {
            const dist1 = Math.sqrt(Math.pow(w.x1 - newWall.x1, 2) + Math.pow(w.y1 - newWall.y1, 2))
            const dist2 = Math.sqrt(Math.pow(w.x2 - newWall.x2, 2) + Math.pow(w.y2 - newWall.y2, 2))
            const dist3 = Math.sqrt(Math.pow(w.x1 - newWall.x2, 2) + Math.pow(w.y1 - newWall.y2, 2))
            const dist4 = Math.sqrt(Math.pow(w.x2 - newWall.x1, 2) + Math.pow(w.y2 - newWall.y1, 2))
            // Проверяем, не является ли новая стена дубликатом (в любом направлении)
            return (dist1 < 5 && dist2 < 5) || (dist3 < 5 && dist4 < 5)
          })
          
          if (isDuplicate) {
            return prev // Не добавляем дубликат
          }
          
          // Добавляем стену только если это не дубликат
          return {
            ...prev,
            walls: [...prev.walls, newWall],
          }
        })
        
        // Сохраняем конец новой стены для следующей
        setLastWallEnd({ x: snappedX, y: snappedY })
        
        // Автоматически открываем боковое меню для редактирования стены
        setTimeout(() => {
          setSelectedObject(newWall)
          // Не открываем SidePanel автоматически
        }, 100)
      }

      // Сброс всех флагов
      setIsDrawing(false)
      setStartPoint(null)
      setIsDragging(false)
      setDragStart(null)
      setDraggedObject(null)
      setIsMoving(false)
      setEditHandle(null)
    }

    // Обработка клавиатуры
    const handleKeyDown = (e: KeyboardEvent) => {
      // Space для панорамирования (как в Planner5D)
      if (e.key === ' ' || e.code === 'Space') {
        if (!e.repeat) {
          e.preventDefault()
          setSpacePressed(true)
          if (!isDragging && !draggedObject) {
            canvas.style.cursor = 'grab'
          }
        }
        return
      }
      
      // Удаление объекта
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedObject && !showSidePanel) {
          if ('x1' in selectedObject) {
            // Удаление стены
            setFloorPlan((prev) => ({
              ...prev,
              walls: prev.walls.filter((w) => w.id !== selectedObject.id),
            }))
          } else if ('type' in selectedObject && 'width' in selectedObject) {
            // Удаление объекта (комнаты нельзя удалять)
            if ('name' in selectedObject) {
              const obj = selectedObject as PlanObject
              setFloorPlan((prev) => ({
                ...prev,
                objects: prev.objects.filter((o) => o.id !== obj.id),
              }))
              setSelectedObject(null)
              setShowSidePanel(false)
            } else {
              // Комнаты нельзя удалять - они создаются автоматически из замкнутых контуров
              // Просто игнорируем нажатие Delete для комнат
            }
          } else {
            setSelectedObject(null)
            setShowSidePanel(false)
          }
        }
      }

      // Перемещение объекта стрелками
      if (selectedObject && !('x1' in selectedObject) && 'x' in selectedObject) {
        const step = snapToGridEnabled ? gridSize : 5
        let newX = (selectedObject as PlanObject | Room).x
        let newY = (selectedObject as PlanObject | Room).y
        
        if (e.key === 'ArrowLeft') {
          newX -= step
          e.preventDefault()
        } else if (e.key === 'ArrowRight') {
          newX += step
          e.preventDefault()
        } else if (e.key === 'ArrowUp') {
          newY -= step
          e.preventDefault()
        } else if (e.key === 'ArrowDown') {
          newY += step
          e.preventDefault()
        }
        
        if (newX !== (selectedObject as PlanObject | Room).x || newY !== (selectedObject as PlanObject | Room).y) {
          if ('name' in selectedObject) {
            const obj = selectedObject as PlanObject
            const updated = { ...obj, x: snapToGrid(newX), y: snapToGrid(newY) }
            setFloorPlan((prev) => ({
              ...prev,
              objects: prev.objects.map((o) => (o.id === obj.id ? updated : o)),
            }))
            setSelectedObject(updated)
          } else {
            const room = selectedObject as Room
            const updated = { ...room, x: snapToGrid(newX), y: snapToGrid(newY) }
            setFloorPlan((prev) => ({
              ...prev,
              rooms: prev.rooms.map((r) => (r.id === room.id ? updated : r)),
            }))
            setSelectedObject(updated)
          }
        }
      }
      
      // Enter для подтверждения
      if (e.key === 'Enter' && showSidePanel) {
        // Логика подтверждения уже в SidePanel
      }
      
      // Escape для отмены
      if (e.key === 'Escape') {
        setSelectedObject(null)
        setShowSidePanel(false)
        setCursorMode('select')
        setTool('select')
        setShowSidePanel(false)
        setLastWallEnd(null)
      }
    }

    // Обработка колесика мыши для масштабирования
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top
      
      // Поддержка pan через тачпад (shift + wheel или горизонтальный скролл)
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        // Панорамирование
        setOffset({
          x: offset.x - e.deltaX * 0.5,
          y: offset.y - e.deltaY * 0.5,
        })
        return
      }
      
      // Плавное масштабирование (как в Planner5D)
      const zoomSpeed = 0.1
      const zoomFactor = 1 - (e.deltaY * zoomSpeed) / 100
      const newScale = Math.max(0.1, Math.min(5, scale * zoomFactor))
      
      // Масштабирование относительно позиции мыши
      const worldX = (mouseX - offset.x) / scale
      const worldY = (mouseY - offset.y) / scale
      
      setOffset({
        x: mouseX - worldX * newScale,
        y: mouseY - worldY * newScale,
      })
      setScale(newScale)
    }

    // Обработка панорамирования (зажатие средней кнопки или Space или правой кнопки или тачпад)
    const handlePanStart = (e: MouseEvent) => {
      // Панорамирование через Space (как в Planner5D)
      if (spacePressed && e.button === 0) {
        e.preventDefault()
        setIsPanning(true)
        setPanStart({ x: e.clientX, y: e.clientY })
        canvas.style.cursor = 'grabbing'
        return
      }
      
      // Пропускаем панорамирование если мы в режиме создания или редактирования или перетаскиваем объект
      if (cursorMode === 'create' || cursorMode === 'edit' || isDragging || draggedObject) return
      
      // Панорамирование: средняя кнопка, правая кнопка, или левая кнопка с зажатым Ctrl/Alt
      if (e.button === 1 || e.button === 2 || (e.button === 0 && (e.ctrlKey || e.metaKey || e.altKey))) {
        e.preventDefault()
        setIsPanning(true)
        setPanStart({ x: e.clientX, y: e.clientY })
        canvas.style.cursor = 'grabbing'
      }
    }

    const handlePanMove = (e: MouseEvent) => {
      // Панорамирование через Space + drag (как в Planner5D)
      if (spacePressed && e.buttons === 1 && !isDragging && !draggedObject && !editHandle && !wallEndBeingDragged) {
        if (!isPanning) {
          setIsPanning(true)
          setPanStart({ x: e.clientX, y: e.clientY })
          canvas.style.cursor = 'grabbing'
        }
      }
      
      if (isPanning && panStart) {
        const dx = e.clientX - panStart.x
        const dy = e.clientY - panStart.y
        setOffset({
          x: offset.x + dx,
          y: offset.y + dy,
        })
        setPanStart({ x: e.clientX, y: e.clientY })
      }
    }

    const handlePanEnd = () => {
      setIsPanning(false)
      setPanStart(null)
      // Восстанавливаем курсор
      if (cursorMode === 'select') {
        canvas.style.cursor = 'default'
      } else if (cursorMode === 'move') {
        canvas.style.cursor = 'move'
      } else if (cursorMode === 'create') {
        canvas.style.cursor = 'crosshair'
      }
    }
    
    // Обработка жестов тачпада (pinch-to-zoom, pan)
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        // Два пальца - начало pinch-to-zoom
        const touch1 = e.touches[0]
        const touch2 = e.touches[1]
        const distance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) + 
          Math.pow(touch2.clientY - touch1.clientY, 2)
        )
        // Сохраняем начальное расстояние для расчета масштаба
        ;(canvas as any)._touchDistance = distance
        ;(canvas as any)._touchCenter = {
          x: (touch1.clientX + touch2.clientX) / 2,
          y: (touch1.clientY + touch2.clientY) / 2,
        }
      } else if (e.touches.length === 1) {
        // Один палец - проверяем режим редактирования для соединения стен
        const touch = e.touches[0]
        const rect = canvas.getBoundingClientRect()
        const x = (touch.clientX - rect.left - offset.x) / scale
        const y = (touch.clientY - rect.top - offset.y) / scale
        
        // Режим редактирования - проверяем клик по концу стены
        if (cursorMode === 'edit' && selectedObject && 'x1' in selectedObject) {
          const wall = selectedObject as Wall
          const handleSize = 8 / scale
          
          // Проверяем клик по началу стены
          const distToStart = Math.sqrt(Math.pow(x - wall.x1, 2) + Math.pow(y - wall.y1, 2))
          if (distToStart < handleSize * 2) {
            setWallEndBeingDragged({ wallId: wall.id, end: 'start' })
            setIsDragging(true)
            setDragStart({ x, y })
            ;(canvas as any)._touchMode = 'wall-edit'
            return
          }
          
          // Проверяем клик по концу стены
          const distToEnd = Math.sqrt(Math.pow(x - wall.x2, 2) + Math.pow(y - wall.y2, 2))
          if (distToEnd < handleSize * 2) {
            setWallEndBeingDragged({ wallId: wall.id, end: 'end' })
            setIsDragging(true)
            setDragStart({ x, y })
            ;(canvas as any)._touchMode = 'wall-edit'
            return
          }
        }
        
        // Один палец - начало панорамирования
        setIsPanning(true)
        setPanStart({ x: touch.clientX, y: touch.clientY })
        ;(canvas as any)._touchMode = 'pan'
      }
    }
    
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault()
      
      if (e.touches.length === 2) {
        // Pinch-to-zoom
        const touch1 = e.touches[0]
        const touch2 = e.touches[1]
        const distance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) + 
          Math.pow(touch2.clientY - touch1.clientY, 2)
        )
        
        const initialDistance = (canvas as any)._touchDistance
        if (initialDistance) {
          const zoomFactor = distance / initialDistance
          const newScale = Math.max(0.1, Math.min(5, scale * zoomFactor))
          
          const center = (canvas as any)._touchCenter
          if (center) {
            const rect = canvas.getBoundingClientRect()
            const mouseX = center.x - rect.left
            const mouseY = center.y - rect.top
            
            const worldX = (mouseX - offset.x) / scale
            const worldY = (mouseY - offset.y) / scale
            
            setOffset({
              x: mouseX - worldX * newScale,
              y: mouseY - worldY * newScale,
            })
            setScale(newScale)
          }
          
          ;(canvas as any)._touchDistance = distance
        }
      } else if (e.touches.length === 1 && isPanning && panStart) {
        // Панорамирование одним пальцем
        const touch = e.touches[0]
        const dx = touch.clientX - panStart.x
        const dy = touch.clientY - panStart.y
        setOffset({
          x: offset.x + dx,
          y: offset.y + dy,
        })
        setPanStart({ x: touch.clientX, y: touch.clientY })
      }
    }
    
    const handleTouchEnd = () => {
      // Режим редактирования стены - отпускаем конец стены
      if ((canvas as any)._touchMode === 'wall-edit' && isDragging && wallEndBeingDragged) {
        setIsDragging(false)
        setWallEndBeingDragged(null)
        setDragStart(null)
      }
      
      setIsPanning(false)
      setPanStart(null)
      ;(canvas as any)._touchDistance = null
      ;(canvas as any)._touchCenter = null
      ;(canvas as any)._touchMode = null
    }

    // Объединенный обработчик mousedown
    const handleMouseDownCombined = (e: MouseEvent) => {
      handleMouseDown(e)
      handlePanStart(e)
    }
    
    // Объединенный обработчик mousemove
    const handleMouseMoveCombined = (e: MouseEvent) => {
      // Сначала обрабатываем pan (если Space зажат)
      if (spacePressed && e.buttons === 1 && !isDragging && !draggedObject && !editHandle && !wallEndBeingDragged) {
        handlePanMove(e)
        return
      }
      handleMouseMove(e)
      if (!spacePressed) {
        handlePanMove(e)
      }
    }
    
    // Объединенный обработчик mouseup
    const handleMouseUpCombined = (e: MouseEvent) => {
      handleMouseUp(e)
      handlePanEnd()
    }

    canvas.addEventListener('mousedown', handleMouseDownCombined)
    canvas.addEventListener('mousemove', handleMouseMoveCombined)
    canvas.addEventListener('mouseup', handleMouseUpCombined)
    canvas.addEventListener('wheel', handleWheel, { passive: false })
    canvas.addEventListener('mouseleave', handlePanEnd)
    canvas.addEventListener('contextmenu', (e) => e.preventDefault()) // Отключаем контекстное меню для правой кнопки
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false })
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false })
    canvas.addEventListener('touchend', handleTouchEnd)
    canvas.addEventListener('touchcancel', handleTouchEnd)
    
    const handleKeyUp = (e: KeyboardEvent) => {
      // Отпускаем Space
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        setSpacePressed(false)
        setIsPanning(false)
        setPanStart(null)
        if (cursorMode === 'select' && !isDragging) {
          canvas.style.cursor = 'default'
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    // Оптимизация: вызываем draw() только если действительно нужно перерисовать
    // Используем requestAnimationFrame для батчинга обновлений
    if (drawAnimationFrameRef.current === null) {
      drawAnimationFrameRef.current = requestAnimationFrame(() => {
        draw()
        drawAnimationFrameRef.current = null
      })
    }

    return () => {
      // Отменяем анимацию при размонтировании
      if (drawAnimationFrameRef.current !== null) {
        cancelAnimationFrame(drawAnimationFrameRef.current)
      }
      if (rotationUpdateRef.current !== null) {
        cancelAnimationFrame(rotationUpdateRef.current)
      }
      
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      canvas.removeEventListener('mousedown', handleMouseDownCombined)
      canvas.removeEventListener('mousemove', handleMouseMoveCombined)
      canvas.removeEventListener('mouseup', handleMouseUpCombined)
      canvas.removeEventListener('wheel', handleWheel)
      canvas.removeEventListener('mouseleave', handlePanEnd)
      canvas.removeEventListener('touchstart', handleTouchStart)
      canvas.removeEventListener('touchmove', handleTouchMove)
      canvas.removeEventListener('touchend', handleTouchEnd)
      canvas.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [
    mode,
    settings.background,
    settings.showDimensions,
    settings.showRoomAreas,
    settings.showObjects,
    floorPlan,
    tool,
    isDrawing,
    startPoint,
    scale,
    offset,
    showWindowDesigner,
    showDoorDesigner,
    handleAddWindow,
    handleAddDoor,
    snapToGrid,
    snapToLargeGrid,
    cursorMode,
    selectedObject,
    isDragging,
    draggedObject,
    editHandle,
    mmToPx,
    snapToGridEnabled,
    gridSize,
    lastWallEnd,
    isPanning,
    panStart,
    wallEndBeingDragged,
    connectedWalls,
    spacePressed,
    mouseDownPos
  ])

  // Если режим 3D, показываем 3D вид
  if (mode === '3d') {
    return (
      <>
        <View3D 
          floorPlan={floorPlan}
          selectedObject={selectedObject3D ? floorPlan.objects.find(o => o.id === selectedObject3D.id) || null : null}
          onObjectClick={(obj) => {
            // Переключаем выбор объекта
            if (selectedObject3D && selectedObject3D.id === obj.id) {
              setSelectedObject3D(null)
            } else {
              setSelectedObject3D(obj)
            }
          }}
          onObjectUpdate={(objId, updates) => {
            setFloorPlan((prev) => ({
              ...prev,
              objects: prev.objects.map((o) => 
                o.id === objId ? { ...o, ...updates } : o
              ),
            }))
            // Обновляем selectedObject3D если это тот же объект
            if (selectedObject3D && selectedObject3D.id === objId) {
              const updatedObj = floorPlan.objects.find(o => o.id === objId)
              if (updatedObj) {
                setSelectedObject3D({ ...updatedObj, ...updates } as PlanObject)
              }
            }
          }}
        />
      </>
    )
  }

  return (
    <div className="canvas-editor-wrapper">
      <canvas ref={canvasRef} className="canvas-editor" />
      
      {/* Боковое меню слева */}
      <SidebarMenu
        onToolSelect={(toolName) => {
          if (toolName === 'wall' || toolName === 'room' || toolName === 'door' || toolName === 'window' || toolName === 'furniture') {
            setTool(toolName as Tool)
            setCursorMode('create')
          }
        }}
        onShowRoomShapeSelector={() => setShowRoomShapeSelector(true)}
        onShowDoorDesigner={() => setShowDoorDesigner(true)}
        onShowWindowDesigner={() => setShowWindowDesigner(true)}
        onShowFurnitureSelector={() => setShowFurnitureSelector(true)}
        onShowSTLSelector={() => setShowSTLSelector(true)}
        selectedRoom={selectedObject && 'type' in selectedObject && typeof (selectedObject as Room).type === 'string' && !('name' in selectedObject && (selectedObject as PlanObject).name) ? (selectedObject as Room) : null}
        selectedWall={selectedObject && 'x1' in selectedObject ? (selectedObject as Wall) : null}
        onMaterialSelect={(material) => {
          if (material.type === 'floor' && selectedObject && 'type' in selectedObject && typeof (selectedObject as Room).type === 'string') {
            const room = selectedObject as Room
            handleObjectUpdate({
              ...room,
              floorMaterial: material.material as any,
            })
          } else if (material.type === 'wall' && selectedObject && 'type' in selectedObject && typeof (selectedObject as Room).type === 'string') {
            const room = selectedObject as Room
            handleObjectUpdate({
              ...room,
              wallTexture: material.material as any,
            })
          }
        }}
      />

      <div className="canvas-controls">
      </div>

      {showRoomShapeSelector && (
        <RoomShapeSelector
          onSelect={handleRoomShapeSelect}
          onClose={() => setShowRoomShapeSelector(false)}
        />
      )}

      {showRoomCreator && (
        <RoomCreator
          onRoomCreate={handleRoomCreate}
          onClose={() => setShowRoomCreator(false)}
        />
      )}

      {showWindowDesigner && (
        <WindowDesigner
          onAdd={handleAddWindow}
          onClose={() => setShowWindowDesigner(false)}
        />
      )}

      {showDoorDesigner && (
        <DoorDesigner
          onAdd={handleAddDoor}
          onClose={() => setShowDoorDesigner(false)}
        />
      )}

      {/* Меню взаимодействия с объектом (показывается при выборе объекта) */}
      {selectedObject && cursorMode !== 'create' && 'width' in selectedObject && 'name' in selectedObject && !('x1' in selectedObject) && (
        <ObjectInteractionMenu
          object={selectedObject as PlanObject}
          scale={scale}
          offset={offset}
          onAction={(action) => {
            const obj = selectedObject as PlanObject
            switch (action) {
              case 'delete':
                handleDeleteObject()
                break
              case 'duplicate':
                const newObj: PlanObject = {
                  ...obj,
                  id: `${obj.type}_${Date.now()}`,
                  x: obj.x + 50,
                  y: obj.y + 50,
                }
                setFloorPlan((prev) => ({
                  ...prev,
                  objects: [...prev.objects, newObj],
                }))
                setSelectedObject(newObj)
                break
              case 'rotate':
                // Поворот объекта на 90 градусов
                const rotatedObj: PlanObject = {
                  ...obj,
                  rotation: ((obj.rotation || 0) + 90) % 360,
                }
                handleObjectUpdate(rotatedObj)
                break
              case 'flip-horizontal':
                // Отразить по горизонтали (меняем ширину и высоту местами)
                const flippedH: PlanObject = {
                  ...obj,
                  width: obj.height,
                  height: obj.width,
                }
                handleObjectUpdate(flippedH)
                break
              case 'flip-vertical':
                // Отразить по вертикали
                const flippedV: PlanObject = {
                  ...obj,
                  width: obj.height,
                  height: obj.width,
                }
                handleObjectUpdate(flippedV)
                break
              case 'center':
                // Центрировать объект (можно улучшить)
                break
              case 'favorite':
                // Добавить в избранное (можно сохранить в localStorage)
                break
              case 'color':
                // Изменить цвет (можно открыть палитру)
                break
              case 'edit':
                // Открыть детальное редактирование в SidePanel
                setShowSidePanel(true)
                break
            }
          }}
          onClose={() => {
            // Меню закрывается при снятии выделения
          }}
        />
      )}

      {showSidePanel && selectedObject && (
        <SidePanel
          selectedObject={selectedObject}
          onUpdate={handleObjectUpdate}
          onClose={() => {
            setShowSidePanel(false)
            // Не снимаем выделение при закрытии панели
          }}
          onDelete={handleDeleteObject}
        />
      )}
      
      {/* Панель редактирования стены снизу (как на картинке) */}
      {selectedObject && 'x1' in selectedObject && !showSidePanel && (
        <div className="wall-edit-panel">
          <SidePanel
            selectedObject={selectedObject}
            onUpdate={handleObjectUpdate}
            onClose={() => {
              // Панель не закрывается автоматически
            }}
            onDelete={handleDeleteObject}
          />
        </div>
      )}
      
      {/* Кнопка с валиком для комнаты (показывается при выборе комнаты) */}
      {selectedObject && 'type' in selectedObject && typeof (selectedObject as Room).type === 'string' && !('name' in selectedObject && (selectedObject as PlanObject).name) && !showSidePanel && (
        <RoomStyleButton
          room={selectedObject as Room}
          scale={scale}
          offset={offset}
          onOpenMaterials={() => {
            setShowRoomMaterialsPanel(true)
          }}
        />
      )}
      
      {/* Панель материалов комнаты - открывается по клику на валик */}
      {showRoomMaterialsPanel && selectedObject && 'type' in selectedObject && typeof (selectedObject as Room).type === 'string' && !('name' in selectedObject && (selectedObject as PlanObject).name) && (
        <RoomMaterialsPanel
          room={selectedObject as Room}
          onUpdate={(updatedRoom) => {
            handleObjectUpdate(updatedRoom)
            setSelectedObject(updatedRoom)
          }}
          onClose={() => {
            setShowRoomMaterialsPanel(false)
          }}
        />
      )}

      {showSTLSelector && (
        <STLObjectSelector
          onAdd={handleAddSTLObject}
          onClose={() => setShowSTLSelector(false)}
        />
      )}

      {showFurnitureSelector && (
        <FurnitureSelector
          onSelect={(item) => {
            // Размещаем мебель в центре экрана или по последнему клику
            const centerX = canvasRef.current ? canvasRef.current.width / 2 : 400
            const centerY = canvasRef.current ? canvasRef.current.height / 2 : 300
            const x = (centerX - offset.x) / scale
            const y = (centerY - offset.y) / scale
            const snappedX = snapToGrid(x)
            const snappedY = snapToGrid(y)
            
            const newItem: PlanObject = {
              id: `furniture_${item.id}_${Date.now()}`,
              type: 'furniture',
              name: item.name,
              x: snappedX,
              y: snappedY,
              width: mmToPx(item.widthMm),
              height: mmToPx(item.heightMm),
            }
            setFloorPlan((prev) => ({
              ...prev,
              objects: [...prev.objects, newItem],
            }))
            setSelectedObject(newItem)
            setShowFurnitureSelector(false)
            // Не открываем SidePanel автоматически
          }}
          onClose={() => setShowFurnitureSelector(false)}
        />
      )}

      <NavigationButtons
        onZoomIn={() => {
          const canvas = canvasRef.current
          if (!canvas) return
          const centerX = canvas.width / 2
          const centerY = canvas.height / 2
          const worldX = (centerX - offset.x) / scale
          const worldY = (centerY - offset.y) / scale
          const newScale = Math.min(5, scale * 1.2)
          setOffset({
            x: centerX - worldX * newScale,
            y: centerY - worldY * newScale,
          })
          setScale(newScale)
        }}
        onZoomOut={() => {
          const canvas = canvasRef.current
          if (!canvas) return
          const centerX = canvas.width / 2
          const centerY = canvas.height / 2
          const worldX = (centerX - offset.x) / scale
          const worldY = (centerY - offset.y) / scale
          const newScale = Math.max(0.1, scale / 1.2)
          setOffset({
            x: centerX - worldX * newScale,
            y: centerY - worldY * newScale,
          })
          setScale(newScale)
        }}
        onCenter={() => {
          const canvas = canvasRef.current
          if (!canvas) return
          
          // Вычисляем границы плана
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
          
          if (floorPlan.walls && Array.isArray(floorPlan.walls)) {
            floorPlan.walls.forEach(wall => {
              minX = Math.min(minX, wall.x1, wall.x2)
              minY = Math.min(minY, wall.y1, wall.y2)
              maxX = Math.max(maxX, wall.x1, wall.x2)
              maxY = Math.max(maxY, wall.y1, wall.y2)
            })
          }
          
          if (floorPlan.rooms && Array.isArray(floorPlan.rooms)) {
            floorPlan.rooms.forEach(room => {
              minX = Math.min(minX, room.x)
              minY = Math.min(minY, room.y)
              maxX = Math.max(maxX, room.x + room.width)
              maxY = Math.max(maxY, room.y + room.height)
            })
          }
          
          if (floorPlan.objects && Array.isArray(floorPlan.objects)) {
            floorPlan.objects.forEach(obj => {
              minX = Math.min(minX, obj.x)
              minY = Math.min(minY, obj.y)
              maxX = Math.max(maxX, obj.x + obj.width)
              maxY = Math.max(maxY, obj.y + obj.height)
            })
          }
          
          if (minX === Infinity) {
            // Если нет объектов, центрируем на начало координат
            setOffset({ x: canvas.width / 2, y: canvas.height / 2 })
            setScale(1)
            return
          }
          
          const centerX = (minX + maxX) / 2
          const centerY = (minY + maxY) / 2
          const sizeX = maxX - minX || 1000
          const sizeY = maxY - minY || 1000
          const size = Math.max(sizeX, sizeY)
          
          // Вычисляем масштаб, чтобы план поместился на экран с отступами
          const padding = 50
          const scaleX = (canvas.width - padding * 2) / sizeX
          const scaleY = (canvas.height - padding * 2) / sizeY
          const newScale = Math.min(scaleX, scaleY, 2) // Максимальный масштаб 2
          
          // Центрируем план
          setOffset({
            x: canvas.width / 2 - centerX * newScale,
            y: canvas.height / 2 - centerY * newScale,
          })
          setScale(newScale)
        }}
        onHelp={() => {
          alert('Помощь:\n\n' +
            '• ЛКМ - выбрать/создать объект\n' +
            '• ПКМ или Space + ЛКМ - панорамирование\n' +
            '• Колесико мыши - масштабирование\n' +
            '• Shift + колесико - панорамирование\n' +
            '• Del - удалить выбранный объект\n' +
            '• Стрелки - переместить выбранный объект\n' +
            '• Escape - отменить выбор'
          )
        }}
        onToggleDimensions={() => {
          const newShowDimensions = !settings.showDimensions
          const newShowRoomAreas = !settings.showRoomAreas
          console.log('Переключение размеров:', { 
            было: { showDimensions: settings.showDimensions, showRoomAreas: settings.showRoomAreas },
            будет: { showDimensions: newShowDimensions, showRoomAreas: newShowRoomAreas }
          })
          updateSettings({
            showDimensions: newShowDimensions,
            showRoomAreas: newShowRoomAreas,
          })
        }}
        showDimensions={settings.showDimensions && settings.showRoomAreas}
      />
    </div>
  )
}

/**
 * Утилиты для работы с canvas и геометрией
 */

import { Wall, Room, Object as PlanObject } from '../types'

// Находит ближайшую точку привязки к стенам
export function findNearestWallSnapPoint(
  x: number,
  y: number,
  walls: Wall[],
  snapDistance: number = 20
): { x: number; y: number } | null {
  let nearestPoint: { x: number; y: number } | null = null
  let minDistance = snapDistance

  walls.forEach((wall) => {
    // Проверяем точки начала и конца стены
    const points = [
      { x: wall.x1, y: wall.y1 },
      { x: wall.x2, y: wall.y2 },
    ]

    points.forEach((point) => {
      const distance = Math.sqrt(Math.pow(x - point.x, 2) + Math.pow(y - point.y, 2))
      if (distance < minDistance) {
        minDistance = distance
        nearestPoint = point
      }
    })
  })

  return nearestPoint
}

// Вычисляет расстояние от объекта до ближайшей стены
export function getDistanceToWalls(
  obj: PlanObject,
  walls: Wall[]
): { top: number; right: number; bottom: number; left: number } {
  const objCenterX = obj.x + obj.width / 2
  const objCenterY = obj.y + obj.height / 2

  let minTop = Infinity
  let minRight = Infinity
  let minBottom = Infinity
  let minLeft = Infinity

  walls.forEach((wall) => {
    // Упрощенный расчет расстояния до стены
    const wallCenterX = (wall.x1 + wall.x2) / 2
    const wallCenterY = (wall.y1 + wall.y2) / 2
    
    const dx = objCenterX - wallCenterX
    const dy = objCenterY - wallCenterY
    
    // Определяем направление стены
    const wallDx = wall.x2 - wall.x1
    const wallDy = wall.y2 - wall.y1
    const wallLength = Math.sqrt(wallDx * wallDx + wallDy * wallDy)
    
    if (wallLength > 0.001) {
      // Проекция на нормаль к стене
      const normalX = -wallDy / wallLength
      const normalY = wallDx / wallLength
      
      const dist = Math.abs(dx * normalX + dy * normalY)
      
      // Определяем, с какой стороны стены находится объект
      const side = dx * normalX + dy * normalY
      
      if (side > 0) {
        // Объект справа/снизу от стены
        if (Math.abs(normalX) > Math.abs(normalY)) {
          minRight = Math.min(minRight, dist)
        } else {
          minBottom = Math.min(minBottom, dist)
        }
      } else {
        // Объект слева/сверху от стены
        if (Math.abs(normalX) > Math.abs(normalY)) {
          minLeft = Math.min(minLeft, dist)
        } else {
          minTop = Math.min(minTop, dist)
        }
      }
    }
  })

  return {
    top: minTop === Infinity ? 0 : minTop,
    right: minRight === Infinity ? 0 : minRight,
    bottom: minBottom === Infinity ? 0 : minBottom,
    left: minLeft === Infinity ? 0 : minLeft,
  }
}

// Проверяет, находится ли точка на стене (с учетом толщины стены)
function isPointOnWall(x: number, y: number, wall: Wall, wallThickness: number = 10): boolean {
  const dx = wall.x2 - wall.x1
  const dy = wall.y2 - wall.y1
  const length = Math.sqrt(dx * dx + dy * dy)
  
  if (length < 0.001) return false
  
  // Проекция точки на стену
  const t = ((x - wall.x1) * dx + (y - wall.y1) * dy) / (length * length)
  
  // Проверяем, находится ли проекция на отрезке стены
  if (t < -0.01 || t > 1.01) return false
  
  // Координаты проекции
  const projX = wall.x1 + t * dx
  const projY = wall.y1 + t * dy
  
  // Расстояние от точки до проекции
  const dist = Math.sqrt(Math.pow(x - projX, 2) + Math.pow(y - projY, 2))
  
  return dist <= wallThickness
}

// Проверяет, находится ли точка на любой стене
function isPointOnAnyWall(x: number, y: number, walls: Wall[], wallThickness: number = 10): boolean {
  return walls.some(wall => isPointOnWall(x, y, wall, wallThickness))
}

// Находит все замкнутые области используя flood fill алгоритм
export function findClosedRegions(walls: Wall[]): Array<Array<{ x: number; y: number }>> {
  if (walls.length < 3) return []
  
  // Находим границы всех стен
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  
  walls.forEach(wall => {
    minX = Math.min(minX, wall.x1, wall.x2)
    minY = Math.min(minY, wall.y1, wall.y2)
    maxX = Math.max(maxX, wall.x1, wall.x2)
    maxY = Math.max(maxY, wall.y1, wall.y2)
  })
  
  // Добавляем отступ
  const padding = 100
  minX -= padding
  minY -= padding
  maxX += padding
  maxY += padding
  
  // Размер сетки для flood fill (чем меньше, тем точнее, но медленнее)
  const gridSize = 20 // 20px сетка
  const wallThickness = 15 // Толщина стены для проверки
  
  // Создаем сетку
  const cols = Math.ceil((maxX - minX) / gridSize)
  const rows = Math.ceil((maxY - minY) / gridSize)
  
  // Матрица для отслеживания посещенных ячеек и принадлежности к стенам
  const visited = new Array(rows).fill(null).map(() => new Array(cols).fill(false))
  const isWall = new Array(rows).fill(null).map(() => new Array(cols).fill(false))
  
  // Помечаем ячейки, которые находятся на стенах
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = minX + c * gridSize + gridSize / 2
      const y = minY + r * gridSize + gridSize / 2
      isWall[r][c] = isPointOnAnyWall(x, y, walls, wallThickness)
    }
  }
  
  const regions: Array<Array<{ x: number; y: number }>> = []
  
  // Flood fill для каждой непосещенной ячейки, которая не является стеной
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (visited[r][c] || isWall[r][c]) continue
      
      // Запускаем flood fill
      const regionCells: Array<{ r: number; c: number }> = []
      const stack: Array<{ r: number; c: number }> = [{ r, c }]
      
      while (stack.length > 0) {
        const { r: cr, c: cc } = stack.pop()!
        
        if (cr < 0 || cr >= rows || cc < 0 || cc >= cols) continue
        if (visited[cr][cc] || isWall[cr][cc]) continue
        
        visited[cr][cc] = true
        regionCells.push({ r: cr, c: cc })
        
        // Добавляем соседние ячейки
        stack.push({ r: cr - 1, c: cc })
        stack.push({ r: cr + 1, c: cc })
        stack.push({ r: cr, c: cc - 1 })
        stack.push({ r: cr, c: cc + 1 })
      }
      
      // Если область достаточно большая, находим её контур
      if (regionCells.length >= 4) {
        const contour = findRegionContour(regionCells, rows, cols, minX, minY, gridSize, isWall)
        if (contour && contour.length >= 4) {
          regions.push(contour)
        }
      }
    }
  }
  
  console.log('Найдено комнат (flood fill):', regions.length)
  return regions
}

// Находит контур области по её ячейкам
function findRegionContour(
  cells: Array<{ r: number; c: number }>,
  rows: number,
  cols: number,
  minX: number,
  minY: number,
  gridSize: number,
  isWall: boolean[][]
): Array<{ x: number; y: number }> | null {
  if (cells.length === 0) return null
  
  // Находим границы области
  let minR = Infinity
  let maxR = -Infinity
  let minC = Infinity
  let maxC = -Infinity
  
  const cellSet = new Set<string>()
  cells.forEach(cell => {
    cellSet.add(`${cell.r},${cell.c}`)
    minR = Math.min(minR, cell.r)
    maxR = Math.max(maxR, cell.r)
    minC = Math.min(minC, cell.c)
    maxC = Math.max(maxC, cell.c)
  })
  
  // Находим контур, обходя границы области
  const contour: Array<{ x: number; y: number }> = []
  const visited = new Set<string>()
  
  // Начинаем с левого верхнего угла области
  let startR = minR
  let startC = minC
  
  // Ищем первую ячейку области на границе
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (cellSet.has(`${r},${c}`)) {
        // Проверяем, является ли эта ячейка граничной (имеет соседа-стену или вне области)
        const isBoundary = 
          r === minR || r === maxR || c === minC || c === maxC ||
          !cellSet.has(`${r-1},${c}`) || !cellSet.has(`${r+1},${c}`) ||
          !cellSet.has(`${r},${c-1}`) || !cellSet.has(`${r},${c+1}`)
        
        if (isBoundary) {
          startR = r
          startC = c
          break
        }
      }
      if (startR !== minR || startC !== minC) break
    }
    if (startR !== minR || startC !== minC) break
  }
  
  // Упрощенный алгоритм: создаем контур из граничных ячеек
  const boundaryCells: Array<{ r: number; c: number }> = []
  
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (cellSet.has(`${r},${c}`)) {
        // Проверяем, является ли ячейка граничной
        const hasWallNeighbor = 
          (r > 0 && isWall[r-1][c]) || (r < rows-1 && isWall[r+1][c]) ||
          (c > 0 && isWall[r][c-1]) || (c < cols-1 && isWall[r][c+1])
        
        const hasNonRegionNeighbor =
          !cellSet.has(`${r-1},${c}`) || !cellSet.has(`${r+1},${c}`) ||
          !cellSet.has(`${r},${c-1}`) || !cellSet.has(`${r},${c+1}`)
        
        if (hasWallNeighbor || hasNonRegionNeighbor) {
          boundaryCells.push({ r, c })
        }
      }
    }
  }
  
  if (boundaryCells.length < 3) return null
  
  // Создаем контур из граничных ячеек
  // Сортируем по углу относительно центра области
  const centerR = (minR + maxR) / 2
  const centerC = (minC + maxC) / 2
  
  boundaryCells.sort((a, b) => {
    const angleA = Math.atan2(a.r - centerR, a.c - centerC)
    const angleB = Math.atan2(b.r - centerR, b.c - centerC)
    return angleA - angleB
  })
  
  // Преобразуем ячейки в координаты
  const contourPoints = boundaryCells.map(cell => ({
    x: minX + cell.c * gridSize + gridSize / 2,
    y: minY + cell.r * gridSize + gridSize / 2,
  }))
  
  // Замыкаем контур
  if (contourPoints.length > 0) {
    contourPoints.push({ ...contourPoints[0] })
  }
  
  return contourPoints
}

// Вычисляет ограничивающий прямоугольник для набора точек
export function getBoundingBox(points: Array<{ x: number; y: number }>): { x: number; y: number; width: number; height: number } | null {
  if (points.length === 0) return null
  
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  
  for (const point of points) {
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)
    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }
  
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  }
}

// Проверяет, находится ли точка внутри многоугольника (point in polygon)
export function isPointInPolygon(x: number, y: number, polygon: Array<{ x: number; y: number }>): boolean {
  if (polygon.length < 3) return false
  
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x
    const yi = polygon[i].y
    const xj = polygon[j].x
    const yj = polygon[j].y
    
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)
    if (intersect) {
      inside = !inside
    }
  }
  return inside
}

// Проверяет, находится ли один многоугольник полностью внутри другого
// Возвращает true, если innerPolygon полностью находится внутри outerPolygon
export function isPolygonInsidePolygon(
  innerPolygon: Array<{ x: number; y: number }>,
  outerPolygon: Array<{ x: number; y: number }>
): boolean {
  if (innerPolygon.length < 3 || outerPolygon.length < 3) return false
  
  // Проверяем, что все точки внутреннего многоугольника находятся внутри внешнего
  // Также проверяем несколько точек на границе для надежности
  const testPoints: Array<{ x: number; y: number }> = []
  
  // Добавляем все вершины внутреннего многоугольника
  testPoints.push(...innerPolygon)
  
  // Добавляем точки на серединах сторон внутреннего многоугольника
  for (let i = 0; i < innerPolygon.length; i++) {
    const p1 = innerPolygon[i]
    const p2 = innerPolygon[(i + 1) % innerPolygon.length]
    testPoints.push({
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2,
    })
  }
  
  // Проверяем, что все тестовые точки находятся внутри внешнего многоугольника
  for (const point of testPoints) {
    if (!isPointInPolygon(point.x, point.y, outerPolygon)) {
      return false
    }
  }
  
  return true
}

// Вычисляет площадь многоугольника по формуле шнура (Shoelace formula)
export function calculatePolygonArea(polygon: Array<{ x: number; y: number }>): number {
  if (polygon.length < 3) return 0
  
  let area = 0
  for (let i = 0; i < polygon.length; i++) {
    const j = (i + 1) % polygon.length
    area += polygon[i].x * polygon[j].y
    area -= polygon[j].x * polygon[i].y
  }
  return Math.abs(area) / 2
}

// Вычисляет центроид многоугольника
export function getPolygonCentroid(points: Array<{ x: number; y: number }>): { x: number; y: number } {
  let centerX = 0
  let centerY = 0
  const area = calculatePolygonArea(points)

  if (area === 0) {
    // Fallback для вырожденных многоугольников, возвращаем среднее точек
    for (const p of points) {
      centerX += p.x
      centerY += p.y
    }
    return { x: centerX / points.length, y: centerY / points.length }
  }

  for (let i = 0; i < points.length; i++) {
    const p1 = points[i]
    const p2 = points[(i + 1) % points.length]
    const factor = (p1.x * p2.y - p2.x * p1.y)
    centerX += (p1.x + p2.x) * factor
    centerY += (p1.y + p2.y) * factor
  }

  return { x: centerX / (3 * area), y: centerY / (3 * area) }
}

// Конвертирует расстояние в мм в метры для отображения
export function formatDistance(mm: number): string {
  if (mm < 1000) {
    return `${mm.toFixed(0)} мм`
  }

  return `${(mm / 1000).toFixed(2)} m`
}

// Проверяет, находится ли точка внутри прямоугольной комнаты
export function isPointInRoom(x: number, y: number, room: Room): boolean {
  return x >= room.x && x <= room.x + room.width && 
         y >= room.y && y <= room.y + room.height
}

// Определяет, с какой стороны стены находится комната (для правильного размещения размеров)
export function getWallSideForDimensions(
  wall: Wall,
  rooms: Room[]
): 'inside' | 'outside' {
  // Находим середину стены
  const midX = (wall.x1 + wall.x2) / 2
  const midY = (wall.y1 + wall.y2) / 2
  
  // Вычисляем нормаль к стене (направление наружу)
  const dx = wall.x2 - wall.x1
  const dy = wall.y2 - wall.y1
  const length = Math.sqrt(dx * dx + dy * dy)
  if (length === 0) return 'outside'
  
  // Нормаль (перпендикуляр к стене, указывающий наружу)
  const normalX = -dy / length
  const normalY = dx / length
  
  // Проверяем точку немного снаружи стены
  const offset = 50 // Отступ в пикселях
  const testX = midX + normalX * offset
  const testY = midY + normalY * offset
  
  // Проверяем, находится ли эта точка внутри какой-либо комнаты
  for (const room of rooms) {
    if (isPointInRoom(testX, testY, room)) {
      // Точка внутри комнаты, значит размеры должны быть с другой стороны
      return 'inside'
    }
  }
  
  // Точка не внутри комнаты, значит размеры должны быть здесь (снаружи)
  return 'outside'
}

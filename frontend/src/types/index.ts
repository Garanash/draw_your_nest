/**
 * Типы для проекта.
 */
export interface Project {
  id: string
  name: string
  description?: string
  user_id: string
  status: 'draft' | 'active' | 'archived' | 'deleted'
  floor_plan_data?: FloorPlan
  electrical_scheme?: ElectricalScheme
  utilities_plan?: UtilitiesPlan
  created_at: string
  updated_at?: string
}

export interface FloorPlan {
  walls: Wall[]
  rooms: Room[]
  objects: Object[]
}

export interface Wall {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  thickness: number
  height?: number // Высота стены в мм
  color?: string // Цвет стены
  isExternal?: boolean // Внешняя стена
  roofColor?: string // Цвет крыши (для внешних стен)
  roofType?: 'flat' | 'gable' | 'hip' | 'shed' | 'mansard' // Тип крыши
}

export interface Room {
  id: string
  name: string
  type: 'bedroom' | 'kitchen' | 'living' | 'bathroom' | 'hall' | 'other'
  x: number // Левая граница (для обратной совместимости)
  y: number // Верхняя граница (для обратной совместимости)
  width: number // Ширина bbox (для обратной совместимости)
  height: number // Высота bbox (для обратной совместимости)
  points?: Array<{ x: number; y: number }> // Вершины многоугольника комнаты (если есть - комната многоугольная)
  floorColor?: string // Цвет пола
  floorMaterial?: 'laminate' | 'carpet' | 'linoleum' | 'wood' | 'tile' | 'parquet' | 'concrete' // Тип напольного покрытия
  wallTexture?: 'wallpaper' | 'brick' | 'drywall' | 'plaster' | 'paint' | 'tile' // Текстура стен
  wallIds?: string[] // ID стен, образующих комнату
}

export interface Object {
  id: string
  type: 'furniture' | 'appliance' | 'decoration'
  name: string
  x: number
  y: number
  width: number
  height: number
  rotation?: number // Вращение в 2D (градусы)
  rotationX?: number // Вращение вокруг оси X в 3D (градусы)
  rotationY?: number // Вращение вокруг оси Y в 3D (градусы)
  rotationZ?: number // Вращение вокруг оси Z в 3D (градусы)
  depth?: number // Глубина для 3D
  depthMm?: number // Глубина в мм
  stlFile?: string // Путь к STL файлу для 3D объекта
  color?: string // Цвет объекта
  scale?: number // Масштаб объекта
}

export interface ElectricalScheme {
  outlets: Outlet[]
  switches: Switch[]
  lights: Light[]
  circuits: Circuit[]
}

export interface Outlet {
  id: string
  x: number
  y: number
  type: 'standard' | 'grounded' | 'usb'
}

export interface Switch {
  id: string
  x: number
  y: number
  type: 'single' | 'double' | 'triple'
}

export interface Light {
  id: string
  x: number
  y: number
  type: 'ceiling' | 'wall' | 'floor'
}

export interface Circuit {
  id: string
  name: string
  outlets: string[]
  switches: string[]
  lights: string[]
}

export interface UtilitiesPlan {
  water_pipes: Pipe[]
  heating: HeatingElement[]
  ventilation: VentilationElement[]
  sewage: Pipe[]
}

export interface Pipe {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  diameter: number
}

export interface HeatingElement {
  id: string
  x: number
  y: number
  type: 'radiator' | 'underfloor'
}

export interface VentilationElement {
  id: string
  x: number
  y: number
  type: 'intake' | 'exhaust'
}

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { FloorPlan, Wall, Room, Object as PlanObject } from '../types'
import { useMemo, useRef, useEffect, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import TransformGizmo, { onGizmoActiveChange } from './TransformGizmo'
import { useSettings } from '../contexts/SettingsContext'

interface View3DProps {
  floorPlan: FloorPlan
  onObjectClick?: (obj: PlanObject) => void
  onObjectUpdate?: (objId: string, updates: Partial<PlanObject>) => void
  selectedObject?: PlanObject | null
}

// Функция для получения цвета фона в зависимости от настройки
function getBackgroundColor(background: string, isBase: boolean = false): string {
  const colors: Record<string, { main: string; base: string }> = {
    white: { main: '#ffffff', base: '#ffffff' },
    blue: { main: '#e3f2fd', base: '#bbdefb' },
    beige: { main: '#f5f5dc', base: '#f0f0d0' },
    grid: { main: '#ffffff', base: '#f8f8f8' },
    grass: { main: '#2e7d32', base: '#1b5e20' },
    gray: { main: '#616161', base: '#424242' },
    concrete: { main: '#9e9e9e', base: '#757575' },
    stone: { main: '#757575', base: '#616161' },
  }
  const bg = colors[background] || colors.white
  return isBase ? bg.base : bg.main
}

export default function View3D({ floorPlan, onObjectClick, onObjectUpdate, selectedObject }: View3DProps) {
  const { settings } = useSettings()
  const [gizmoActive, setGizmoActiveState] = useState(false)
  const [gizmoMode, setGizmoMode] = useState<'translate' | 'rotate' | 'scale'>('translate')
  const initialScaleRef = useRef<{ width: number; height: number } | null>(null)
  
  // Отслеживаем активность гизмо
  useEffect(() => {
    const unsubscribe = onGizmoActiveChange(setGizmoActiveState)
    return () => {
      unsubscribe()
    }
  }, [])
  
  // Сброс начального размера при изменении выбранного объекта
  useEffect(() => {
    initialScaleRef.current = null
  }, [selectedObject?.id])
  
  // Переключение режима гизмо клавишами (как в Fusion360)
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!selectedObject) return
      
      // T - перемещение, R - вращение, S - масштабирование
      if (e.key === 't' || e.key === 'T') {
        setGizmoMode('translate')
        initialScaleRef.current = null // Сбрасываем при смене режима
      } else if (e.key === 'r' || e.key === 'R') {
        setGizmoMode('rotate')
        initialScaleRef.current = null
      } else if (e.key === 's' || e.key === 'S') {
        setGizmoMode('scale')
        initialScaleRef.current = null // Сбрасываем при начале масштабирования
      }
    }
    
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [selectedObject])
  
  // Вычисляем границы плана для правильного масштаба
  const bounds = useMemo(() => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    
    floorPlan.walls.forEach(wall => {
      minX = Math.min(minX, wall.x1, wall.x2)
      minY = Math.min(minY, wall.y1, wall.y2)
      maxX = Math.max(maxX, wall.x1, wall.x2)
      maxY = Math.max(maxY, wall.y1, wall.y2)
    })
    
    floorPlan.rooms.forEach(room => {
      minX = Math.min(minX, room.x)
      minY = Math.min(minY, room.y)
      maxX = Math.max(maxX, room.x + room.width)
      maxY = Math.max(maxY, room.y + room.height)
    })
    
    if (minX === Infinity) {
      return { centerX: 0, centerY: 0, size: 20 }
    }
    
    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2
    const size = Math.max(maxX - minX, maxY - minY) || 20
    
    return { centerX, centerY, size }
  }, [floorPlan])

  // Правильная конвертация: в 2D 1px = 20mm (0.05px = 1mm)
  // Для 3D: конвертируем пиксели напрямую в метры
  // 1px в 2D = 0.02m в 3D (20mm = 0.02m)
  const PX_TO_M = 0.02 // 1 пиксель = 0.02 метра (20мм)
  
  // Вычисляем позицию камеры (правильный масштаб)
  const cameraPosition = useMemo(() => {
    const centerXM = bounds.centerX * PX_TO_M
    const centerYM = bounds.centerY * PX_TO_M
    const sizeM = bounds.size * PX_TO_M
    
    // Камера смотрит сверху и сбоку
    return [
      centerXM + sizeM * 0.8,
      sizeM * 0.6,
      centerYM + sizeM * 0.8
    ] as [number, number, number]
  }, [bounds])

  const target = useMemo(() => {
    return [
      (isFinite(bounds.centerX) ? bounds.centerX : 0) * PX_TO_M,
      0,
      (isFinite(bounds.centerY) ? bounds.centerY : 0) * PX_TO_M
    ] as [number, number, number]
  }, [bounds])

  return (
    <div style={{ 
      width: '100%', 
      height: '100%', 
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: '#87CEEB' // Голубое небо
    }}>
      <Canvas
        style={{ 
          width: '100%', 
          height: '100%',
          display: 'block'
        }}
        onPointerMissed={(e) => {
          // Блокируем события, если гизмо активно
          if (gizmoActive) {
            e.stopPropagation()
            return
          }
        }}
        onPointerDown={() => {
          // НЕ блокируем события на Canvas - позволяем камере вращаться, если клик не на гизмо
          // Гизмо сам блокирует события через stopPropagation в своих обработчиках
        }}
        onPointerMove={(e) => {
          // Блокируем события на Canvas, если гизмо активно
          if (gizmoActive) {
            e.stopPropagation()
            return
          }
        }}
        onPointerUp={(e) => {
          // Блокируем события на Canvas, если гизмо активно
          if (gizmoActive) {
            e.stopPropagation()
            return
          }
        }}
      >
        {/* Камера */}
        <CameraSetup position={cameraPosition} />
        
        {/* Освещение в стиле Planner5D - максимально светлое и реалистичное */}
        <ambientLight intensity={2.5} />
        <directionalLight 
          position={[25, 35, 20]} 
          intensity={4.0}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-50}
          shadow-camera-right={50}
          shadow-camera-top={50}
          shadow-camera-bottom={-50}
          shadow-bias={-0.0001}
        />
        <directionalLight position={[-20, 25, -15]} intensity={2.0} />
        <pointLight position={[0, 30, 0]} intensity={1.5} />
        <hemisphereLight 
          args={["#87CEEB", "#f8f8f8", 2.0]}
        />
        
        <OrbitControlsManual target={target} gizmoActive={gizmoActive} />
        
        {/* Сетка на полу (как в 2D виде) */}
        <Grid3D />
        
        {/* Бесконечное поле (очень большой пол) с покрытием из настроек */}
        <mesh 
          key={`floor-${settings.background}`}
          rotation={[-Math.PI / 2, 0, 0]} 
          position={[0, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[2000, 2000]} />
          <meshStandardMaterial 
            color={getBackgroundColor(settings.background)}
            roughness={0.4}
            metalness={0.05}
            transparent
            opacity={0.9}
          />
        </mesh>
        
        {/* Дополнительный пол для лучшей видимости */}
        <mesh 
          key={`floor-base-${settings.background}`}
          rotation={[-Math.PI / 2, 0, 0]} 
          position={[0, -0.01, 0]}
        >
          <planeGeometry args={[2000, 2000]} />
          <meshStandardMaterial 
            color={getBackgroundColor(settings.background, true)}
            roughness={0.6}
            metalness={0}
          />
        </mesh>

        {/* Стены */}
        {floorPlan.walls.map((wall) => (
          <Wall3D 
            key={wall.id} 
            wall={wall} 
            allWalls={floorPlan.walls}
            hideWalls={settings.hideWallsIn3D}
          />
        ))}

        {/* Крыша - только для внешних стен */}
        {settings.showRoof && floorPlan.walls
          .filter(wall => wall.isExternal)
          .map((wall) => (
            <Roof3D 
              key={`roof-${wall.id}`} 
              wall={wall} 
              allWalls={floorPlan.walls}
            />
          ))}

        {/* Комнаты (пол комнат) */}
        {floorPlan.rooms.map((room) => (
          <Room3D key={room.id} room={room} />
        ))}

        {/* Двери */}
        {settings.showObjects && floorPlan.objects
          .filter(obj => obj.name === 'Дверь')
          .map((obj) => (
            <Door3D 
              key={obj.id} 
              obj={obj} 
              walls={floorPlan.walls}
              onClick={() => onObjectClick?.(obj)}
            />
          ))}
        
        {/* Окна */}
        {settings.showObjects && floorPlan.objects
          .filter(obj => obj.name === 'Окно')
          .map((obj) => (
            <Window3D 
              key={obj.id} 
              obj={obj} 
              walls={floorPlan.walls}
              onClick={() => onObjectClick?.(obj)}
            />
          ))}

        {/* Мебель и объекты */}
        {settings.showObjects && floorPlan.objects
          .filter(obj => obj.type === 'furniture' && obj.name !== 'Дверь' && !obj.stlFile)
          .map((obj) => (
            <Furniture3D 
              key={obj.id} 
              obj={obj}
              onClick={() => onObjectClick?.(obj)}
            />
          ))}

        {/* STL объекты */}
        {settings.showObjects && floorPlan.objects
          .filter(obj => obj.stlFile)
          .map((obj) => (
            <STLObject3D 
              key={obj.id} 
              obj={obj}
              onClick={() => onObjectClick?.(obj)}
            />
          ))}

        {/* Гизмо трансформации для выбранного объекта (как в Fusion360) */}
        {selectedObject && settings.threeAxisRotation && (
          <TransformGizmo
            object={selectedObject}
            mode={gizmoMode}
            onTranslateChange={(axis, deltaM) => {
              if (onObjectUpdate) {
                const PX_TO_M = 0.02
                const updates: Partial<PlanObject> = {}
                
                // Конвертируем метры обратно в пиксели
                const deltaPx = deltaM / PX_TO_M
                
                if (axis === 'x') {
                  updates.x = selectedObject.x + deltaPx
                } else if (axis === 'y') {
                  updates.y = selectedObject.y + deltaPx
                } else if (axis === 'z') {
                  // Z не используется в 2D, но можно добавить для будущего
                }
                
                onObjectUpdate(selectedObject.id, updates)
              }
            }}
            onRotationChange={(axis, angle) => {
              if (onObjectUpdate) {
                const updates: Partial<PlanObject> = {}
                if (axis === 'x') {
                  updates.rotationX = angle
                } else if (axis === 'y') {
                  updates.rotationY = angle
                } else if (axis === 'z') {
                  updates.rotationZ = angle
                }
                onObjectUpdate(selectedObject.id, updates)
              }
            }}
            onScaleChange={(axis, scale) => {
              if (onObjectUpdate) {
                // Сохраняем начальный размер при первом вызове
                if (!initialScaleRef.current) {
                  initialScaleRef.current = {
                    width: selectedObject.width,
                    height: selectedObject.height
                  }
                }
                
                const updates: Partial<PlanObject> = {}
                const baseWidth = initialScaleRef.current.width
                const baseHeight = initialScaleRef.current.height
                
                // Масштабируем из начального размера объекта
                // scale является множителем относительно начального размера
                if (axis === 'x') {
                  updates.width = Math.max(10, baseWidth * scale)
                } else if (axis === 'y') {
                  updates.height = Math.max(10, baseHeight * scale)
                } else if (axis === 'z') {
                  // Пропорциональное масштабирование
                  updates.width = Math.max(10, baseWidth * scale)
                  updates.height = Math.max(10, baseHeight * scale)
                }
                
                onObjectUpdate(selectedObject.id, updates)
              }
            }}
            onResetRotation={() => {
              if (onObjectUpdate) {
                onObjectUpdate(selectedObject.id, {
                  rotationX: 0,
                  rotationY: 0,
                  rotationZ: 0,
                })
              }
            }}
          />
        )}
      </Canvas>
      
      {/* Панель переключения режимов гизмо (вне Canvas) */}
      {selectedObject && settings.threeAxisRotation && (
        <div style={{
          position: 'absolute',
          top: '10px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '5px',
          background: 'rgba(0, 0, 0, 0.7)',
          padding: '8px',
          borderRadius: '8px',
          zIndex: 1000,
          pointerEvents: 'auto'
        }}>
          <button
            onClick={() => setGizmoMode('translate')}
            style={{
              padding: '8px 16px',
              background: gizmoMode === 'translate' ? '#3B82F6' : '#4B5563',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: gizmoMode === 'translate' ? 'bold' : 'normal'
            }}
            title="Перемещение (T)"
          >
            Перемещение
          </button>
          <button
            onClick={() => setGizmoMode('rotate')}
            style={{
              padding: '8px 16px',
              background: gizmoMode === 'rotate' ? '#3B82F6' : '#4B5563',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: gizmoMode === 'rotate' ? 'bold' : 'normal'
            }}
            title="Вращение (R)"
          >
            Вращение
          </button>
          <button
            onClick={() => setGizmoMode('scale')}
            style={{
              padding: '8px 16px',
              background: gizmoMode === 'scale' ? '#3B82F6' : '#4B5563',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: gizmoMode === 'scale' ? 'bold' : 'normal'
            }}
            title="Масштабирование (S)"
          >
            Масштаб
          </button>
        </div>
      )}
    </div>
  )
}

function Door3D({ obj, walls, onClick }: { obj: PlanObject; walls: Wall[]; onClick?: () => void }) {
  const PX_TO_M = 0.02 // 1 пиксель = 0.02 метра
  const DOOR_HEIGHT_MM = 2000 // Высота двери в мм
  const DOOR_WIDTH_MM = 900 // Стандартная ширина двери в мм (если не указана)
  const DOOR_THICKNESS_MM = 50 // Толщина двери в мм
  
  const { position, rotation, width, height, depth } = useMemo(() => {
    const doorHeightM = DOOR_HEIGHT_MM / 1000 // Высота двери в метрах
    
    // Для двери: width в 2D - это ширина двери вдоль стены
    // Если width слишком маленький, используем стандартную ширину
    const doorWidthPx = obj.width > 10 ? obj.width : DOOR_WIDTH_MM / 20 // Конвертируем мм в пиксели (1мм = 0.05px)
    const doorWidthM = doorWidthPx * PX_TO_M // Ширина двери в метрах
    const doorThicknessM = DOOR_THICKNESS_MM / 1000 // Толщина двери в метрах
    
    // Находим стену, к которой прилипнута дверь
    const snapInfo = (obj as any)._snappedToWall
    let wallAngle = 0
    
    if (snapInfo && snapInfo.wall) {
      const wall = snapInfo.wall
      const dx = wall.x2 - wall.x1
      const dy = wall.y2 - wall.y1
      wallAngle = Math.atan2(dy, dx)
    } else {
      // Ищем ближайшую стену
      const centerX = obj.x + obj.width / 2
      const centerY = obj.y + obj.height / 2
      let nearestWall: Wall | null = null
      let minDist = Infinity
      
      for (const wall of walls) {
        // Вычисляем расстояние от центра двери до линии стены
        const wallCenterX = (wall.x1 + wall.x2) / 2
        const wallCenterY = (wall.y1 + wall.y2) / 2
        const dist = Math.sqrt(
          Math.pow(centerX - wallCenterX, 2) +
          Math.pow(centerY - wallCenterY, 2)
        )
        if (dist < minDist) {
          minDist = dist
          nearestWall = wall
        }
      }
      
      if (nearestWall) {
        const dx = nearestWall.x2 - nearestWall.x1
        const dy = nearestWall.y2 - nearestWall.y1
        wallAngle = Math.atan2(dy, dx)
      }
    }
    
    // Позиция двери - центр двери в 2D координатах
    const centerXM = (obj.x + obj.width / 2) * PX_TO_M
    const centerZM = (obj.y + obj.height / 2) * PX_TO_M
    
    // Дверь должна быть расположена НА стене, а не рядом с ней
    // Позиционируем дверь так, чтобы она была встроена в стену
    // Центр двери совпадает с центром стены по X и Z
    // Дверь находится на поверхности стены (не смещаем по перпендикуляру)
    
    // Используем rotationY если задан, иначе используем угол стены
    const rotationY = obj.rotationY !== undefined 
      ? (obj.rotationY * Math.PI / 180) 
      : wallAngle
    
    return {
      position: [centerXM, doorHeightM / 2, centerZM] as [number, number, number],
      rotation: [
        (obj.rotationX || 0) * Math.PI / 180,
        rotationY,
        (obj.rotationZ || 0) * Math.PI / 180
      ] as [number, number, number],
      width: doorWidthM,
      height: doorHeightM,
      depth: doorThicknessM,
    }
  }, [obj, walls])

  // Не рендерим если размеры нулевые
  if (width <= 0 || height <= 0 || depth <= 0) {
    return null
  }

  return (
    <mesh 
      position={position} 
      rotation={rotation} 
      castShadow 
      receiveShadow
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
    >
      <boxGeometry args={[depth, height, width]} />
      <meshStandardMaterial 
        color="#8B4513" 
        roughness={0.6}
        metalness={0.1}
      />
    </mesh>
  )
}

function Window3D({ obj, walls, onClick }: { obj: PlanObject; walls: Wall[]; onClick?: () => void }) {
  const PX_TO_M = 0.02 // 1 пиксель = 0.02 метра
  const WINDOW_HEIGHT_MM = 1500 // Высота окна в мм
  const WINDOW_THICKNESS_MM = 100 // Толщина окна (рама + стекло) в мм
  
  const { position, rotation, width, height, depth } = useMemo(() => {
    const windowHeightM = WINDOW_HEIGHT_MM / 1000 // Высота окна в метрах
    
    // Для окна: width в 2D - это ширина окна вдоль стены
    const windowWidthPx = obj.width > 10 ? obj.width : 1000 / 20 // Минимум 1000мм
    const windowWidthM = windowWidthPx * PX_TO_M // Ширина окна в метрах
    const windowThicknessM = WINDOW_THICKNESS_MM / 1000 // Толщина окна в метрах
    
    // Находим стену, к которой прилипнуто окно
    const snapInfo = (obj as any)._snappedToWall
    let wallAngle = 0
    
    if (snapInfo && snapInfo.wall) {
      const wall = snapInfo.wall
      const dx = wall.x2 - wall.x1
      const dy = wall.y2 - wall.y1
      wallAngle = Math.atan2(dy, dx)
    } else {
      // Ищем ближайшую стену
      const centerX = obj.x + obj.width / 2
      const centerY = obj.y + obj.height / 2
      let nearestWall: Wall | null = null
      let minDist = Infinity
      
      for (const wall of walls) {
        const wallCenterX = (wall.x1 + wall.x2) / 2
        const wallCenterY = (wall.y1 + wall.y2) / 2
        const dist = Math.sqrt(
          Math.pow(centerX - wallCenterX, 2) +
          Math.pow(centerY - wallCenterY, 2)
        )
        if (dist < minDist) {
          minDist = dist
          nearestWall = wall
        }
      }
      
      if (nearestWall) {
        const dx = nearestWall.x2 - nearestWall.x1
        const dy = nearestWall.y2 - nearestWall.y1
        wallAngle = Math.atan2(dy, dx)
      }
    }
    
    // Позиция окна - центр окна в 2D координатах
    const centerXM = (obj.x + obj.width / 2) * PX_TO_M
    const centerZM = (obj.y + obj.height / 2) * PX_TO_M
    
    // Окно должно быть расположено НА стене, встроено в неё
    // Центр окна совпадает с центром стены по X и Z
    
    // Используем rotationY если задан, иначе используем угол стены
    const rotationY = obj.rotationY !== undefined 
      ? (obj.rotationY * Math.PI / 180) 
      : wallAngle
    
    return {
      position: [centerXM, windowHeightM / 2, centerZM] as [number, number, number],
      rotation: [
        (obj.rotationX || 0) * Math.PI / 180,
        rotationY,
        (obj.rotationZ || 0) * Math.PI / 180
      ] as [number, number, number],
      width: windowWidthM,
      height: windowHeightM,
      depth: windowThicknessM,
    }
  }, [obj, walls])

  // Не рендерим если размеры нулевые
  if (width <= 0 || height <= 0 || depth <= 0) {
    return null
  }

  return (
    <mesh 
      position={position} 
      rotation={rotation} 
      castShadow 
      receiveShadow
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
    >
      {/* Рама окна */}
      <boxGeometry args={[depth, height, width]} />
      <meshStandardMaterial 
        color="#C0C0C0" 
        roughness={0.3}
        metalness={0.8}
      />
      
      {/* Стекло */}
      <mesh position={[depth / 2 - 0.01, 0, 0]}>
        <boxGeometry args={[0.01, height * 0.9, width * 0.9]} />
        <meshStandardMaterial 
          color="#87CEEB" 
          transparent
          opacity={0.3}
          roughness={0.1}
          metalness={0.9}
        />
      </mesh>
    </mesh>
  )
}

function STLObject3D({ obj, onClick }: { obj: PlanObject; onClick?: () => void }) {
  const PX_TO_M = 0.02 // 1 пиксель = 0.02 метра
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null)
  
  useEffect(() => {
    if (!obj.stlFile) return
    
    const loader = new STLLoader()
    loader.load(
      obj.stlFile,
      (loadedGeometry) => {
        // Вычисляем bounding box
        loadedGeometry.computeBoundingBox()
        const box = loadedGeometry.boundingBox
        if (!box) {
          console.error('Не удалось вычислить bounding box для STL')
          return
        }
        
        // Размеры модели
        const modelWidth = box.max.x - box.min.x
        const modelHeight = box.max.y - box.min.y
        const modelDepth = box.max.z - box.min.z
        
        // Размеры объекта в метрах
        const objWidthM = obj.width * PX_TO_M
        const objHeightM = obj.height * PX_TO_M
        
        // Вычисляем масштаб
        const scaleX = modelWidth > 0 ? objWidthM / modelWidth : 1
        const scaleY = modelHeight > 0 ? objHeightM / modelHeight : 1
        const scale = Math.min(scaleX, scaleY)
        
        // Центрируем и масштабируем
        loadedGeometry.center()
        loadedGeometry.scale(scale, scale, scale)
        
        setGeometry(loadedGeometry)
      },
      undefined,
      (error) => {
        console.error('Ошибка загрузки STL:', error)
      }
    )
  }, [obj.stlFile, obj.width, obj.height])
  
  const { position, rotation } = useMemo(() => {
    const xM = obj.x * PX_TO_M
    const zM = obj.y * PX_TO_M
    const widthM = obj.width * PX_TO_M
    const heightM = obj.height * PX_TO_M
    
    // Используем rotationY из объекта или rotation (для обратной совместимости)
    const rotationY = obj.rotationY !== undefined 
      ? (obj.rotationY * Math.PI / 180)
      : (obj.rotation || 0) * Math.PI / 180
    
    return {
      position: [xM + widthM / 2, heightM / 2, zM] as [number, number, number],
      rotation: [
        (obj.rotationX || 0) * Math.PI / 180,
        rotationY,
        (obj.rotationZ || 0) * Math.PI / 180
      ] as [number, number, number],
    }
  }, [obj])
  
  if (!geometry) {
    return null
  }
  
  return (
    <mesh 
      position={position} 
      rotation={rotation} 
      castShadow 
      receiveShadow
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
      userData={{ objectId: obj.id }}
    >
      <primitive object={geometry} />
      <meshStandardMaterial 
        color={obj.color || "#95a5a6"} 
        roughness={0.5}
        metalness={0.2}
      />
    </mesh>
  )
}

function Furniture3D({ obj, onClick }: { obj: PlanObject; onClick?: () => void }) {
  const PX_TO_M = 0.02 // 1 пиксель = 0.02 метра
  
  const { position, width, height, depth, rotation } = useMemo(() => {
    const widthM = obj.width * PX_TO_M
    const heightM = obj.height * PX_TO_M
    const depthM = Math.max(widthM, heightM) * 0.5 // Глубина по умолчанию
    
    const xM = obj.x * PX_TO_M
    const zM = obj.y * PX_TO_M
    
    // Объект должен быть на плоскости (Y = 0 + половина высоты)
    // Магнитим к плоскости Y=0
    const objectY = heightM / 2
    
    // Используем rotationY из объекта или rotation (для обратной совместимости)
    const rotationY = obj.rotationY !== undefined 
      ? (obj.rotationY * Math.PI / 180)
      : (obj.rotation || 0) * Math.PI / 180
    
    return {
      position: [xM + widthM / 2, objectY, zM + depthM / 2] as [number, number, number],
      rotation: [
        (obj.rotationX || 0) * Math.PI / 180,
        rotationY,
        (obj.rotationZ || 0) * Math.PI / 180
      ] as [number, number, number],
      width: widthM,
      height: heightM,
      depth: depthM,
    }
  }, [obj])

  // Определяем цвет в зависимости от типа мебели
  const getColor = () => {
    if (obj.name.includes('Диван') || obj.name.includes('Кресло')) return '#8B4513'
    if (obj.name.includes('Кровать')) return '#4169E1'
    if (obj.name.includes('Стол')) return '#D2691E'
    if (obj.name.includes('Стул')) return '#CD853F'
    return '#95a5a6'
  }

  return (
    <mesh 
      position={position} 
      rotation={rotation} 
      castShadow 
      receiveShadow
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
    >
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={obj.color || getColor()} />
    </mesh>
  )
}

function Wall3D({ wall, allWalls, hideWalls }: { wall: Wall; allWalls: Wall[]; hideWalls?: boolean }) {
  const WALL_HEIGHT_MM = 2600 // Высота стены в мм
  const WALL_THICKNESS_MM = 200 // Толщина стены в мм (по умолчанию 200мм для видимости)
  const PX_TO_M = 0.02 // 1 пиксель = 0.02 метра (20мм)
  
  const { position, rotation, length, height, thickness, color, startOffset, endOffset } = useMemo(() => {
    const dx = wall.x2 - wall.x1
    const dy = wall.y2 - wall.y1
    const lengthPx = Math.sqrt(dx * dx + dy * dy)
    
    // Пропускаем стены нулевой длины
    if (lengthPx < 0.1) {
      return {
        position: [0, 0, 0] as [number, number, number],
        rotation: [0, 0, 0] as [number, number, number],
        length: 0,
        height: 0,
        thickness: 0,
        color: '#8B7355',
        startOffset: 0,
        endOffset: 0,
      }
    }
    
    const angle = Math.atan2(dy, dx)
    
    // Проверяем, сколько стен соединено в начале и конце этой стены
    const startPoint = { x: wall.x1, y: wall.y1 }
    const endPoint = { x: wall.x2, y: wall.y2 }
    const threshold = 5 // Порог соединения в пикселях
    
    let startConnections = 0
    let endConnections = 0
    
    allWalls.forEach((otherWall) => {
      if (otherWall.id === wall.id) return
      
      const distToStart1 = Math.sqrt(Math.pow(startPoint.x - otherWall.x1, 2) + Math.pow(startPoint.y - otherWall.y1, 2))
      const distToStart2 = Math.sqrt(Math.pow(startPoint.x - otherWall.x2, 2) + Math.pow(startPoint.y - otherWall.y2, 2))
      const distToEnd1 = Math.sqrt(Math.pow(endPoint.x - otherWall.x1, 2) + Math.pow(endPoint.y - otherWall.y1, 2))
      const distToEnd2 = Math.sqrt(Math.pow(endPoint.x - otherWall.x2, 2) + Math.pow(endPoint.y - otherWall.y2, 2))
      
      if (distToStart1 < threshold || distToStart2 < threshold) {
        startConnections++
      }
      if (distToEnd1 < threshold || distToEnd2 < threshold) {
        endConnections++
      }
    })
    
    // Если в углу соединено 2+ стены, уменьшаем длину стены, чтобы избежать коллизий
    const thicknessPx = wall.thickness || (WALL_THICKNESS_MM / 20)
    const thicknessM = Math.max(thicknessPx * PX_TO_M, 0.1)
    const offsetM = thicknessM / 2 // Смещение для избежания коллизий
    
    const startOffsetM = startConnections >= 2 ? offsetM : 0
    const endOffsetM = endConnections >= 2 ? offsetM : 0
    
    // КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Точная конвертация координат из 2D в 3D
    // Берем координаты ТОЧНО из 2D плана и конвертируем в метры
    const x1M = wall.x1 * PX_TO_M
    const z1M = wall.y1 * PX_TO_M  // В Three.js Z - это глубина (было Y в 2D)
    const x2M = wall.x2 * PX_TO_M
    const z2M = wall.y2 * PX_TO_M
    
    // Вычисляем направление стены
    const dirX = (x2M - x1M) / lengthPx
    const dirZ = (z2M - z1M) / lengthPx
    
    // Смещаем начальную и конечную точки
    const adjustedX1 = x1M + dirX * startOffsetM
    const adjustedZ1 = z1M + dirZ * startOffsetM
    const adjustedX2 = x2M - dirX * endOffsetM
    const adjustedZ2 = z2M - dirZ * endOffsetM
    
    // Центр стены для позиционирования mesh
    const centerXM = (adjustedX1 + adjustedX2) / 2
    const centerZM = (adjustedZ1 + adjustedZ2) / 2
    
    const adjustedLengthM = Math.sqrt(
      Math.pow(adjustedX2 - adjustedX1, 2) + Math.pow(adjustedZ2 - adjustedZ1, 2)
    )
    
    // Высота стены: если указана в мм, конвертируем, иначе используем стандартную
    const heightM = wall.height ? (wall.height / 1000) : (WALL_HEIGHT_MM / 1000)
    
    const wallColor = wall.color || '#8B7355'
    
    // Позиция mesh: центр стены по X и Z, центр по высоте по Y
    // В Three.js: X - вправо, Y - вверх, Z - вперед/назад
    // Если hideWalls=true, делаем стены ниже (0.1м вместо полной высоты)
    const finalHeight = hideWalls ? 0.1 : heightM
    const finalY = hideWalls ? 0.05 : heightM / 2
    
    return {
      position: [centerXM, finalY, centerZM] as [number, number, number],
      rotation: [0, angle, 0] as [number, number, number],
      length: adjustedLengthM,
      height: finalHeight,
      thickness: thicknessM,
      color: wallColor,
      startOffset: startOffsetM,
      endOffset: endOffsetM,
    }
  }, [wall, allWalls, hideWalls])

  // Не рендерим стены нулевой длины
  if (length === 0) {
    return null
  }

  return (
    <mesh 
      position={position} 
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[length, height, thickness]} />
      <meshStandardMaterial 
        color={color} 
        roughness={0.5}
        metalness={0.1}
        flatShading={false}
      />
    </mesh>
  )
}

function Room3D({ room }: { room: Room }) {
  const PX_TO_M = 0.02 // 1 пиксель = 0.02 метра
  
  const { position, width, height, color } = useMemo(() => {
    // Конвертируем пиксели напрямую в метры
    const widthM = room.width * PX_TO_M
    const heightM = room.height * PX_TO_M
    const xM = room.x * PX_TO_M
    const yM = room.y * PX_TO_M
    const floorColor = room.floorColor || '#D2B48C'
    
    return {
      position: [xM + widthM / 2, 0.01, yM + heightM / 2] as [number, number, number],
      width: widthM,
      height: heightM,
      color: floorColor,
    }
  }, [room])

  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial 
        color={color} 
        transparent 
        opacity={0.8}
        roughness={0.8}
      />
    </mesh>
  )
}

function Roof3D({ wall, allWalls }: { wall: Wall; allWalls: Wall[] }) {
  const PX_TO_M = 0.02
  const WALL_HEIGHT_MM = 2600
  const ROOF_THICKNESS_MM = 300
  const ROOF_OVERHANG_MM = 500
  const ROOF_PITCH_DEG = 30 // Угол наклона крыши в градусах
  
  const roofType = wall.roofType || 'flat'
  const roofColor = wall.roofColor || '#8B7355'
  
  const { position, rotation, length, width, height, roofData } = useMemo(() => {
    const dx = wall.x2 - wall.x1
    const dy = wall.y2 - wall.y1
    const lengthPx = Math.sqrt(dx * dx + dy * dy)
    
    if (lengthPx < 0.1) {
      return {
        position: [0, 0, 0] as [number, number, number],
        rotation: [0, 0, 0] as [number, number, number],
        length: 0,
        width: 0,
        height: 0,
        roofData: null,
      }
    }
    
    const angle = Math.atan2(dy, dx)
    const lengthM = lengthPx * PX_TO_M
    const wallHeightM = (wall.height || WALL_HEIGHT_MM) / 1000
    const roofThicknessM = ROOF_THICKNESS_MM / 1000
    const wallThicknessM = (wall.thickness || 200) / 1000
    const roofOverhangM = ROOF_OVERHANG_MM / 1000
    const roofPitchRad = (ROOF_PITCH_DEG * Math.PI) / 180
    
    const roofWidthM = wallThicknessM + roofOverhangM * 2
    
    const x1M = wall.x1 * PX_TO_M
    const z1M = wall.y1 * PX_TO_M
    const x2M = wall.x2 * PX_TO_M
    const z2M = wall.y2 * PX_TO_M
    
    const centerXM = (x1M + x2M) / 2
    const centerZM = (z1M + z2M) / 2
    
    // Высота крыши в зависимости от типа
    let roofHeightM = 0
    if (roofType === 'gable' || roofType === 'hip') {
      roofHeightM = (roofWidthM / 2) * Math.tan(roofPitchRad)
    } else if (roofType === 'shed') {
      roofHeightM = roofWidthM * Math.tan(roofPitchRad)
    } else if (roofType === 'mansard') {
      roofHeightM = roofWidthM * Math.tan(roofPitchRad) * 0.7
    }
    
    return {
      position: [centerXM, wallHeightM + roofHeightM / 2, centerZM] as [number, number, number],
      rotation: [0, angle, 0] as [number, number, number],
      length: lengthM + roofOverhangM * 2,
      width: roofWidthM,
      height: roofThicknessM,
      roofData: {
        roofType,
        roofHeightM,
        roofPitchRad,
        wallHeightM,
      },
    }
  }, [wall, allWalls, roofType])
  
  if (length === 0 || !roofData) {
    return null
  }
  
  // Рендерим крышу в зависимости от типа
  if (roofType === 'flat') {
    return (
      <mesh 
        position={position} 
        rotation={rotation}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, height, width]} />
        <meshStandardMaterial 
          color={roofColor} 
          roughness={0.7}
          metalness={0.05}
        />
      </mesh>
    )
  } else if (roofType === 'gable') {
    // Двускатная крыша - используем простую треугольную призму
    // Создаем геометрию для треугольной призмы
    const geometry = useMemo(() => {
      const geom = new THREE.BufferGeometry()
      const vertices = new Float32Array([
        // Основание треугольника (низ)
        -length / 2, 0, -width / 2,
        length / 2, 0, -width / 2,
        length / 2, 0, width / 2,
        -length / 2, 0, width / 2,
        // Вершина треугольника (верх)
        0, roofData.roofHeightM * 2, 0,
      ])
      const indices = new Uint16Array([
        0, 1, 4, // Левая сторона
        1, 2, 4, // Передняя сторона
        2, 3, 4, // Правая сторона
        3, 0, 4, // Задняя сторона
        0, 1, 2, 0, 2, 3, // Основание
      ])
      geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
      geom.setIndex(new THREE.BufferAttribute(indices, 1))
      geom.computeVertexNormals()
      return geom
    }, [length, width, roofData.roofHeightM])
    
    return (
      <mesh 
        position={[position[0], roofData.wallHeightM, position[2]]} 
        rotation={[0, rotation[1], 0]}
        castShadow
        receiveShadow
        geometry={geometry}
      >
        <meshStandardMaterial 
          color={roofColor} 
          roughness={0.7}
          metalness={0.05}
        />
      </mesh>
    )
  } else if (roofType === 'shed') {
    // Односкатная крыша - наклонная плоскость
    return (
      <mesh 
        position={[position[0], roofData.wallHeightM + roofData.roofHeightM / 2, position[2]]} 
        rotation={[roofData.roofPitchRad, rotation[1], 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, height, width]} />
        <meshStandardMaterial 
          color={roofColor} 
          roughness={0.7}
          metalness={0.05}
        />
      </mesh>
    )
  } else {
    // Для остальных типов используем плоскую крышу
    return (
      <mesh 
        position={position} 
        rotation={rotation}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, height, width]} />
        <meshStandardMaterial 
          color={roofColor} 
          roughness={0.7}
          metalness={0.05}
        />
      </mesh>
    )
  }
}

// Настройка камеры
function CameraSetup({ position }: { position: [number, number, number] }) {
  const { camera } = useThree()
  
  useEffect(() => {
    if (camera && camera instanceof THREE.PerspectiveCamera) {
      camera.position.set(...position)
      camera.fov = 60
      camera.near = 0.1
      camera.far = 1000
      camera.updateProjectionMatrix()
    }
  }, [camera, position])
  
  return null
}

// Простая реализация OrbitControls без @react-three/drei
function OrbitControlsManual({ target, gizmoActive }: { target: [number, number, number]; gizmoActive: boolean }) {
  const { camera, gl } = useThree()
  const controlsRef = useRef<OrbitControls | null>(null)
  const savedTargetRef = useRef<THREE.Vector3 | null>(null)
  const savedCameraPositionRef = useRef<THREE.Vector3 | null>(null)
  const savedCameraQuaternionRef = useRef<THREE.Quaternion | null>(null)
  const isLockedRef = useRef(false)
  
  // Инициализация controls (только один раз)
  useEffect(() => {
    const domElement = gl.domElement as HTMLElement
    if (!domElement) {
      console.warn('Не удалось получить domElement для OrbitControls')
      return
    }
    
    // Если controls не существует, создаем его
    if (!controlsRef.current && camera && gl && typeof gl === 'object' && 'domElement' in gl) {
      try {
        const controls = new OrbitControls(camera, domElement)
        if (Array.isArray(target) && target.length === 3) {
          controls.target.set(target[0], target[1], target[2])
        }
        controls.minDistance = 0.5
        controls.maxDistance = 50
        controls.enablePan = true
        controls.enableZoom = true
        controls.enableRotate = true
        controls.autoRotate = false
        controls.dampingFactor = 0.05
        controls.update()
        controlsRef.current = controls
        
        // Сохраняем ссылку на controls для доступа из других компонентов
        ;(domElement as any)._orbitControls = controls
      } catch (error) {
        console.error('Ошибка создания OrbitControls:', error)
      }
    }
    
    return () => {
      if (controlsRef.current) {
        controlsRef.current.dispose()
        controlsRef.current = null
        delete (domElement as any)._orbitControls
      }
    }
  }, [camera, gl])
  
  // Обработка активности гизмо - сохраняем состояние ДО активации
  useEffect(() => {
    if (!controlsRef.current) return
    
    if (gizmoActive && !isLockedRef.current) {
      // Сохраняем текущее состояние камеры и target ПЕРЕД отключением
      savedCameraPositionRef.current = camera.position.clone()
      savedCameraQuaternionRef.current = camera.quaternion.clone()
      savedTargetRef.current = controlsRef.current.target.clone()
      isLockedRef.current = true
      controlsRef.current.enabled = false
    } else if (!gizmoActive && isLockedRef.current) {
      // Восстанавливаем позицию камеры и target при деактивации
      if (savedCameraPositionRef.current && savedCameraQuaternionRef.current && savedTargetRef.current) {
        camera.position.copy(savedCameraPositionRef.current)
        camera.quaternion.copy(savedCameraQuaternionRef.current)
        controlsRef.current.target.copy(savedTargetRef.current)
        camera.updateMatrixWorld()
        controlsRef.current.update()
        savedCameraPositionRef.current = null
        savedCameraQuaternionRef.current = null
        savedTargetRef.current = null
      }
      isLockedRef.current = false
      controlsRef.current.enabled = true
    }
  }, [gizmoActive, camera])
  
  // Обновление target только когда гизмо не активно и controls существует
  useEffect(() => {
    if (!controlsRef.current || gizmoActive || isLockedRef.current) return
    
    // Обновляем target только если он действительно изменился
    if (Array.isArray(target) && target.length === 3) {
      const currentTarget = controlsRef.current.target
      const newTarget = new THREE.Vector3(target[0], target[1], target[2])
      
      // Обновляем target только если он значительно отличается
      if (currentTarget.distanceTo(newTarget) > 0.01) {
        controlsRef.current.target.copy(newTarget)
        controlsRef.current.update()
      }
    }
  }, [target, gizmoActive])
  
  // КРИТИЧЕСКИ ВАЖНО: принудительно фиксируем камеру во время работы с гизмо
  useFrame(() => {
    if (gizmoActive && isLockedRef.current && savedCameraPositionRef.current && savedCameraQuaternionRef.current) {
      // Принудительно фиксируем камеру в сохраненной позиции
      camera.position.copy(savedCameraPositionRef.current)
      camera.quaternion.copy(savedCameraQuaternionRef.current)
      camera.updateMatrixWorld()
      
      // Также фиксируем target
      if (controlsRef.current && savedTargetRef.current) {
        controlsRef.current.target.copy(savedTargetRef.current)
      }
      
      // НЕ вызываем controls.update() - это может изменить камеру
      return
    }
    
    // Обновляем controls только когда гизмо не активно
    if (controlsRef.current && controlsRef.current.enabled && !gizmoActive) {
      controlsRef.current.update()
    }
  })
  
  return null
}

// Компонент сетки для 3D вида (как в 2D виде)
function Grid3D() {
  // В 2D: gridSize = 100мм * 0.05px/mm = 5px
  // В 3D: маленькие клетки = 100мм = 0.1м, большие = 500мм = 0.5м
  const smallGridSize = 0.1 // 100мм = 0.1м
  const largeGridSize = 0.5 // 500мм = 0.5м
  const gridSize = 200 // Размер сетки в метрах (200м в каждую сторону)
  
  // Создаем геометрию для больших линий
  const largeLinesGeometry = useMemo(() => {
    const points: THREE.Vector3[] = []
    
    // Вертикальные линии (по оси X)
    for (let i = -gridSize; i <= gridSize; i += largeGridSize) {
      points.push(new THREE.Vector3(i, 0.001, -gridSize))
      points.push(new THREE.Vector3(i, 0.001, gridSize))
    }
    
    // Горизонтальные линии (по оси Z)
    for (let i = -gridSize; i <= gridSize; i += largeGridSize) {
      points.push(new THREE.Vector3(-gridSize, 0.001, i))
      points.push(new THREE.Vector3(gridSize, 0.001, i))
    }
    
    const geometry = new THREE.BufferGeometry()
    geometry.setFromPoints(points)
    return geometry
  }, [])
  
  // Создаем геометрию для маленьких линий
  const smallLinesGeometry = useMemo(() => {
    const points: THREE.Vector3[] = []
    
    // Вертикальные линии (по оси X)
    for (let i = -gridSize; i <= gridSize; i += smallGridSize) {
      // Пропускаем большие линии
      if (Math.abs(i % largeGridSize) < 0.01) continue
      points.push(new THREE.Vector3(i, 0.001, -gridSize))
      points.push(new THREE.Vector3(i, 0.001, gridSize))
    }
    
    // Горизонтальные линии (по оси Z)
    for (let i = -gridSize; i <= gridSize; i += smallGridSize) {
      // Пропускаем большие линии
      if (Math.abs(i % largeGridSize) < 0.01) continue
      points.push(new THREE.Vector3(-gridSize, 0.001, i))
      points.push(new THREE.Vector3(gridSize, 0.001, i))
    }
    
    const geometry = new THREE.BufferGeometry()
    geometry.setFromPoints(points)
    return geometry
  }, [])
  
  return (
    <group>
      {/* Большие линии (темнее) */}
      <lineSegments geometry={largeLinesGeometry}>
        <lineBasicMaterial color="#b0b0b0" />
      </lineSegments>
      
      {/* Маленькие линии (светлее) */}
      <lineSegments geometry={smallLinesGeometry}>
        <lineBasicMaterial color="#d0d0d0" />
      </lineSegments>
    </group>
  )
}

import { useRef, useMemo, useState, useEffect } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { PlanObject } from '../types'

interface RotationGizmo3DProps {
  object: PlanObject
  onRotationChange: (axis: 'x' | 'y' | 'z', angle: number) => void
  onScaleChange?: (scale: number) => void
  onResetRotation?: () => void
}

// Глобальное состояние для отслеживания активности гизмо
let globalGizmoActive = false
const gizmoActiveListeners = new Set<(active: boolean) => void>()

export function setGizmoActive(active: boolean) {
  globalGizmoActive = active
  gizmoActiveListeners.forEach(listener => listener(active))
}

export function onGizmoActiveChange(listener: (active: boolean) => void) {
  gizmoActiveListeners.add(listener)
  return () => gizmoActiveListeners.delete(listener)
}

export default function RotationGizmo3D({ object, onRotationChange, onScaleChange, onResetRotation }: RotationGizmo3DProps) {
  const PX_TO_M = 0.02
  const gizmoRef = useRef<THREE.Group>(null)
  const [activeAxis, setActiveAxis] = useState<'x' | 'y' | 'z' | 'scale' | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isScaling, setIsScaling] = useState(false)
  const dragStartRef = useRef<{ x: number; y: number; distance: number; initialScale: number } | null>(null)
  const [realObjectPosition, setRealObjectPosition] = useState<[number, number, number] | null>(null)
  const { camera, gl, scene } = useThree()
  
  // Сохраняем состояние controls до блокировки
  const savedControlsStateRef = useRef<{ 
    enabled: boolean
    cameraPosition?: THREE.Vector3
    target?: THREE.Vector3
  } | null>(null)
  
  // Обновляем глобальное состояние активности гизмо
  useEffect(() => {
    const isActive = isDragging || isScaling
    setGizmoActive(isActive)
  }, [isDragging, isScaling])
  
  // Получаем реальную позицию объекта из сцены для STL объектов
  useFrame(() => {
    if (!object.stlFile || !gizmoRef.current) return
    
    // Ищем mesh объекта в сцене
    let foundMesh: THREE.Mesh | null = null
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.userData?.objectId === object.id) {
        foundMesh = child
      }
    })
    
    if (foundMesh) {
      // Получаем мировую позицию объекта
      const worldPosition = new THREE.Vector3()
      foundMesh.getWorldPosition(worldPosition)
      setRealObjectPosition([worldPosition.x, worldPosition.y, worldPosition.z])
    }
  })
  
  const { position } = useMemo(() => {
    const xM = object.x * PX_TO_M
    const zM = object.y * PX_TO_M
    const widthM = object.width * PX_TO_M
    const heightM = object.height * PX_TO_M
    
    // Позиция в центре объекта (используем ту же логику, что и для объектов)
    // В 3D: X - вправо, Y - вверх, Z - вперед/назад
    // В 2D: x -> X (3D), y -> Z (3D), height -> Y (3D)
    
    // Для двери: position: [centerXM, doorHeightM / 2, centerZM]
    // где centerXM = (obj.x + obj.width / 2) * PX_TO_M
    // и centerZM = (obj.y + obj.height / 2) * PX_TO_M
    if (object.name === 'Дверь') {
      const DOOR_HEIGHT_MM = 2000
      const doorHeightM = DOOR_HEIGHT_MM / 1000
      const centerXM = (object.x + object.width / 2) * PX_TO_M
      const centerZM = (object.y + object.height / 2) * PX_TO_M
      return [centerXM, doorHeightM / 2, centerZM] as [number, number, number]
    }
    
    // Для STL объектов: используем точно такую же формулу, как в STLObject3D
    // position: [xM + widthM / 2, heightM / 2, zM]
    // После center() геометрия центрирована в (0,0,0), mesh позиционируется в этой позиции
    if (object.stlFile) {
      // Точная копия формулы из STLObject3D (строка 375)
      const centerXM = xM + widthM / 2
      const centerYM = heightM / 2
      const centerZM = zM
      return [centerXM, centerYM, centerZM] as [number, number, number]
    }
    
    // Для мебели: position: [xM + widthM / 2, heightM / 2, zM + depthM / 2]
    const centerXM = xM + widthM / 2
    const centerYM = heightM / 2
    const depthM = Math.max(widthM, heightM) * 0.5 // Та же формула, что и в Furniture3D
    const centerZM = zM + depthM / 2
    
    return [centerXM, centerYM, centerZM] as [number, number, number]
  }, [object.x, object.y, object.width, object.height, object.type, object.stlFile, object.name])
  
  // Для STL объектов используем реальную позицию из сцены, если доступна
  const realPosition = useMemo(() => {
    if (object.stlFile && realObjectPosition) {
      return realObjectPosition
    }
    return position
  }, [object.stlFile, realObjectPosition, position])
  
  // Вычисляем размер объекта для определения размера гизмо
  const objectSize = useMemo(() => {
    const widthM = object.width * PX_TO_M
    const heightM = object.height * PX_TO_M
    const depthM = object.stlFile ? Math.max(widthM, heightM) * 0.5 : Math.max(widthM, heightM) * 0.5
    return Math.max(widthM, heightM, depthM)
  }, [object.width, object.height, object.stlFile])
  
  // Радиус гизмо - больше чем объект (минимум 1.2м, или 1.5x размера объекта)
  const radius = Math.max(1.2, objectSize * 1.5)
  const lineWidth = 0.06
  const outerRadius = radius + 0.2
  
  const handlePointerDown = (e: any, axis: 'x' | 'y' | 'z' | 'scale') => {
    // КРИТИЧЕСКИ ВАЖНО: останавливаем все события ДО того, как OrbitControls их получит
    e.stopPropagation()
    e.stopImmediatePropagation?.()
    if (e.nativeEvent) {
      e.nativeEvent.stopPropagation()
      e.nativeEvent.stopImmediatePropagation?.()
    }
    e.preventDefault?.()
    if (e.nativeEvent) {
      e.nativeEvent.preventDefault?.()
    }
    
    setActiveAxis(axis)
    if (axis === 'scale') {
      setIsScaling(true)
    } else {
      setIsDragging(true)
    }
    
    // Отключаем OrbitControls при взаимодействии с гизмо - это фиксирует камеру
    const domElement = gl.domElement as HTMLElement
    const controls = domElement && (domElement as any)._orbitControls
    
    if (controls) {
      // Сохраняем текущее состояние камеры и controls
      savedControlsStateRef.current = { 
        enabled: controls.enabled,
        // Сохраняем текущие позиции камеры и target, чтобы не потерять их
        cameraPosition: camera.position.clone(),
        target: controls.target.clone()
      }
      
      // Полностью отключаем controls (но НЕ меняем target и НЕ вызываем update, чтобы камера не прыгала)
      controls.enabled = false
      // КРИТИЧЕСКИ ВАЖНО: НЕ вызываем controls.update() и НЕ меняем controls.target - это предотвратит прыжки камеры
      // Камера будет зафиксирована в OrbitControlsManual через useFrame
    }
    
    if (domElement) {
      // Блокируем все события мыши на canvas
      domElement.style.pointerEvents = 'none'
      domElement.setAttribute('data-gizmo-active', 'true')
      
      // ДОПОЛНИТЕЛЬНО: блокируем события на уровне DOM, чтобы OrbitControls их не получил
      const blockEvents = (event: Event) => {
        event.stopPropagation()
        event.stopImmediatePropagation()
        event.preventDefault()
        return false
      }
      
      // Сохраняем обработчики для последующего удаления
      ;(domElement as any)._gizmoBlockers = {
        mousedown: blockEvents,
        mousemove: blockEvents,
        mouseup: blockEvents,
        touchstart: blockEvents,
        touchmove: blockEvents,
        touchend: blockEvents,
      }
      
      // Добавляем обработчики в capture phase (до того, как OrbitControls их получит)
      domElement.addEventListener('mousedown', blockEvents, true)
      domElement.addEventListener('mousemove', blockEvents, true)
      domElement.addEventListener('mouseup', blockEvents, true)
      domElement.addEventListener('touchstart', blockEvents, true)
      domElement.addEventListener('touchmove', blockEvents, true)
      domElement.addEventListener('touchend', blockEvents, true)
    }
    
    // Получаем координаты из события
    if (domElement) {
      const rect = domElement.getBoundingClientRect()
      const pointer = e.pointer || {}
      const clientX = pointer.x !== undefined ? pointer.x + rect.left : e.clientX || 0
      const clientY = pointer.y !== undefined ? pointer.y + rect.top : e.clientY || 0
      
      // Для масштабирования сохраняем начальный размер объекта
      if (axis === 'scale') {
        const currentWidth = object.width
        const currentHeight = object.height
        const initialSize = Math.max(currentWidth, currentHeight)
        dragStartRef.current = { 
          x: clientX, 
          y: clientY,
          distance: 0,
          initialScale: initialSize
        }
      } else {
        dragStartRef.current = { 
          x: clientX, 
          y: clientY,
          distance: 0,
          initialScale: 0
        }
      }
    } else {
      // Для масштабирования сохраняем начальный размер объекта
      if (axis === 'scale') {
        const currentWidth = object.width
        const currentHeight = object.height
        const initialSize = Math.max(currentWidth, currentHeight)
        dragStartRef.current = { 
          x: e.clientX || 0, 
          y: e.clientY || 0,
          distance: 0,
          initialScale: initialSize
        }
      } else {
        dragStartRef.current = { 
          x: e.clientX || 0, 
          y: e.clientY || 0,
          distance: 0,
          initialScale: 0
        }
      }
    }
  }
  
  useEffect(() => {
    if ((!isDragging && !isScaling) || !activeAxis) {
      // Если не перетаскиваем, разблокируем события, но НЕ включаем controls здесь
      // Controls будет включен автоматически в OrbitControlsManual при изменении gizmoActive
      const domElement = gl.domElement as HTMLElement
      if (domElement) {
        domElement.style.pointerEvents = 'auto'
        domElement.removeAttribute('data-gizmo-active')
        
        // Удаляем блокирующие обработчики, если они остались
        const blockers = (domElement as any)._gizmoBlockers
        if (blockers) {
          const options = { capture: true, passive: false } as AddEventListenerOptions
          domElement.removeEventListener('mousedown', blockers.mousedown, options)
          domElement.removeEventListener('mousemove', blockers.mousemove, options)
          domElement.removeEventListener('mouseup', blockers.mouseup, options)
          domElement.removeEventListener('touchstart', blockers.touchstart, options)
          domElement.removeEventListener('touchmove', blockers.touchmove, options)
          domElement.removeEventListener('touchend', blockers.touchend, options)
          delete (domElement as any)._gizmoBlockers
        }
      }
      return
    }
    
    // Блокируем события мыши на window уровне, чтобы OrbitControls не реагировал
    const handleMouseDown = (e: MouseEvent) => {
      if (isDragging || isScaling) {
        e.stopPropagation()
        e.stopImmediatePropagation()
        e.preventDefault()
      }
    }
    
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return
      
      // Предотвращаем обработку события OrbitControls
      e.stopPropagation()
      e.stopImmediatePropagation()
      e.preventDefault()
      
      if (activeAxis === 'scale' && isScaling && onScaleChange && dragStartRef.current.initialScale > 0) {
        // Масштабирование: используем вертикальное движение мыши
        const deltaY = dragStartRef.current.y - e.clientY // Инвертируем: вверх = увеличить
        
        // Чувствительность масштабирования
        const sensitivity = 0.5
        const scaleDelta = deltaY * sensitivity
        
        // Вычисляем новый размер на основе начального размера
        const newSize = Math.max(10, dragStartRef.current.initialScale + scaleDelta) // Минимум 10px
        const scaleFactor = newSize / dragStartRef.current.initialScale
        
        onScaleChange(scaleFactor)
        
        // Обновляем только позицию мыши, начальный размер не меняем
        dragStartRef.current = { 
          x: e.clientX, 
          y: e.clientY,
          distance: dragStartRef.current.distance,
          initialScale: dragStartRef.current.initialScale
        }
      } else if (isDragging) {
        const deltaX = e.clientX - dragStartRef.current.x
        const deltaY = e.clientY - dragStartRef.current.y
        
        // Правильное соответствие осей (исправлено - поменяны местами X и Y):
        // X ось (красная, вертикальная дуга в плоскости YZ) - вращение вокруг X, используем горизонтальное движение мыши
        // Y ось (зеленая, горизонтальная дуга в плоскости XZ) - вращение вокруг Y, используем вертикальное движение мыши  
        // Z ось (синяя, дуга в плоскости XY) - вращение вокруг Z, используем вертикальное движение мыши
        let delta = 0
        if (activeAxis === 'x') {
          delta = deltaX // Горизонтальное движение для вращения вокруг X
        } else if (activeAxis === 'y') {
          delta = -deltaY // Вертикальное движение для вращения вокруг Y
        } else if (activeAxis === 'z') {
          delta = -deltaY // Вертикальное движение для вращения вокруг Z
        }
        
        // Чувствительность вращения
        const sensitivity = 0.5
        const angleDelta = delta * sensitivity
        
        // Получаем текущий угол
        let currentAngle = 0
        if (activeAxis === 'x') {
          currentAngle = object.rotationX || 0
        } else if (activeAxis === 'y') {
          currentAngle = object.rotationY !== undefined ? object.rotationY : (object.rotation || 0)
        } else if (activeAxis === 'z') {
          currentAngle = object.rotationZ || 0
        }
        
        // Привязка к углам (45, 90, 180 градусов)
        const snapAngles = [0, 45, 90, 135, 180, 225, 270, 315]
        const newAngleRaw = ((currentAngle + angleDelta) % 360 + 360) % 360
        
        // Находим ближайший угол для привязки (если близко к нему)
        let newAngle = newAngleRaw
        const snapThreshold = 5 // градусов
        for (const snapAngle of snapAngles) {
          const diff = Math.abs(newAngleRaw - snapAngle)
          if (diff < snapThreshold || diff > 360 - snapThreshold) {
            newAngle = snapAngle
            break
          }
        }
        
        onRotationChange(activeAxis as 'x' | 'y' | 'z', newAngle)
        
        dragStartRef.current = { 
          x: e.clientX, 
          y: e.clientY,
          distance: dragStartRef.current.distance,
          initialScale: dragStartRef.current.initialScale
        }
      }
    }
    
    const handleMouseUp = (e: MouseEvent) => {
      e.stopPropagation()
      e.stopImmediatePropagation()
      e.preventDefault()
      
      setIsDragging(false)
      setIsScaling(false)
      setActiveAxis(null)
      dragStartRef.current = null
      
      // НЕ включаем controls здесь - это сделает OrbitControlsManual при изменении gizmoActive
      // Просто очищаем сохраненное состояние
      savedControlsStateRef.current = null
      
      const domElement = gl.domElement as HTMLElement
      if (domElement) {
        domElement.style.pointerEvents = 'auto'
        domElement.removeAttribute('data-gizmo-active')
        
        // Удаляем блокирующие обработчики
        const blockers = (domElement as any)._gizmoBlockers
        if (blockers) {
          const options = { capture: true, passive: false } as AddEventListenerOptions
          domElement.removeEventListener('mousedown', blockers.mousedown, options)
          domElement.removeEventListener('mousemove', blockers.mousemove, options)
          domElement.removeEventListener('mouseup', blockers.mouseup, options)
          domElement.removeEventListener('touchstart', blockers.touchstart, options)
          domElement.removeEventListener('touchmove', blockers.touchmove, options)
          domElement.removeEventListener('touchend', blockers.touchend, options)
          delete (domElement as any)._gizmoBlockers
        }
      }
    }
    
    // КРИТИЧЕСКИ ВАЖНО: блокируем события на уровне domElement ДО того, как OrbitControls их получит
    const domElement = gl.domElement as HTMLElement
    
    // Полностью отключаем OrbitControls (это уже сделано в handlePointerDown, но делаем еще раз для надежности)
    const controls = domElement && (domElement as any)._orbitControls
    if (controls) {
      controls.enabled = false
      // КРИТИЧЕСКИ ВАЖНО: НЕ вызываем controls.update() - камера будет зафиксирована в OrbitControlsManual
    }
    
    const blockEvents = (e: Event) => {
      e.stopPropagation()
      e.stopImmediatePropagation()
      e.preventDefault()
      return false
    }
    
    // Добавляем блокирующие обработчики в capture phase на domElement (самый ранний этап)
    // Это должно перехватить события ДО того, как OrbitControls их получит
    const options = { capture: true, passive: false } as AddEventListenerOptions
    domElement.addEventListener('mousedown', blockEvents, options)
    domElement.addEventListener('mousemove', blockEvents, options)
    domElement.addEventListener('mouseup', blockEvents, options)
    domElement.addEventListener('touchstart', blockEvents, options)
    domElement.addEventListener('touchmove', blockEvents, options)
    domElement.addEventListener('touchend', blockEvents, options)
    
    // Также используем window для обработки событий мыши (для логики вращения)
    window.addEventListener('mousedown', handleMouseDown, true)
    window.addEventListener('mousemove', handleMouseMove, true)
    window.addEventListener('mouseup', handleMouseUp, true)
    
    return () => {
      // НЕ включаем controls здесь - это сделает OrbitControlsManual при изменении gizmoActive
      // Просто удаляем блокирующие обработчики
      
      // Удаляем блокирующие обработчики с domElement
      domElement.removeEventListener('mousedown', blockEvents, options)
      domElement.removeEventListener('mousemove', blockEvents, options)
      domElement.removeEventListener('mouseup', blockEvents, options)
      domElement.removeEventListener('touchstart', blockEvents, options)
      domElement.removeEventListener('touchmove', blockEvents, options)
      domElement.removeEventListener('touchend', blockEvents, options)
      
      // Удаляем обработчики с window
      window.removeEventListener('mousedown', handleMouseDown, true)
      window.removeEventListener('mousemove', handleMouseMove, true)
      window.removeEventListener('mouseup', handleMouseUp, true)
    }
  }, [isDragging, isScaling, activeAxis, object, onRotationChange, onScaleChange, gl])
  
  const handlePointerUp = (e: any) => {
    e.stopPropagation()
    e.stopImmediatePropagation?.()
    if (e.nativeEvent) {
      e.nativeEvent.stopPropagation()
      e.nativeEvent.stopImmediatePropagation?.()
    }
    e.preventDefault?.()
    if (e.nativeEvent) {
      e.nativeEvent.preventDefault?.()
    }
    
    setIsDragging(false)
    setIsScaling(false)
    setActiveAxis(null)
    dragStartRef.current = null
    
    // НЕ включаем controls здесь - это сделает OrbitControlsManual при изменении gizmoActive
    // Просто очищаем сохраненное состояние
    savedControlsStateRef.current = null
    
    const domElement = gl.domElement as HTMLElement
    if (domElement) {
      domElement.style.pointerEvents = 'auto'
      domElement.removeAttribute('data-gizmo-active')
      
      // Удаляем блокирующие обработчики
      const blockers = (domElement as any)._gizmoBlockers
      if (blockers) {
        domElement.removeEventListener('mousedown', blockers.mousedown, true)
        domElement.removeEventListener('mousemove', blockers.mousemove, true)
        domElement.removeEventListener('mouseup', blockers.mouseup, true)
        domElement.removeEventListener('touchstart', blockers.touchstart, true)
        domElement.removeEventListener('touchmove', blockers.touchmove, true)
        domElement.removeEventListener('touchend', blockers.touchend, true)
        delete (domElement as any)._gizmoBlockers
      }
    }
  }
  
  return (
    <group 
      ref={gizmoRef} 
      position={realPosition}
    >
      {/* Внешний белый круг (фон) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[outerRadius - 0.05, outerRadius + 0.05, 64]} />
        <meshStandardMaterial 
          color="#ffffff" 
          side={THREE.DoubleSide}
          transparent
          opacity={0.9}
        />
      </mesh>
      
      {/* Центральная белая точка */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      
      {/* Ось X (красная) - вертикальная дуга в плоскости YZ (вращение вокруг X) */}
      <group 
        rotation={[0, Math.PI / 2, 0]}
        onPointerDown={(e) => {
          // КРИТИЧЕСКИ ВАЖНО: блокируем события ДО обработки
          e.stopPropagation()
          // Отключаем OrbitControls СРАЗУ
          const domElement = gl.domElement as HTMLElement
          const controls = domElement && (domElement as any)._orbitControls
          if (controls) {
            controls.enabled = false
          }
          handlePointerDown(e, 'x')
        }}
        onPointerUp={handlePointerUp}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (!isDragging) {
            document.body.style.cursor = 'grab'
          }
        }}
        onPointerOut={() => {
          if (!isDragging) {
            document.body.style.cursor = 'default'
          }
        }}
      >
        <mesh>
          <torusGeometry args={[radius, lineWidth, 16, 64, Math.PI * 2]} />
          <meshStandardMaterial 
            color={activeAxis === 'x' ? "#ff6666" : "#ff0000"} 
            emissive={activeAxis === 'x' ? "#ff0000" : "#000000"}
            emissiveIntensity={activeAxis === 'x' ? 0.5 : 0}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Стрелка на оси X - указывает в направлении положительного вращения (по правилу правой руки) */}
        {/* Конус по умолчанию направлен вверх по Y, после поворота группы на 90° вокруг Y нужно повернуть на 90° вокруг X чтобы указать в направлении +Y */}
        <mesh position={[0, radius, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.08, 0.15, 8]} />
          <meshStandardMaterial color={activeAxis === 'x' ? "#ff6666" : "#ff0000"} />
        </mesh>
        {/* Засечки с градусами на оси X */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
          const angleRad = (angle * Math.PI) / 180
          const y = Math.cos(angleRad) * radius
          const z = Math.sin(angleRad) * radius
          return (
            <mesh key={angle} position={[0, y, z]} rotation={[0, 0, 0]}>
              <boxGeometry args={[0.02, 0.1, 0.02]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          )
        })}
      </group>
      
      {/* Ось Y (зеленая) - горизонтальная дуга в плоскости XZ (вращение вокруг Y) */}
      <group 
        rotation={[Math.PI / 2, 0, 0]}
        onPointerDown={(e) => {
          e.stopPropagation()
          const domElement = gl.domElement as HTMLElement
          const controls = domElement && (domElement as any)._orbitControls
          if (controls) {
            controls.enabled = false
          }
          handlePointerDown(e, 'y')
        }}
        onPointerUp={handlePointerUp}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (!isDragging) {
            document.body.style.cursor = 'grab'
          }
        }}
        onPointerOut={() => {
          if (!isDragging) {
            document.body.style.cursor = 'default'
          }
        }}
      >
        <mesh>
          <torusGeometry args={[radius, lineWidth, 16, 64, Math.PI * 2]} />
          <meshStandardMaterial 
            color={activeAxis === 'y' ? "#66ff66" : "#00ff00"} 
            emissive={activeAxis === 'y' ? "#00ff00" : "#000000"}
            emissiveIntensity={activeAxis === 'y' ? 0.5 : 0}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Стрелка на оси Y - указывает в направлении положительного вращения (по правилу правой руки) */}
        {/* Конус по умолчанию направлен вверх по Y, после поворота группы на 90° вокруг X нужно повернуть на -90° вокруг Z чтобы указать в направлении +X */}
        <mesh position={[radius, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.08, 0.15, 8]} />
          <meshStandardMaterial color={activeAxis === 'y' ? "#66ff66" : "#00ff00"} />
        </mesh>
        {/* Засечки с градусами на оси Y */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
          const angleRad = (angle * Math.PI) / 180
          const x = Math.cos(angleRad) * radius
          const z = Math.sin(angleRad) * radius
          return (
            <mesh key={angle} position={[x, 0, z]} rotation={[0, 0, 0]}>
              <boxGeometry args={[0.02, 0.1, 0.02]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          )
        })}
      </group>
      
      {/* Ось Z (синяя) - дуга в плоскости XY (вращение вокруг Z) */}
      <group 
        rotation={[0, 0, 0]}
        onPointerDown={(e) => {
          e.stopPropagation()
          const domElement = gl.domElement as HTMLElement
const controls = domElement && (domElement as any)._orbitControls
          if (controls) {
            controls.enabled = false
          }
          handlePointerDown(e, 'z')
        }}
        onPointerUp={handlePointerUp}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (!isDragging) {
            document.body.style.cursor = 'grab'
          }
        }}
        onPointerOut={() => {
          if (!isDragging) {
            document.body.style.cursor = 'default'
          }
        }}
      >
        <mesh>
          <torusGeometry args={[radius, lineWidth, 16, 64, Math.PI * 2]} />
          <meshStandardMaterial 
            color={activeAxis === 'z' ? "#6666ff" : "#0000ff"} 
            emissive={activeAxis === 'z' ? "#0000ff" : "#000000"}
            emissiveIntensity={activeAxis === 'z' ? 0.5 : 0}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Стрелка на оси Z - указывает в направлении положительного вращения (по правилу правой руки) */}
        {/* Конус по умолчанию направлен вверх по Y, нужно повернуть на -90° вокруг Z чтобы указать в направлении +X (положительное вращение вокруг Z идет от +X к +Y) */}
        <mesh position={[radius, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.08, 0.15, 8]} />
          <meshStandardMaterial color={activeAxis === 'z' ? "#6666ff" : "#0000ff"} />
        </mesh>
        {/* Засечки с градусами на оси Z */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
          const angleRad = (angle * Math.PI) / 180
          const x = Math.cos(angleRad) * radius
          const y = Math.sin(angleRad) * radius
          return (
            <mesh key={angle} position={[x, y, 0]} rotation={[0, 0, 0]}>
              <boxGeometry args={[0.02, 0.1, 0.02]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          )
        })}
      </group>
      
      {/* Контролы масштабирования - кубы на осях */}
      {onScaleChange && (
        <>
          {/* Куб на оси X */}
          <mesh 
            position={[radius + 0.3, 0, 0]}
            onPointerDown={(e) => handlePointerDown(e, 'scale')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isScaling) {
                document.body.style.cursor = 'ns-resize'
              }
            }}
            onPointerOut={() => {
              if (!isScaling) {
                document.body.style.cursor = 'default'
              }
            }}
          >
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial 
              color={isScaling ? "#ffff00" : "#ffaa00"} 
              emissive={isScaling ? "#ffff00" : "#ffaa00"}
              emissiveIntensity={isScaling ? 0.8 : 0.3}
            />
          </mesh>
          
          {/* Куб на оси Y */}
          <mesh 
            position={[0, radius + 0.3, 0]}
            onPointerDown={(e) => {
              e.stopPropagation()
              const domElement = gl.domElement as HTMLElement
const controls = domElement && (domElement as any)._orbitControls
              if (controls) {
                controls.enabled = false
              }
              handlePointerDown(e, 'scale')
            }}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isScaling) {
                document.body.style.cursor = 'ns-resize'
              }
            }}
            onPointerOut={() => {
              if (!isScaling) {
                document.body.style.cursor = 'default'
              }
            }}
          >
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial 
              color={isScaling ? "#ffff00" : "#ffaa00"} 
              emissive={isScaling ? "#ffff00" : "#ffaa00"}
              emissiveIntensity={isScaling ? 0.8 : 0.3}
            />
          </mesh>
          
          {/* Куб на оси Z */}
          <mesh 
            position={[0, 0, radius + 0.3]}
            onPointerDown={(e) => {
              e.stopPropagation()
              const domElement = gl.domElement as HTMLElement
const controls = domElement && (domElement as any)._orbitControls
              if (controls) {
                controls.enabled = false
              }
              handlePointerDown(e, 'scale')
            }}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isScaling) {
                document.body.style.cursor = 'ns-resize'
              }
            }}
            onPointerOut={() => {
              if (!isScaling) {
                document.body.style.cursor = 'default'
              }
            }}
          >
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial 
              color={isScaling ? "#ffff00" : "#ffaa00"} 
              emissive={isScaling ? "#ffff00" : "#ffaa00"}
              emissiveIntensity={isScaling ? 0.8 : 0.3}
            />
          </mesh>
        </>
      )}
      
      {/* Кнопка сброса вращения */}
      {onResetRotation && (
        <mesh 
          position={[0, radius + 0.6, 0]}
          onPointerDown={(e) => {
            e.stopPropagation()
            onResetRotation()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'default'
          }}
        >
          <boxGeometry args={[0.3, 0.1, 0.1]} />
          <meshStandardMaterial 
            color="#888888" 
            emissive="#444444"
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
    </group>
  )
}

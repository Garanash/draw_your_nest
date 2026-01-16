import { useRef, useMemo, useState, useEffect } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { PlanObject } from '../types'

interface TransformGizmoProps {
  object: PlanObject
  mode: 'translate' | 'rotate' | 'scale'
  onTranslateChange?: (axis: 'x' | 'y' | 'z', delta: number) => void
  onRotationChange?: (axis: 'x' | 'y' | 'z', angle: number) => void
  onScaleChange?: (axis: 'x' | 'y' | 'z', scale: number) => void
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

export default function TransformGizmo({ 
  object, 
  mode,
  onTranslateChange,
  onRotationChange,
  onScaleChange,
  onResetRotation
}: TransformGizmoProps) {
  const PX_TO_M = 0.02
  const gizmoRef = useRef<THREE.Group>(null)
  const [activeAxis, setActiveAxis] = useState<'x' | 'y' | 'z' | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef<{ x: number; y: number; initialValue: number; initialScale: number } | null>(null)
  const [realObjectPosition, setRealObjectPosition] = useState<[number, number, number] | null>(null)
  const { camera, gl, scene, raycaster } = useThree()
  
  // Обновляем глобальное состояние активности гизмо
  useEffect(() => {
    setGizmoActive(isDragging)
  }, [isDragging])
  
  // Получаем реальную позицию объекта из сцены для STL объектов
  useFrame(() => {
    if (!object.stlFile || !gizmoRef.current) return
    
    let foundMesh: THREE.Mesh | null = null
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.userData?.objectId === object.id) {
        foundMesh = child
      }
    })
    
    if (foundMesh) {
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
    
    if (object.name === 'Дверь') {
      const DOOR_HEIGHT_MM = 2000
      const doorHeightM = DOOR_HEIGHT_MM / 1000
      const centerXM = (object.x + object.width / 2) * PX_TO_M
      const centerZM = (object.y + object.height / 2) * PX_TO_M
      return [centerXM, doorHeightM / 2, centerZM] as [number, number, number]
    }
    
    if (object.stlFile) {
      const centerXM = xM + widthM / 2
      const centerYM = heightM / 2
      const centerZM = zM
      return [centerXM, centerYM, centerZM] as [number, number, number]
    }
    
    const centerXM = xM + widthM / 2
    const centerYM = heightM / 2
    const depthM = Math.max(widthM, heightM) * 0.5
    const centerZM = zM + depthM / 2
    
    return [centerXM, centerYM, centerZM] as [number, number, number]
  }, [object.x, object.y, object.width, object.height, object.type, object.stlFile, object.name])
  
  const realPosition = useMemo(() => {
    if (object.stlFile && realObjectPosition) {
      return realObjectPosition
    }
    return position
  }, [object.stlFile, realObjectPosition, position])
  
  // Размер гизмо
  const gizmoSize = useMemo(() => {
    const widthM = object.width * PX_TO_M
    const heightM = object.height * PX_TO_M
    const depthM = object.stlFile ? Math.max(widthM, heightM) * 0.5 : Math.max(widthM, heightM) * 0.5
    return Math.max(0.5, Math.max(widthM, heightM, depthM) * 1.2)
  }, [object.width, object.height, object.stlFile])
  
  const arrowLength = gizmoSize * 0.8
  const arrowRadius = 0.03
  const coneHeight = 0.15
  const coneRadius = 0.08
  const ringRadius = gizmoSize * 0.9
  const ringWidth = 0.04
  
  const handlePointerDown = (e: any, axis: 'x' | 'y' | 'z') => {
    e.stopPropagation()
    e.stopImmediatePropagation?.()
    if (e.nativeEvent) {
      e.nativeEvent.stopPropagation()
      e.nativeEvent.stopImmediatePropagation?.()
    }
    e.preventDefault?.()
    
    setActiveAxis(axis)
    setIsDragging(true)
    
    // Отключаем OrbitControls
    const domElement = gl.domElement as HTMLElement
    const controls = domElement && (domElement as any)._orbitControls
    if (controls) {
      controls.enabled = false
    }
    
    // Блокируем события
    if (domElement) {
      domElement.style.pointerEvents = 'none'
      domElement.setAttribute('data-gizmo-active', 'true')
    }
    
    // Сохраняем начальное значение
    let initialValue = 0
    if (mode === 'translate') {
      if (axis === 'x') initialValue = object.x
      else if (axis === 'y') initialValue = object.y
      else if (axis === 'z') initialValue = 0 // Z не используется в 2D
    } else if (mode === 'rotate') {
      if (axis === 'x') initialValue = object.rotationX || 0
      else if (axis === 'y') initialValue = object.rotationY !== undefined ? object.rotationY : (object.rotation || 0)
      else if (axis === 'z') initialValue = object.rotationZ || 0
    } else if (mode === 'scale') {
      // Для масштабирования сохраняем начальный размер объекта
      if (axis === 'x') initialValue = object.width
      else if (axis === 'y') initialValue = object.height
      else if (axis === 'z') initialValue = Math.max(object.width, object.height)
    }
    
    const rect = domElement?.getBoundingClientRect()
    const pointer = e.pointer || {}
    const clientX = pointer.x !== undefined ? pointer.x + (rect?.left || 0) : e.clientX || 0
    const clientY = pointer.y !== undefined ? pointer.y + (rect?.top || 0) : e.clientY || 0
    
    dragStartRef.current = { 
      x: clientX, 
      y: clientY,
      initialValue,
      initialScale: mode === 'scale' ? 1.0 : 0 // Начальный масштаб всегда 1.0 (без изменений)
    }
  }
  
  useEffect(() => {
    if (!isDragging || !activeAxis) {
      const domElement = gl.domElement as HTMLElement
      if (domElement) {
        domElement.style.pointerEvents = 'auto'
        domElement.removeAttribute('data-gizmo-active')
      }
      return
    }
    
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStartRef.current) return
      
      e.stopPropagation()
      e.stopImmediatePropagation()
      e.preventDefault()
      
      const deltaX = e.clientX - dragStartRef.current.x
      const deltaY = e.clientY - dragStartRef.current.y
      
      if (mode === 'translate') {
        // Перемещение: используем движение мыши
        const sensitivity = 1.0
        let delta = 0
        
        if (activeAxis === 'x') {
          // Красная ось X - инвертируем для правильного направления
          delta = -deltaX * sensitivity
        } else if (activeAxis === 'y') {
          // Зеленая ось Y - используем вертикальное движение
          delta = -deltaY * sensitivity
        } else if (activeAxis === 'z') {
          // Синяя ось Z - используем вертикальное движение для глубины
          delta = -deltaY * sensitivity
        }
        
        // Конвертируем в метры для передачи в callback
        onTranslateChange?.(activeAxis, delta * PX_TO_M)
        
      } else if (mode === 'rotate') {
        // Вращение: используем движение мыши
        const sensitivity = 0.5
        let delta = 0
        
        if (activeAxis === 'x') {
          delta = deltaX * sensitivity
        } else if (activeAxis === 'y') {
          delta = -deltaY * sensitivity
        } else if (activeAxis === 'z') {
          delta = -deltaY * sensitivity
        }
        
        const currentAngle = activeAxis === 'x' 
          ? (object.rotationX || 0)
          : activeAxis === 'y'
          ? (object.rotationY !== undefined ? object.rotationY : (object.rotation || 0))
          : (object.rotationZ || 0)
        
        // Вычисляем новый угол
        const newAngleRaw = currentAngle + delta
        
        // Привязка к углам (45, 90, 135, 180, 225, 270, 315)
        const snapAngles = [0, 45, 90, 135, 180, 225, 270, 315]
        let newAngle = newAngleRaw
        const snapThreshold = 8 // Увеличиваем порог для лучшей привязки
        
        // Нормализуем угол в диапазон [0, 360)
        const normalizedAngle = ((newAngleRaw % 360) + 360) % 360
        
        // Ищем ближайший угол для привязки
        for (const snapAngle of snapAngles) {
          const diff = Math.abs(normalizedAngle - snapAngle)
          const diffWrap = Math.abs(normalizedAngle - (snapAngle + 360))
          const diffWrap2 = Math.abs(normalizedAngle - (snapAngle - 360))
          
          if (diff < snapThreshold || diffWrap < snapThreshold || diffWrap2 < snapThreshold) {
            newAngle = snapAngle
            break
          }
        }
        
        // Если не привязались, используем нормализованный угол
        if (newAngle === newAngleRaw) {
          newAngle = normalizedAngle
        }
        
        onRotationChange?.(activeAxis, newAngle)
        
      } else if (mode === 'scale') {
        // Масштабирование: используем вертикальное движение
        // Вычисляем новый размер на основе движения мыши от начальной позиции
        const sensitivity = 0.5 // Чувствительность масштабирования
        const deltaY = dragStartRef.current.y - e.clientY // Инвертируем: вверх = увеличить
        
        // Вычисляем изменение размера в пикселях
        const sizeDelta = deltaY * sensitivity
        const newSize = Math.max(10, dragStartRef.current.initialValue + sizeDelta)
        
        // Вычисляем scale как отношение нового размера к начальному
        const scale = newSize / dragStartRef.current.initialValue
        
        // Ограничиваем минимальный и максимальный масштаб
        const minScale = 0.1
        const maxScale = 10.0
        const clampedScale = Math.max(minScale, Math.min(maxScale, scale))
        
        onScaleChange?.(activeAxis, clampedScale)
      }
      
      dragStartRef.current = { 
        x: e.clientX, 
        y: e.clientY,
        initialValue: dragStartRef.current.initialValue,
        initialScale: dragStartRef.current.initialScale || 1.0
      }
    }
    
    const handleMouseUp = (e: MouseEvent) => {
      e.stopPropagation()
      e.stopImmediatePropagation()
      e.preventDefault()
      
      setIsDragging(false)
      setActiveAxis(null)
      dragStartRef.current = null
      
      const domElement = gl.domElement as HTMLElement
      const controls = domElement && (domElement as any)._orbitControls
      if (controls) {
        controls.enabled = true
      }
      
      if (domElement) {
        domElement.style.pointerEvents = 'auto'
        domElement.removeAttribute('data-gizmo-active')
      }
    }
    
    const domElement = gl.domElement as HTMLElement
    const blockEvents = (e: Event) => {
      e.stopPropagation()
      e.stopImmediatePropagation()
      e.preventDefault()
      return false
    }
    
    const options = { capture: true, passive: false } as AddEventListenerOptions
    domElement.addEventListener('mousedown', blockEvents, options)
    domElement.addEventListener('mousemove', blockEvents, options)
    domElement.addEventListener('mouseup', blockEvents, options)
    
    window.addEventListener('mousemove', handleMouseMove, true)
    window.addEventListener('mouseup', handleMouseUp, true)
    
    return () => {
      domElement.removeEventListener('mousedown', blockEvents, options)
      domElement.removeEventListener('mousemove', blockEvents, options)
      domElement.removeEventListener('mouseup', blockEvents, options)
      window.removeEventListener('mousemove', handleMouseMove, true)
      window.removeEventListener('mouseup', handleMouseUp, true)
    }
  }, [isDragging, activeAxis, mode, object, onTranslateChange, onRotationChange, onScaleChange, gl])
  
  const handlePointerUp = (e: any) => {
    e.stopPropagation()
    setIsDragging(false)
    setActiveAxis(null)
    dragStartRef.current = null
    
    const domElement = gl.domElement as HTMLElement
    const controls = domElement && (domElement as any)._orbitControls
    if (controls) {
      controls.enabled = true
    }
    
    if (domElement) {
      domElement.style.pointerEvents = 'auto'
      domElement.removeAttribute('data-gizmo-active')
    }
  }
  
  // Цвета осей
  const axisColors = {
    x: activeAxis === 'x' ? '#ff6666' : '#ff0000',
    y: activeAxis === 'y' ? '#66ff66' : '#00ff00',
    z: activeAxis === 'z' ? '#6666ff' : '#0000ff'
  }
  
  return (
    <group ref={gizmoRef} position={realPosition}>
      {/* Центральная точка */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      
      {mode === 'translate' && (
        <>
          {/* Ось X - красная стрелка */}
          <group
            onPointerDown={(e) => handlePointerDown(e, 'x')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'move'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <mesh position={[arrowLength / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <cylinderGeometry args={[arrowRadius, arrowRadius, arrowLength, 8]} />
              <meshStandardMaterial color={axisColors.x} />
            </mesh>
            <mesh position={[arrowLength, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[coneRadius, coneHeight, 8]} />
              <meshStandardMaterial color={axisColors.x} />
            </mesh>
          </group>
          
          {/* Ось Y - зеленая стрелка */}
          <group
            onPointerDown={(e) => handlePointerDown(e, 'y')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'move'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <mesh position={[0, arrowLength / 2, 0]}>
              <cylinderGeometry args={[arrowRadius, arrowRadius, arrowLength, 8]} />
              <meshStandardMaterial color={axisColors.y} />
            </mesh>
            <mesh position={[0, arrowLength, 0]}>
              <coneGeometry args={[coneRadius, coneHeight, 8]} />
              <meshStandardMaterial color={axisColors.y} />
            </mesh>
          </group>
          
          {/* Ось Z - синяя стрелка */}
          <group
            onPointerDown={(e) => handlePointerDown(e, 'z')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'move'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <mesh position={[0, 0, arrowLength / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[arrowRadius, arrowRadius, arrowLength, 8]} />
              <meshStandardMaterial color={axisColors.z} />
            </mesh>
            <mesh position={[0, 0, arrowLength]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[coneRadius, coneHeight, 8]} />
              <meshStandardMaterial color={axisColors.z} />
            </mesh>
          </group>
        </>
      )}
      
      {mode === 'rotate' && (
        <>
          {/* Ось X - красная дуга */}
          <group 
            rotation={[0, Math.PI / 2, 0]}
            onPointerDown={(e) => handlePointerDown(e, 'x')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <mesh>
              <torusGeometry args={[ringRadius, ringWidth, 16, 64, Math.PI * 2]} />
              <meshStandardMaterial 
                color={axisColors.x} 
                emissive={activeAxis === 'x' ? '#ff0000' : '#000000'}
                emissiveIntensity={activeAxis === 'x' ? 0.5 : 0}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, ringRadius, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[coneRadius, coneHeight, 8]} />
              <meshStandardMaterial color={axisColors.x} />
            </mesh>
          </group>
          
          {/* Ось Y - зеленая дуга */}
          <group 
            rotation={[Math.PI / 2, 0, 0]}
            onPointerDown={(e) => handlePointerDown(e, 'y')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <mesh>
              <torusGeometry args={[ringRadius, ringWidth, 16, 64, Math.PI * 2]} />
              <meshStandardMaterial 
                color={axisColors.y} 
                emissive={activeAxis === 'y' ? '#00ff00' : '#000000'}
                emissiveIntensity={activeAxis === 'y' ? 0.5 : 0}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[ringRadius, 0, 0]} rotation={[0, 0, 0]}>
              <coneGeometry args={[coneRadius, coneHeight, 8]} />
              <meshStandardMaterial color={axisColors.y} />
            </mesh>
          </group>
          
          {/* Ось Z - синяя дуга */}
          <group 
            rotation={[0, 0, 0]}
            onPointerDown={(e) => handlePointerDown(e, 'z')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'grab'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <mesh>
              <torusGeometry args={[ringRadius, ringWidth, 16, 64, Math.PI * 2]} />
              <meshStandardMaterial 
                color={axisColors.z} 
                emissive={activeAxis === 'z' ? '#0000ff' : '#000000'}
                emissiveIntensity={activeAxis === 'z' ? 0.5 : 0}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[ringRadius, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[coneRadius, coneHeight, 8]} />
              <meshStandardMaterial color={axisColors.z} />
            </mesh>
          </group>
        </>
      )}
      
      {mode === 'scale' && (
        <>
          {/* Ось X - красный куб */}
          <mesh 
            position={[arrowLength + 0.2, 0, 0]}
            onPointerDown={(e) => handlePointerDown(e, 'x')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'ns-resize'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial 
              color={activeAxis === 'x' ? '#ffff00' : '#ffaa00'} 
              emissive={activeAxis === 'x' ? '#ffff00' : '#ffaa00'}
              emissiveIntensity={activeAxis === 'x' ? 0.8 : 0.3}
            />
          </mesh>
          
          {/* Ось Y - зеленый куб */}
          <mesh 
            position={[0, arrowLength + 0.2, 0]}
            onPointerDown={(e) => handlePointerDown(e, 'y')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'ns-resize'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial 
              color={activeAxis === 'y' ? '#ffff00' : '#ffaa00'} 
              emissive={activeAxis === 'y' ? '#ffff00' : '#ffaa00'}
              emissiveIntensity={activeAxis === 'y' ? 0.8 : 0.3}
            />
          </mesh>
          
          {/* Ось Z - синий куб */}
          <mesh 
            position={[0, 0, arrowLength + 0.2]}
            onPointerDown={(e) => handlePointerDown(e, 'z')}
            onPointerUp={handlePointerUp}
            onPointerOver={(e) => {
              e.stopPropagation()
              if (!isDragging) document.body.style.cursor = 'ns-resize'
            }}
            onPointerOut={() => {
              if (!isDragging) document.body.style.cursor = 'default'
            }}
          >
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial 
              color={activeAxis === 'z' ? '#ffff00' : '#ffaa00'} 
              emissive={activeAxis === 'z' ? '#ffff00' : '#ffaa00'}
              emissiveIntensity={activeAxis === 'z' ? 0.8 : 0.3}
            />
          </mesh>
          
          {/* Линии осей */}
          <mesh position={[arrowLength / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, arrowLength, 8]} />
            <meshStandardMaterial color={axisColors.x} transparent opacity={0.5} />
          </mesh>
          <mesh position={[0, arrowLength / 2, 0]}>
            <cylinderGeometry args={[0.01, 0.01, arrowLength, 8]} />
            <meshStandardMaterial color={axisColors.y} transparent opacity={0.5} />
          </mesh>
          <mesh position={[0, 0, arrowLength / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, arrowLength, 8]} />
            <meshStandardMaterial color={axisColors.z} transparent opacity={0.5} />
          </mesh>
        </>
      )}
      
      {/* Кнопка сброса вращения (только в режиме вращения) */}
      {mode === 'rotate' && onResetRotation && (
        <mesh 
          position={[0, ringRadius + 0.4, 0]}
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

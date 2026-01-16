import { useState, useEffect, useRef } from 'react'
import './ToolsMenu.css'
import { BuildIcon, InteriorIcon, ExteriorIcon, MyItemsIcon, NewItemsIcon, SearchFurnitureIcon, WallIcon, RoomIcon, DoorIcon, WindowIcon, FurnitureIcon } from './Icons'

interface ToolsMenuProps {
  menuType: string
  onToolSelect: (tool: string) => void
  activeTool?: string
  onClose: () => void
  onShowRoomShapeSelector?: () => void
  onShowDoorDesigner?: () => void
  onShowWindowDesigner?: () => void
  onShowFurnitureSelector?: () => void
  onShowSTLSelector?: () => void
}

export default function ToolsMenu({
  menuType,
  onToolSelect,
  activeTool,
  onClose,
  onShowRoomShapeSelector,
  onShowDoorDesigner,
  onShowWindowDesigner,
  onShowFurnitureSelector,
  onShowSTLSelector,
}: ToolsMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  // Закрытие меню при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    if (menuType) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [menuType, onClose])

  const handleBuildAction = (action: string) => {
    if (action === 'wall') {
      onToolSelect('wall')
    } else if (action === 'room') {
      onToolSelect('room')
      if (onShowRoomShapeSelector) {
        onShowRoomShapeSelector()
      }
    }
    onClose()
  }

  const handleInteriorAction = (action: string) => {
    if (action === 'door') {
      onToolSelect('door')
      if (onShowDoorDesigner) {
        onShowDoorDesigner()
      }
    } else if (action === 'window') {
      onToolSelect('window')
      if (onShowWindowDesigner) {
        onShowWindowDesigner()
      }
    } else if (action === 'furniture') {
      onToolSelect('furniture')
      if (onShowFurnitureSelector) {
        onShowFurnitureSelector()
      }
    }
    onClose()
  }

  return (
    <div className="tools-menu-expanded" ref={menuRef}>
      <div className="tools-menu-expanded-header">
        <h2>
          {menuType === 'build' && 'Конструктив'}
          {menuType === 'interior' && 'Внутренний декор'}
          {menuType === 'exterior' && 'Внешний декор'}
          {menuType === 'my-items' && 'Мои предметы'}
          {menuType === 'new-items' && 'Новые предметы'}
          {menuType === 'search' && 'Найти мебель'}
        </h2>
        <div className="tools-menu-expanded-actions">
          <button className="icon-button" title="Развернуть">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M8 3H5C3.89543 3 3 3.89543 3 5V8M21 8V5C21 3.89543 20.1046 3 19 3H16M16 21H19C20.1046 21 21 20.1046 21 19V16M3 16V19C3 20.1046 3.89543 21 5 21H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="icon-button" onClick={onClose} title="Закрыть">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="tools-menu-expanded-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
          <path d="M21 21L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <input type="text" placeholder="Поиск" />
      </div>

      <div className="tools-menu-expanded-content">
        {menuType === 'build' && (
              <div className="tools-menu-cards">
                <div 
                  className="tools-menu-card"
                  onClick={() => handleBuildAction('wall')}
                >
                  <div className="tools-menu-card-icon">
                    <WallIcon />
                  </div>
                  <span>Стены</span>
                </div>
                <div 
                  className="tools-menu-card"
                  onClick={() => handleBuildAction('room')}
                >
                  <div className="tools-menu-card-icon">
                    <RoomIcon />
                  </div>
                  <span>Комнаты</span>
                </div>
              </div>
            )}

        {menuType === 'interior' && (
              <div className="tools-menu-cards">
                <div 
                  className="tools-menu-card"
                  onClick={() => handleInteriorAction('furniture')}
                >
                  <div className="tools-menu-card-icon">
                    <FurnitureIcon />
                  </div>
                  <span>Мебель</span>
                </div>
                <div 
                  className="tools-menu-card"
                  onClick={() => {
                    onToolSelect('door')
                    if (onShowDoorDesigner) {
                      onShowDoorDesigner()
                    }
                    onClose()
                  }}
                >
                  <div className="tools-menu-card-icon">
                    <DoorIcon />
                  </div>
                  <span>Двери</span>
                </div>
                <div 
                  className="tools-menu-card"
                  onClick={() => {
                    onToolSelect('window')
                    if (onShowWindowDesigner) {
                      onShowWindowDesigner()
                    }
                    onClose()
                  }}
                >
                  <div className="tools-menu-card-icon">
                    <WindowIcon />
                  </div>
                  <span>Окна</span>
                </div>
                <div 
                  className="tools-menu-card"
                  onClick={() => {
                    if (onShowSTLSelector) {
                      onShowSTLSelector()
                    }
                    onClose()
                  }}
                >
                  <div className="tools-menu-card-icon">
                    📦
                  </div>
                  <span>3D объекты</span>
                </div>
              </div>
            )}

        {menuType === 'exterior' && (
          <div className="tools-menu-cards">
            {/* Пока пусто */}
            <div className="tools-menu-empty">Нет доступных элементов</div>
          </div>
        )}

        {menuType === 'my-items' && (
          <div className="tools-menu-cards">
            <div className="tools-menu-empty">Мои предметы</div>
          </div>
        )}

        {menuType === 'new-items' && (
          <div className="tools-menu-cards">
            <div className="tools-menu-empty">Новые предметы</div>
          </div>
        )}

        {menuType === 'search' && (
          <div className="tools-menu-cards">
            <div className="tools-menu-empty">Поиск мебели</div>
          </div>
        )}
      </div>
    </div>
  )
}

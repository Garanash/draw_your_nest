import { useState } from 'react'
import './SidebarMenu.css'
import { BuildIcon, InteriorIcon, ExteriorIcon, MyItemsIcon, NewItemsIcon, SearchFurnitureIcon, WallIcon, RoomIcon, DoorIcon, WindowIcon, FurnitureIcon } from './Icons'
import ToolsMenu from './ToolsMenu'

interface SidebarMenuProps {
  onToolSelect?: (tool: string) => void
  onShowRoomShapeSelector?: () => void
  onShowDoorDesigner?: () => void
  onShowWindowDesigner?: () => void
  onShowFurnitureSelector?: () => void
  onShowSTLSelector?: () => void
  selectedRoom?: { id: string, floorMaterial?: string, wallTexture?: string } | null
  selectedWall?: { id: string, isExternal?: boolean } | null
  onMaterialSelect?: (material: { type: 'floor' | 'wall', material: string, texture?: string }) => void
}

export default function SidebarMenu({
  onToolSelect,
  onShowRoomShapeSelector,
  onShowDoorDesigner,
  onShowWindowDesigner,
  onShowFurnitureSelector,
  onShowSTLSelector,
  selectedRoom,
  selectedWall,
  onMaterialSelect,
}: SidebarMenuProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  return (
    <>
      <div className="sidebar-menu">
        <button 
          className="sidebar-menu-item"
          onClick={() => setOpenMenu(openMenu === 'build' ? null : 'build')}
          title="Конструктив"
        >
          <BuildIcon />
        </button>
        
        <button 
          className="sidebar-menu-item"
          onClick={() => setOpenMenu(openMenu === 'interior' ? null : 'interior')}
          title="Внутренний декор"
        >
          <InteriorIcon />
        </button>
        
        <button 
          className="sidebar-menu-item"
          onClick={() => setOpenMenu(openMenu === 'exterior' ? null : 'exterior')}
          title="Внешний декор"
        >
          <ExteriorIcon />
        </button>
        
        <div className="sidebar-menu-divider"></div>
        
        <button 
          className="sidebar-menu-item"
          onClick={() => setOpenMenu(openMenu === 'my-items' ? null : 'my-items')}
          title="Мои предметы"
        >
          <MyItemsIcon />
        </button>
        
        <button 
          className="sidebar-menu-item sidebar-menu-item-badge"
          onClick={() => setOpenMenu(openMenu === 'new-items' ? null : 'new-items')}
          title="Новые предметы"
        >
          <NewItemsIcon />
          <span className="sidebar-menu-badge">NEW</span>
        </button>
        
        <button 
          className="sidebar-menu-item"
          onClick={() => setOpenMenu(openMenu === 'search' ? null : 'search')}
          title="Найти мебель"
        >
          <SearchFurnitureIcon />
        </button>
      </div>

      {/* Большое меню с выбором действий */}
      {openMenu && (
        <ToolsMenu
          menuType={openMenu}
          onToolSelect={(toolName) => {
            if (onToolSelect) {
              onToolSelect(toolName)
            }
          }}
          onClose={() => setOpenMenu(null)}
          onShowRoomShapeSelector={onShowRoomShapeSelector}
          onShowDoorDesigner={onShowDoorDesigner}
          onShowWindowDesigner={onShowWindowDesigner}
          onShowFurnitureSelector={onShowFurnitureSelector}
          onShowSTLSelector={onShowSTLSelector}
        />
      )}

    </>
  )
}

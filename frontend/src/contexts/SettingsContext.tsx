import { createContext, useContext, useState, ReactNode } from 'react'

export interface Settings {
  projectName: string
  showObjects: boolean
  lockWalls: boolean
  hideRoof: boolean
  snapToGrid: string
  objectSnapping: boolean
  hideWallsIn3D: boolean
  threeAxisRotation: boolean
  disableCopying: boolean
  background: string // Тип покрытия/фона
  // Настройки размеров
  measurementUnit: 'metric' | 'imperial' // м, см или фут, дюйм
  showDimensions: boolean
  showRoomAreas: boolean // Показывать площади комнат
  showExternalDimensions: boolean
  showInternalDimensions: boolean
  showExtensionLines: boolean
  showDistanceToObject: boolean
  dimensionLineColor: string // Цвет линии размеров
  showRoof: boolean // Показывать крышу в 3D
}

const defaultSettings: Settings = {
  projectName: 'Новый проект',
  showObjects: true,
  lockWalls: false,
  hideRoof: false,
  snapToGrid: '5',
  objectSnapping: true,
  hideWallsIn3D: false,
  threeAxisRotation: true,
  disableCopying: false,
  background: 'grid', // По умолчанию сетка
  measurementUnit: 'metric',
  showDimensions: true,
  showRoomAreas: true, // По умолчанию площади комнат показываются
  showExternalDimensions: true,
  showInternalDimensions: false,
  showExtensionLines: false,
  showDistanceToObject: true,
  dimensionLineColor: '#27ae60', // Темно-зеленый по умолчанию
  showRoof: false, // По умолчанию крыша скрыта
}

interface SettingsContextType {
  settings: Settings
  updateSettings: (updates: Partial<Settings>) => void
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings)

  const updateSettings = (updates: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...updates }))
  }

  return (
    <SettingsContext.Provider value={{ settings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider')
  }
  return context
}

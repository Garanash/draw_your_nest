import { useState } from 'react'
import './MaterialSelector.css'

interface MaterialSelectorProps {
  onSelect?: (material: { type: 'floor' | 'wall', material: string, texture?: string }) => void
  onClose: () => void
  selectedRoom?: { id: string, floorMaterial?: string, wallTexture?: string } | null
  selectedWall?: { id: string, isExternal?: boolean } | null
}

type MaterialCategory = 'floor' | 'wall'

const FLOOR_MATERIALS = {
  laminate: { name: 'Ламинат', textures: ['light-oak', 'dark-oak', 'walnut', 'maple'] },
  carpet: { name: 'Ковролин', textures: ['beige', 'grey', 'blue', 'green'] },
  linoleum: { name: 'Линолеум', textures: ['classic', 'marble', 'wood', 'tile'] },
  wood: { name: 'Половая доска', textures: ['pine', 'oak', 'birch', 'ash'] },
  tile: { name: 'Плитка', textures: ['white', 'grey', 'brown', 'pattern'] },
  parquet: { name: 'Паркет', textures: ['herringbone', 'chevron', 'straight', 'basket'] },
  concrete: { name: 'Бетон', textures: ['smooth', 'rough', 'polished', 'stamped'] },
}

const WALL_MATERIALS = {
  paint: { name: 'Краска', textures: ['white', 'beige', 'grey', 'blue'] },
  wallpaper: { name: 'Обои', textures: ['floral', 'geometric', 'striped', 'plain'] },
  brick: { name: 'Кирпич', textures: ['red', 'brown', 'grey', 'white'] },
  drywall: { name: 'Гипсокартон', textures: ['smooth', 'textured', 'painted', 'wallpapered'] },
  plaster: { name: 'Штукатурка', textures: ['venetian', 'textured', 'smooth', 'rough'] },
  tile: { name: 'Плитка', textures: ['subway', 'mosaic', 'large', 'pattern'] },
}

export default function MaterialSelector({ onSelect, onClose, selectedRoom, selectedWall }: MaterialSelectorProps) {
  const [category, setCategory] = useState<MaterialCategory>(selectedRoom ? 'floor' : 'wall')
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(
    selectedRoom?.floorMaterial || selectedRoom?.wallTexture || null
  )
  const [selectedTexture, setSelectedTexture] = useState<string | null>(null)
  const [tintColor, setTintColor] = useState<string>('#ffffff')
  const [textureScale, setTextureScale] = useState<number>(100)
  const [textureRotation, setTextureRotation] = useState<number>(0)

  const materials = category === 'floor' ? FLOOR_MATERIALS : WALL_MATERIALS

  const handleMaterialSelect = (materialKey: string) => {
    setSelectedMaterial(materialKey)
    setSelectedTexture(null)
  }

  const handleTextureSelect = (texture: string) => {
    setSelectedTexture(texture)
    if (onSelect && selectedMaterial) {
      onSelect({
        type: category,
        material: selectedMaterial,
        texture: texture,
      })
    }
  }

  const handleApply = () => {
    if (onSelect && selectedMaterial && selectedTexture) {
      onSelect({
        type: category,
        material: selectedMaterial,
        texture: selectedTexture,
      })
    }
    onClose()
  }

  return (
    <div className="material-selector-overlay" onClick={onClose}>
      <div className="material-selector" onClick={(e) => e.stopPropagation()}>
        <div className="material-selector-header">
          <button className="material-selector-back" onClick={onClose}>
            ← Back
          </button>
          <button className="material-selector-pick">
            ✏️ Pick Texture
          </button>
          <button className="material-selector-close" onClick={onClose}>×</button>
        </div>

        <div className="material-selector-content">
          {/* Левая панель с категориями */}
          <div className="material-selector-sidebar">
            <div className="material-category-item">
              <div className="material-category-icon">○</div>
              <span>Personal</span>
            </div>
            <div className="material-category-item">
              <div className="material-category-icon">📁</div>
              <span>Project</span>
            </div>
            <div className="material-category-item">
              <div className="material-category-icon">🕐</div>
              <span>Recent</span>
            </div>
            <div className="material-category-divider"></div>
            
            {/* Категории материалов */}
            {category === 'floor' ? (
              <>
                <div className="material-category-item">
                  <div className="material-category-icon">🏠</div>
                  <span>Plaster</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'parquet' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('parquet')}
                >
                  <div className="material-category-icon">🪵</div>
                  <span>Parquet</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'laminate' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('laminate')}
                >
                  <div className="material-category-icon">🪵</div>
                  <span>Laminate</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'linoleum' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('linoleum')}
                >
                  <div className="material-category-icon">🔲</div>
                  <span>Linoleum</span>
                </div>
                <div className="material-category-item">
                  <div className="material-category-icon">🧱</div>
                  <span>Brick</span>
                </div>
                <div className="material-category-item">
                  <div className="material-category-icon">🪨</div>
                  <span>Stone</span>
                </div>
                <div 
                  className="material-category-item"
                  onClick={() => setCategory('wall')}
                >
                  <div className="material-category-icon">🌸</div>
                  <span>Wallpapers</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'carpet' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('carpet')}
                >
                  <div className="material-category-icon">🧵</div>
                  <span>Carpet floor...</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'tile' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('tile')}
                >
                  <div className="material-category-icon">🔲</div>
                  <span>Tiling</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'wood' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('wood')}
                >
                  <div className="material-category-icon">🪵</div>
                  <span>Wood</span>
                </div>
              </>
            ) : (
              <>
                <div className="material-category-item">
                  <div className="material-category-icon">🏠</div>
                  <span>Plaster</span>
                </div>
                <div className="material-category-item" onClick={() => setCategory('floor')}>
                  <div className="material-category-icon">🪵</div>
                  <span>Parquet</span>
                </div>
                <div className="material-category-item" onClick={() => setCategory('floor')}>
                  <div className="material-category-icon">🪵</div>
                  <span>Laminate</span>
                </div>
                <div className="material-category-item" onClick={() => setCategory('floor')}>
                  <div className="material-category-icon">🔲</div>
                  <span>Linoleum</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'brick' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('brick')}
                >
                  <div className="material-category-icon">🧱</div>
                  <span>Brick</span>
                </div>
                <div className="material-category-item">
                  <div className="material-category-icon">🪨</div>
                  <span>Stone</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'wallpaper' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('wallpaper')}
                >
                  <div className="material-category-icon">🌸</div>
                  <span>Wallpapers</span>
                </div>
                <div className="material-category-item" onClick={() => setCategory('floor')}>
                  <div className="material-category-icon">🧵</div>
                  <span>Carpet floor...</span>
                </div>
                <div 
                  className={`material-category-item ${selectedMaterial === 'tile' ? 'active' : ''}`}
                  onClick={() => handleMaterialSelect('tile')}
                >
                  <div className="material-category-icon">🔲</div>
                  <span>Tiling</span>
                </div>
                <div className="material-category-item" onClick={() => setCategory('floor')}>
                  <div className="material-category-icon">🪵</div>
                  <span>Wood</span>
                </div>
              </>
            )}
          </div>

          {/* Правая панель с текстурами */}
          <div className="material-selector-main">
            {selectedMaterial && materials[selectedMaterial as keyof typeof materials] ? (
              <>
                <div className="material-texture-grid">
                  {materials[selectedMaterial as keyof typeof materials].textures.map((texture, index) => (
                    <div
                      key={texture}
                      className={`material-texture-item ${selectedTexture === texture ? 'selected' : ''}`}
                      onClick={() => handleTextureSelect(texture)}
                      style={{
                        background: `linear-gradient(135deg, #${Math.floor(Math.random() * 16777215).toString(16)}, #${Math.floor(Math.random() * 16777215).toString(16)})`,
                      }}
                    >
                      {/* Здесь можно добавить реальные текстуры */}
                    </div>
                  ))}
                </div>

                <div className="material-selector-controls">
                  <div className="material-control-group">
                    <label>Tint Color</label>
                    <div className="tint-color-picker">
                      <div className="tint-color-swatches">
                        <div className="tint-color-swatch no-tint">🚫</div>
                        <div className="tint-color-swatch" style={{ background: '#000' }}></div>
                        <div className="tint-color-swatch" style={{ background: '#fff' }}></div>
                        <div className="tint-color-swatch" style={{ background: '#f00' }}></div>
                        <div className="tint-color-swatch" style={{ background: '#0f0' }}></div>
                        <div className="tint-color-swatch" style={{ background: '#ff8800' }}></div>
                        <div className="tint-color-swatch" style={{ background: '#f00' }}></div>
                        <div className="tint-color-swatch" style={{ background: '#800080' }}></div>
                      </div>
                      <input
                        type="color"
                        value={tintColor}
                        onChange={(e) => setTintColor(e.target.value)}
                        className="tint-color-input"
                      />
                    </div>
                  </div>

                  <div className="material-control-group">
                    <label>Texture scale: {textureScale}%</label>
                    <input
                      type="range"
                      min="10"
                      max="200"
                      value={textureScale}
                      onChange={(e) => setTextureScale(Number(e.target.value))}
                      className="texture-slider"
                    />
                  </div>

                  <div className="material-control-group">
                    <label>Texture rotation: {textureRotation}°</label>
                    <input
                      type="range"
                      min="0"
                      max="360"
                      value={textureRotation}
                      onChange={(e) => setTextureRotation(Number(e.target.value))}
                      className="texture-slider"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="material-selector-empty">
                Выберите категорию материала слева
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

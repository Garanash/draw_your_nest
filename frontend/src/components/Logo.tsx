/**
 * Логотип приложения "drwnst.ru"
 * Использует изображение логотипа
 */
import { useState } from 'react'
import logoImage from '../assets/logo.png'

export default function Logo({ size = 40 }: { size?: number }) {
  const [imageError, setImageError] = useState(false)

  // Если изображение не загрузилось, показываем простой текст
  if (imageError) {
    return (
      <div 
        style={{ 
          width: size, 
          height: size, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          fontSize: size * 0.4,
          fontWeight: 'bold',
          color: '#2C3E50'
        }}
      >
        О
      </div>
    )
  }

  return (
    <img 
      src={logoImage} 
      alt="drwnst.ru" 
      width={size} 
      height={size}
      style={{ display: 'block', objectFit: 'contain' }}
      onError={() => setImageError(true)}
    />
  )
}

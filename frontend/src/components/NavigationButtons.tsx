import './NavigationButtons.css'

interface NavigationButtonsProps {
  onZoomIn: () => void
  onZoomOut: () => void
  onCenter: () => void
  onHelp?: () => void
  onToggleDimensions?: () => void
  showDimensions?: boolean
}

export default function NavigationButtons({
  onZoomIn,
  onZoomOut,
  onCenter,
  onHelp,
  onToggleDimensions,
  showDimensions = true,
}: NavigationButtonsProps) {
  return (
    <div className="navigation-buttons">
      {onHelp && (
        <button
          className="nav-button nav-button-help"
          onClick={onHelp}
          title="Помощь"
          aria-label="Помощь"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"
              fill="currentColor"
            />
          </svg>
        </button>
      )}
      
      {onToggleDimensions && (
        <button
          className={`nav-button nav-button-dimensions ${showDimensions ? 'active' : ''}`}
          onClick={onToggleDimensions}
          title={showDimensions ? 'Скрыть размеры и площади' : 'Показать размеры и площади'}
          aria-label={showDimensions ? 'Скрыть размеры и площади' : 'Показать размеры и площади'}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Линейка с делениями */}
            <rect x="4" y="9" width="16" height="6" rx="1" fill={showDimensions ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" fillOpacity={showDimensions ? 0.2 : 0}/>
            {/* Деления на линейке */}
            <line x1="6" y1="7" x2="6" y2="17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="8" y1="10" x2="8" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="10" y1="7" x2="10" y2="17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="12" y1="10" x2="12" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="14" y1="7" x2="14" y2="17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="16" y1="10" x2="16" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="18" y1="7" x2="18" y2="17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            {/* Стрелки размеров */}
            <path d="M4 5L6 7L4 9M20 5L18 7L20 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          </svg>
        </button>
      )}
      
      <button
        className="nav-button nav-button-center"
        onClick={onCenter}
        title="Центрировать"
        aria-label="Центрировать"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="2" fill="currentColor"/>
          <path
            d="M12 2L12 6M12 18L12 22M2 12L6 12M18 12L22 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
      
      <div className="nav-button-zoom">
        <button
          className="nav-button nav-button-zoom-in"
          onClick={onZoomIn}
          title="Увеличить"
          aria-label="Увеличить"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"
              fill="currentColor"
            />
          </svg>
        </button>
        <div className="nav-button-divider"></div>
        <button
          className="nav-button nav-button-zoom-out"
          onClick={onZoomOut}
          title="Уменьшить"
          aria-label="Уменьшить"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M19 13H5v-2h14v2z"
              fill="currentColor"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}

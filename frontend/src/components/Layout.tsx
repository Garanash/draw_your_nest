import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { authService } from '../services/authService'
import { projectService } from '../services/projectService'
import Logo from './Logo'
import { FaSave, FaUserCircle, FaCog, FaShareAlt, FaPlus, FaFolder } from 'react-icons/fa'
import SettingsPanel from './SettingsPanel'
import Toast from './Toast'
import { useSettings } from '../contexts/SettingsContext'
import './Layout.css'

export default function Layout() {
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = !!localStorage.getItem('access_token')
  const [userName, setUserName] = useState<string>('Пользователь')
  const [userEmail, setUserEmail] = useState<string>('email@example.com')
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const { settings, updateSettings } = useSettings()
  const isPlannerPage = location.pathname.startsWith('/planner')

  useEffect(() => {
    // Получаем данные пользователя из localStorage или запрашиваем с сервера
    const loadUserData = async () => {
      const storedEmail = localStorage.getItem('user_email')
      const storedName = localStorage.getItem('user_name')
      
      if (storedEmail && storedName) {
        setUserEmail(storedEmail)
        setUserName(storedName)
      } else {
        // Если данных нет, пытаемся получить из токена или запросить с сервера
        const token = localStorage.getItem('access_token')
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            const userId = payload.sub
            
            if (userId) {
              // Запрашиваем данные пользователя с сервера
              const user = await authService.getCurrentUser()
              if (user) {
                setUserEmail(user.email || '')
                setUserName(user.full_name || user.email?.split('@')[0] || 'Пользователь')
              } else {
                // Fallback: используем данные из токена если есть
                if (payload.email) {
                  setUserEmail(payload.email)
                  setUserName(payload.full_name || payload.name || payload.email.split('@')[0])
                }
              }
            }
          } catch (e) {
            console.error('Ошибка загрузки данных пользователя:', e)
          }
        }
      }
    }
    
    if (isAuthenticated) {
      loadUserData()
    }
  }, [isAuthenticated])

  const handleLogout = () => {
    authService.logout()
    navigate('/')
  }

  const handleSave = async () => {
    if (!isPlannerPage) return
    
    // Проверяем авторизацию перед сохранением
    const token = localStorage.getItem('access_token')
    if (!token) {
      setToast({ message: 'Для сохранения проекта необходимо войти в систему', type: 'info' })
      navigate('/login')
      return
    }
    
    setIsSaving(true)
    try {
      const projectId = location.pathname.split('/planner/')[1]
      if (!projectId || projectId === 'new') {
        // Создаем новый проект
        console.log('Создание нового проекта, токен:', token ? 'есть' : 'нет')
        const newProject = await projectService.createProject('Новый проект', '')
        navigate(`/planner/${newProject.id}`)
        setToast({ message: 'Проект создан и сохранен!', type: 'success' })
      } else {
        // Отправляем событие для сохранения floorPlan в CanvasEditor
        // Ждем ответа через Promise, чтобы обработать ошибки
        const savePromise = new Promise<void>((resolve, reject) => {
          let resolved = false
          
          const handleSaveSuccess = () => {
            if (resolved) return
            resolved = true
            window.removeEventListener('save-project-success', handleSaveSuccess)
            window.removeEventListener('save-project-error', handleSaveError)
            resolve()
          }
          const handleSaveError = (event: any) => {
            if (resolved) return
            resolved = true
            window.removeEventListener('save-project-success', handleSaveSuccess)
            window.removeEventListener('save-project-error', handleSaveError)
            reject(event.detail || new Error('Ошибка сохранения проекта'))
          }
          
          window.addEventListener('save-project-success', handleSaveSuccess)
          window.addEventListener('save-project-error', handleSaveError)
          
          // Отправляем событие сохранения
          window.dispatchEvent(new CustomEvent('save-project'))
          
          // Таймаут на случай, если событие не придет
          setTimeout(() => {
            if (!resolved) {
              resolved = true
              window.removeEventListener('save-project-success', handleSaveSuccess)
              window.removeEventListener('save-project-error', handleSaveError)
              reject(new Error('Таймаут сохранения проекта'))
            }
          }, 10000) // 10 секунд
        })
        
        try {
          await savePromise
          setToast({ message: 'Проект сохранен!', type: 'success' })
        } catch (saveError: any) {
          // Ошибка уже обработана в CanvasEditor, просто пробрасываем
          throw saveError
        }
      }
    } catch (error: any) {
      console.error('Ошибка сохранения:', error)
      
      // Правильно извлекаем сообщение об ошибке
      let errorMessage = 'Ошибка при сохранении проекта'
      
      if (error.response?.status === 401) {
        errorMessage = 'Требуется авторизация. Пожалуйста, войдите в систему.'
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        setToast({ message: errorMessage, type: 'error' })
        navigate('/login')
        return
      }
      
      if (error.response?.data) {
        const data = error.response.data
        if (typeof data.detail === 'string') {
          errorMessage = data.detail
        } else if (typeof data.detail === 'object' && data.detail !== null) {
          // Если detail - объект, пытаемся извлечь сообщение
          errorMessage = data.detail.message || data.detail.msg || JSON.stringify(data.detail)
        } else if (typeof data.message === 'string') {
          errorMessage = data.message
        } else if (typeof data === 'string') {
          errorMessage = data
        }
      } else if (error.message) {
        errorMessage = error.message
      }
      
      setToast({ message: `Ошибка при сохранении проекта: ${errorMessage}`, type: 'error' })
    } finally {
      setIsSaving(false)
    }
  }

  const handleShare = () => {
    if (!isPlannerPage) return
    
    const projectId = location.pathname.split('/planner/')[1]
    if (projectId && projectId !== 'new') {
      const shareUrl = `${window.location.origin}/view/${projectId}`
      navigator.clipboard.writeText(shareUrl).then(() => {
        alert('Ссылка скопирована в буфер обмена!')
      })
    } else {
      alert('Сначала сохраните проект')
    }
  }

  return (
    <div className="layout">
      <header className="header">
        <div className="header-content">
          <Link to="/" className="logo">
            <Logo size={40} />
          </Link>
          <nav className="nav">
            {isAuthenticated ? (
              <>
                <Link to="/projects" className="nav-button nav-button-projects" title="Проекты">
                  <FaFolder size={18} />
                </Link>
                <Link to="/planner" className="nav-button nav-button-new-project" title="Новый проект">
                  <FaPlus size={18} />
                </Link>
                {isPlannerPage && (
                  <>
                    <button 
                      onClick={() => setShowSettings(true)} 
                      className="nav-button nav-button-settings"
                      title="Настройки"
                    >
                      <FaCog size={18} />
                    </button>
                    <div className="share-menu-wrapper">
                      <button 
                        onClick={() => setShowShareMenu(!showShareMenu)} 
                        className={`nav-button nav-button-share ${showShareMenu ? 'active' : ''}`}
                        title="Поделиться"
                        aria-expanded={showShareMenu}
                        aria-haspopup="true"
                      >
                        <FaShareAlt size={18} />
                      </button>
                      {showShareMenu && (
                        <>
                          <div 
                            className="share-menu-overlay" 
                            onClick={() => setShowShareMenu(false)}
                          />
                          <div className="share-menu">
                            <button 
                              className="share-menu-item"
                              onClick={() => {
                                window.print()
                                setShowShareMenu(false)
                              }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M6 9V2H18V9M6 18H4C3.46957 18 2.96086 17.7893 2.58579 17.4142C2.21071 17.0391 2 16.5304 2 16V11C2 10.4696 2.21071 9.96086 2.58579 9.58579C2.96086 9.21071 3.46957 9 4 9H20C20.5304 9 21.0391 9.21071 21.4142 9.58579C21.7893 9.96086 22 10.4696 22 11V16C22 16.5304 21.7893 17.0391 21.4142 17.4142C21.0391 17.7893 20.5304 18 20 18H18M6 14H18V22H6V14Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                              <span>Печать</span>
                            </button>
                            <button 
                              className="share-menu-item"
                              onClick={() => {
                                handleShare()
                                setShowShareMenu(false)
                              }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M10 13C10.4295 13.5741 10.9774 14.0491 11.6066 14.3929C12.2357 14.7367 12.9315 14.9411 13.6467 14.9923C14.3618 15.0435 15.0796 14.9403 15.7513 14.6897C16.4231 14.4392 17.0331 14.047 17.54 13.54L20.54 10.54C21.4508 9.59695 21.9548 8.33394 21.9434 7.02296C21.932 5.71198 21.4061 4.45791 20.4791 3.53087C19.5521 2.60383 18.298 2.07799 16.987 2.0666C15.676 2.0552 14.413 2.55918 13.47 3.47L11.75 5.18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                <path d="M14 11C13.5705 10.4259 13.0226 9.95088 12.3934 9.60707C11.7643 9.26326 11.0685 9.05886 10.3533 9.00766C9.63816 8.95646 8.92037 9.05972 8.24863 9.31026C7.57689 9.5608 6.96688 9.95302 6.46 10.46L3.46 13.46C2.54918 14.403 2.04519 15.6661 2.05659 16.977C2.06799 18.288 2.59383 19.5421 3.52087 20.4691C4.44791 21.3962 5.70198 21.922 7.01296 21.9334C8.32394 21.9448 9.58695 21.4408 10.53 20.53L12.24 18.82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                              <span>Поделиться проектом</span>
                            </button>
                            <button 
                              className="share-menu-item share-menu-item-pro"
                              onClick={() => {
                                alert('Экспорт в CAD доступен в PRO версии')
                                setShowShareMenu(false)
                              }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15M17 8L12 3M12 3L7 8M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                              <span>Экспорт в CAD</span>
                              <span className="share-menu-badge">PRO</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                    <button 
                      onClick={handleSave} 
                      className="nav-button nav-button-save"
                      disabled={isSaving}
                      title="Сохранить проект"
                    >
                      <FaSave size={18} />
                    </button>
                  </>
                )}
                <div className="profile-menu-wrapper">
                  <button 
                    onClick={() => setShowProfileMenu(!showProfileMenu)} 
                    className="nav-button nav-button-profile"
                    title="Профиль"
                    aria-expanded={showProfileMenu}
                    aria-haspopup="true"
                  >
                    <div className="profile-avatar">
                      {userName && userName !== 'Пользователь' ? (
                        <div className="profile-avatar-initials">
                          {userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 1)}
                        </div>
                      ) : (
                        <FaUserCircle size={16} />
                      )}
                    </div>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="profile-chevron">
                      <path d="M6 9L12 15L18 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  {showProfileMenu && (
                    <>
                      <div 
                        className="profile-menu-overlay" 
                        onClick={() => setShowProfileMenu(false)}
                      />
                      <div className="profile-menu">
                        <div className="profile-menu-header">
                          <div className="profile-avatar-large">
                            {userName && userName !== 'Пользователь' ? (
                              <div className="profile-avatar-initials-large">
                                {userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                              </div>
                            ) : (
                              <FaUserCircle size={48} />
                            )}
                          </div>
                          <div className="profile-menu-info">
                            <div className="profile-menu-name">{userName}</div>
                            <div className="profile-menu-email">{userEmail}</div>
                          </div>
                        </div>
                        <div className="profile-menu-divider"></div>
                        <div className="profile-menu-body">
                          <button onClick={handleLogout} className="profile-menu-item">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9M16 17L21 12M21 12L16 7M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            <span>Выйти из системы</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <Link to="/login">Войти</Link>
            )}
          </nav>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
            <SettingsPanel
              isOpen={showSettings}
              onClose={() => setShowSettings(false)}
              settings={settings}
              onSettingsChange={updateSettings}
            />
            {toast && (
              <Toast
                message={toast.message}
                type={toast.type}
                onClose={() => setToast(null)}
              />
            )}
          </div>
        )
}

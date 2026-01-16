import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '../services/authService'
import './Login.css'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isRegister, setIsRegister] = useState(false)
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    try {
      if (isRegister) {
        await authService.register({ email, password, full_name: fullName })
      } else {
        await authService.login({ email, password })
      }
      navigate('/planner')
    } catch (err: any) {
      console.error('Ошибка входа:', err)
      // Пытаемся извлечь сообщение об ошибке из разных форматов ответа
      let errorMessage = 'Ошибка входа'
      if (err.response?.data) {
        const data = err.response.data
        if (data.detail) {
          errorMessage = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail)
        } else if (data.error?.message) {
          errorMessage = data.error.message
        } else if (data.message) {
          errorMessage = data.message
        } else if (typeof data === 'string') {
          errorMessage = data
        }
      } else if (err.message) {
        errorMessage = err.message
      }
      setError(errorMessage)
    }
  }

  const handleOAuth = async (provider: 'google' | 'yandex' | 'vk') => {
    try {
      const url = await authService.getOAuthUrl(provider)
      window.location.href = url
    } catch (err) {
      setError('Ошибка OAuth авторизации')
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <h1>{isRegister ? 'Регистрация' : 'Вход'}</h1>
        
        {error && <div className="error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <input
              type="text"
              placeholder="Полное имя"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">{isRegister ? 'Зарегистрироваться' : 'Войти'}</button>
        </form>

        <div className="oauth-buttons">
          <button onClick={() => handleOAuth('google')} className="oauth-google">
            Войти через Google
          </button>
          <button onClick={() => handleOAuth('yandex')} className="oauth-yandex">
            Войти через Yandex
          </button>
          <button onClick={() => handleOAuth('vk')} className="oauth-vk">
            Войти через VK
          </button>
        </div>

        <p>
          {isRegister ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </p>
      </div>
    </div>
  )
}

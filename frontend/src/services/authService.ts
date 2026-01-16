/**
 * Сервис для аутентификации.
 */
import api from './api'

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
  full_name?: string
}

export interface AuthResponse {
  user: any
  access_token: string
  refresh_token: string
  token_type: string
}

export const authService = {
  /**
   * Регистрация.
   */
  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await api.post('/auth/register', data)
    localStorage.setItem('access_token', response.data.access_token)
    localStorage.setItem('refresh_token', response.data.refresh_token)
    // Сохраняем данные пользователя
    if (response.data.user) {
      localStorage.setItem('user_email', response.data.user.email || '')
      localStorage.setItem('user_name', response.data.user.full_name || response.data.user.email?.split('@')[0] || 'Пользователь')
    }
    return response.data
  },

  /**
   * Вход.
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post('/auth/login', credentials)
    localStorage.setItem('access_token', response.data.access_token)
    localStorage.setItem('refresh_token', response.data.refresh_token)
    // Сохраняем данные пользователя
    if (response.data.user) {
      localStorage.setItem('user_email', response.data.user.email || '')
      localStorage.setItem('user_name', response.data.user.full_name || response.data.user.email?.split('@')[0] || 'Пользователь')
    }
    return response.data
  },

  /**
   * Выход.
   */
  logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  },

  /**
   * Получить URL для OAuth авторизации.
   */
  async getOAuthUrl(provider: 'google' | 'yandex' | 'vk'): Promise<string> {
    const response = await api.get(`/oauth/${provider}/authorize`)
    return response.data.authorize_url
  },

  /**
   * OAuth callback.
   */
  async oauthCallback(provider: 'google' | 'yandex' | 'vk', code: string): Promise<AuthResponse> {
    const response = await api.post(`/oauth/${provider}`, { code })
    localStorage.setItem('access_token', response.data.access_token)
    localStorage.setItem('refresh_token', response.data.refresh_token)
    // Сохраняем данные пользователя
    if (response.data.user) {
      localStorage.setItem('user_email', response.data.user.email || '')
      localStorage.setItem('user_name', response.data.user.full_name || response.data.user.email?.split('@')[0] || 'Пользователь')
    }
    return response.data
  },

  /**
   * Получить текущего пользователя.
   */
  async getCurrentUser(): Promise<any> {
    try {
      const token = localStorage.getItem('access_token')
      if (!token) return null
      
      // Пытаемся получить user_id из токена
      const payload = JSON.parse(atob(token.split('.')[1]))
      const userId = payload.sub
      
      if (userId) {
        const response = await api.get(`/auth/users/${userId}`)
        if (response.data) {
          localStorage.setItem('user_email', response.data.email || '')
          localStorage.setItem('user_name', response.data.full_name || response.data.email?.split('@')[0] || 'Пользователь')
          return response.data
        }
      }
    } catch (error) {
      console.error('Ошибка получения пользователя:', error)
    }
    return null
  },
}

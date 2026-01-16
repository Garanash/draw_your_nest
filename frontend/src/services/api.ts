/**
 * API клиент для взаимодействия с бэкендом.
 */
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Интерцептор для добавления токена
api.interceptors.request.use((config) => {
  // Не добавляем токен для эндпоинтов авторизации
  const authEndpoints = ['/auth/login', '/auth/register', '/auth/refresh', '/oauth/']
  const isAuthEndpoint = authEndpoints.some(endpoint => config.url?.includes(endpoint))
  
  if (!isAuthEndpoint) {
    // Всегда используем актуальный токен из localStorage
    // Это важно, так как токен может быть обновлен между запросами
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
      console.log('Добавлен токен в запрос:', config.url, token.substring(0, 20) + '...')
    } else {
      console.warn('Токен не найден для запроса:', config.url)
      // Если токена нет, но был заголовок Authorization, удаляем его
      delete config.headers.Authorization
    }
  }
  return config
})

// Интерцептор для обработки ошибок
let isRefreshing = false
let failedQueue: Array<{
  resolve: (value?: any) => void
  reject: (error?: any) => void
}> = []

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Если токен уже обновляется, добавляем запрос в очередь
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then(token => {
            if (!token) {
              // Если токен не получен, пытаемся взять из localStorage
              token = localStorage.getItem('access_token') || ''
            }
            if (!originalRequest.headers) {
              originalRequest.headers = {}
            }
            originalRequest.headers.Authorization = `Bearer ${token}`
            return api(originalRequest)
          })
          .catch(err => {
            return Promise.reject(err)
          })
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = localStorage.getItem('refresh_token')
      const currentToken = localStorage.getItem('access_token') // Сохраняем текущий токен
      
      if (refreshToken) {
        try {
          console.log('Попытка обновить токен...')
          console.log('URL для обновления токена:', `${API_URL}/auth/refresh`)
          // refresh_token должен передаваться в теле запроса
          const response = await axios.post(`${API_URL}/auth/refresh`, {
            refresh_token: refreshToken
          }, {
            validateStatus: (status) => status < 500 // Не выбрасывать ошибку для 4xx
          })
          
          console.log('Ответ от сервера:', response.status, response.data)
          
          if (response.status === 404) {
            // Эндпоинт refresh не найден - возможно, сервер не перезапущен
            console.warn('Эндпоинт /auth/refresh не найден (404). Возможно, нужно перезапустить сервер.')
            isRefreshing = false
            processQueue(error, null)
            // Пробрасываем оригинальную ошибку 401
            return Promise.reject(error)
          }
          
          if (response.status !== 200) {
            throw new Error(`Ошибка обновления токена: ${response.status} - ${JSON.stringify(response.data)}`)
          }
          
          const newAccessToken = response.data.access_token
          const newRefreshToken = response.data.refresh_token
          
          if (!newAccessToken) {
            throw new Error('Новый токен не получен от сервера')
          }
          
          console.log('Токен успешно обновлен, новый токен:', newAccessToken.substring(0, 20) + '...')
          
          // Сохраняем токены в localStorage
          localStorage.setItem('access_token', newAccessToken)
          if (newRefreshToken) {
            localStorage.setItem('refresh_token', newRefreshToken)
          }
          
          // Убеждаемся, что токен сохранен
          const savedToken = localStorage.getItem('access_token')
          if (!savedToken || savedToken !== newAccessToken) {
            console.error('Ошибка: токен не сохранился в localStorage')
            throw new Error('Ошибка сохранения токена')
          }
          
          // Обновляем заголовок в оригинальном запросе
          if (!originalRequest.headers) {
            originalRequest.headers = {}
          }
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
          
          // Удаляем старый заголовок, если он есть
          delete originalRequest.headers.authorization
          
          processQueue(null, newAccessToken)
          isRefreshing = false
          
          // Делаем повторный запрос с новым токеном
          // Проверяем токен перед запросом
          const tokenBeforeRequest = localStorage.getItem('access_token')
          console.log('Повторный запрос, токен в localStorage перед запросом:', tokenBeforeRequest?.substring(0, 20) || 'ОТСУТСТВУЕТ!')
          
          if (!tokenBeforeRequest || tokenBeforeRequest !== newAccessToken) {
            console.warn('Токен в localStorage не совпадает с новым токеном, обновляем...')
            localStorage.setItem('access_token', newAccessToken)
          }
          
          // Удаляем старый заголовок Authorization, чтобы интерцептор запроса использовал новый токен из localStorage
          delete originalRequest.headers.Authorization
          delete originalRequest.headers.authorization
          
          console.log('Повторный запрос с новым токеном из localStorage:', newAccessToken.substring(0, 20) + '...')
          // Интерцептор запроса автоматически добавит новый токен из localStorage
          return api(originalRequest)
        } catch (refreshError: any) {
          console.error('Ошибка обновления токена:', refreshError)
          
          // Если не удалось обновить токен, очищаем токены и перенаправляем на логин
          processQueue(refreshError, null)
          isRefreshing = false
          
          // Очищаем токены только если это действительно ошибка авторизации
          const shouldClearTokens = refreshError.response?.status === 401 || 
                                   refreshError.response?.status === 403
          
          if (shouldClearTokens) {
            console.log('Очистка токенов из-за ошибки авторизации')
            localStorage.removeItem('access_token')
            localStorage.removeItem('refresh_token')
            
            // Перенаправляем на страницу логина только если мы не на странице логина
            if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
              window.location.href = '/login'
            }
          } else {
            // Если это не ошибка авторизации, восстанавливаем токен
            if (currentToken) {
              localStorage.setItem('access_token', currentToken)
            }
          }
          
          return Promise.reject(refreshError)
        }
      } else {
        // Нет refresh token
        console.warn('Нет refresh token для обновления')
        isRefreshing = false
        
        // Очищаем токены только если это действительно ошибка авторизации
        if (error.response?.status === 401 || error.response?.status === 403) {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          
          if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
            window.location.href = '/login'
          }
        }
        
        return Promise.reject(error)
      }
    }
    
    return Promise.reject(error)
  }
)

export default api

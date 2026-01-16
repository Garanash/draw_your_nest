import { Navigate } from 'react-router-dom'

interface ProtectedRouteProps {
  children: React.ReactNode
}

/**
 * Защищенный маршрут - требует авторизации.
 * Согласно принципам безопасности.
 */
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const token = localStorage.getItem('access_token')
  
  if (!token) {
    // Перенаправляем на страницу входа
    return <Navigate to="/login" replace />
  }
  
  return <>{children}</>
}

import { BrowserRouter, Routes, Route, useSearchParams, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import Layout from './components/Layout'
import Home from './pages/Home'
import Planner from './pages/Planner'
import Projects from './pages/Projects'
import Login from './pages/Login'
import ProtectedRoute from './components/ProtectedRoute'
import { authService } from './services/authService'
import { SettingsProvider } from './contexts/SettingsContext'

function OAuthCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code')
      const provider = window.location.pathname.split('/oauth/')[1]?.split('/callback')[0] as 'google' | 'yandex' | 'vk'
      
      if (code && provider) {
        try {
          await authService.oauthCallback(provider, code)
          navigate('/planner')
        } catch (error) {
          console.error('OAuth callback error:', error)
          navigate('/login?error=oauth_failed')
        }
      } else {
        navigate('/login?error=oauth_failed')
      }
    }

    handleCallback()
  }, [searchParams, navigate])

  return <div>Обработка авторизации...</div>
}

function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route 
              path="planner/:projectId?" 
              element={
                <ProtectedRoute>
                  <Planner />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="projects" 
              element={
                <ProtectedRoute>
                  <Projects />
                </ProtectedRoute>
              } 
            />
            <Route path="login" element={<Login />} />
            <Route path="oauth/:provider/callback" element={<OAuthCallback />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  )
}

export default App

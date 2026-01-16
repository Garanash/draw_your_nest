// Простой тест для проверки что React работает
import { render, screen } from '@testing-library/react'
import App from './App'

test('renders app', () => {
  render(<App />)
  // Этот файл не используется в продакшене, только для проверки
})

import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import './Home.css'

export default function Home() {
  const isAuthenticated = !!localStorage.getItem('access_token')
  
  return (
    <div className="home">
      <div className="hero">
        <div className="hero-logo">
          <Logo size={120} />
        </div>
        <h1>Draw your nest</h1>
        <p className="subtitle">Создавайте планировку вашей мечты </p>
        <p className="description">
          <b>Приложение полностью бесплатно для пользователей.</b> Создавайте профессиональные 
          планировки квартир, добавляйте мебель, проектируйте электрические схемы и 
          инженерные коммуникации. Создавайте планировки из изображений.
        </p>
        {isAuthenticated ? (
          <Link to="/planner" className="cta-button">
            Открыть планировщик
          </Link>
        ) : (
          <Link to="/login" className="cta-button">
            Войти и начать
          </Link>
        )}
        <div className="info-boxes">
          <div className="info-box">
            <h3>Для производителей мебели</h3>
            <p>
              Есть возможность разместить рекламу вашей мебели в каталоге приложения.
              Для связи пишите в Telegram: <a href="https://t.me/Garanash" target="_blank" rel="noopener noreferrer">@Garanash</a>
            </p>
          </div>
          <div className="info-box info-box-donate">
            <h3>Поддержать проект</h3>
            <p>
              Проект полностью бесплатный для пользователей. Если вам не безразлична судьба проекта, 
              вы можете поддержать его развитие любой суммой через сбор в СберБанк Онлайн.
            </p>
            <a 
              href="https://messenger.online.sberbank.ru/sl/9CMjAxDfdQXxsDKUL" 
              target="_blank" 
              rel="noopener noreferrer"
              className="donate-link"
            >
              Поддержать проект →
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

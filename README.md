# Planner AI - Планировщик квартир с ИИ

Веб-приложение для планирования квартир с возможностью:
- Создание планов помещений по изображениям
- Свободное построение стен и добавление объектов
- Генерация планировок с помощью ИИ
- Электрические схемы и планы инженерных коммуникаций
- Сохранение и управление проектами

## Архитектура

Микросервисная архитектура:
- **API Gateway** - единая точка входа
- **Auth Service** - аутентификация и авторизация
- **Project Service** - управление проектами
- **AI Service** - генерация планировок с помощью ИИ
- **Notification Service** - система уведомлений
- **Admin Service** - административная панель

## Технологии

### Backend
- FastAPI (асинхронный)
- PostgreSQL
- Redis (очереди задач)
- SQLAlchemy (async)
- Alembic (миграции)
- Pydantic v2

### Frontend
- React + TypeScript
- Canvas API для планировщика
- Zustand для state management

### Интеграции
- Google OAuth
- Yandex OAuth
- VK OAuth
- AI API (OpenAI/Anthropic)

## Запуск

### Требования
- Docker и Docker Compose
- Python 3.11+ (для локальной разработки)

### Быстрый старт

См. [QUICKSTART.md](QUICKSTART.md) для подробных инструкций по запуску.

Краткая версия:

1. Настройте `.env` файл (см. `.env.example`)
2. Запустите все сервисы: `docker-compose up -d`
3. Запустите миграции: `docker-compose exec auth_service alembic upgrade head`
4. Откройте http://localhost:3000

### Документация

- [QUICKSTART.md](QUICKSTART.md) - быстрый старт
- [ARCHITECTURE.md](ARCHITECTURE.md) - архитектура проекта
- [DEVELOPMENT.md](DEVELOPMENT.md) - руководство по разработке
- [SECURITY.md](SECURITY.md) - безопасность
- [CONTRIBUTING.md](CONTRIBUTING.md) - как внести вклад

### Основные возможности

✅ **Реализовано:**
- Микросервисная архитектура
- Аутентификация и авторизация (JWT)
- OAuth интеграции (Google, Yandex, VK)
- Управление проектами
- Canvas редактор для планировок
- AI генерация планировок (OpenAI/Anthropic)
- Анализ изображений помещений
- Система уведомлений (Email, Push, SMS)
- Фоновые задачи (Redis + RQ)
- Тесты
- Миграции БД (Alembic)

🚧 **В разработке:**
- Электрические схемы (API готов, нужен UI)
- Планы инженерных коммуникаций (API готов, нужен UI)
- 3D визуализация
- Расширенный функционал Canvas редактора

## Структура проекта

```
planer_ai/
├── services/
│   ├── api_gateway/
│   ├── auth_service/
│   ├── project_service/
│   ├── ai_service/
│   ├── notification_service/
│   └── admin_service/
├── frontend/
├── shared/
│   ├── models/
│   └── utils/
└── docker-compose.yml
```

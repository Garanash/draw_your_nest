# Быстрый старт

## Шаг 1: Настройка переменных окружения

Скопируйте `.env.example` в `.env` и заполните необходимые переменные:

```bash
cp .env.example .env
```

Обязательные переменные:
- `SECRET_KEY` - секретный ключ для JWT (сгенерируйте случайную строку)
- `DATABASE_URL` - URL базы данных PostgreSQL
- `REDIS_URL` - URL Redis

Для OAuth (опционально, но рекомендуется):
- `GOOGLE_CLIENT_ID` и `GOOGLE_CLIENT_SECRET`
- `YANDEX_CLIENT_ID` и `YANDEX_CLIENT_SECRET`
- `VK_CLIENT_ID` и `VK_CLIENT_SECRET`

Для ИИ (опционально):
- `OPENAI_API_KEY` или `ANTHROPIC_API_KEY`

Для уведомлений (опционально):
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`

## Шаг 2: Запуск через Docker Compose

```bash
docker-compose up -d
```

Это запустит все сервисы:
- PostgreSQL на порту 5432
- Redis на порту 6379
- API Gateway на порту 8000
- Auth Service на порту 8001
- Project Service на порту 8002
- AI Service на порту 8003
- Notification Service на порту 8004
- Admin Service на порту 8005
- Frontend на порту 3000

## Шаг 3: Запуск миграций БД

```bash
# В контейнере auth_service
docker-compose exec auth_service alembic upgrade head

# Или локально
cd services/auth_service
alembic upgrade head
```

## Шаг 4: Запуск воркеров для фоновых задач

В отдельном терминале:

```bash
# В контейнере
docker-compose exec notification_service rq worker --url redis://redis:6379/0

# Или локально
cd services/notification_service
rq worker --url redis://localhost:6379/0
```

## Шаг 5: Проверка работы

1. Откройте фронтенд: http://localhost:3000
2. Откройте API документацию: http://localhost:8000/docs
3. Проверьте health endpoints:
   - http://localhost:8000/health
   - http://localhost:8001/health

## Настройка OAuth провайдеров

### Google OAuth

1. Перейдите в [Google Cloud Console](https://console.cloud.google.com/)
2. Создайте проект и OAuth 2.0 credentials
3. Добавьте redirect URI: `http://localhost:8001/oauth/google/callback`
4. Скопируйте Client ID и Client Secret в `.env`

### Yandex OAuth

1. Перейдите в [Yandex OAuth](https://oauth.yandex.ru/)
2. Создайте приложение
3. Добавьте redirect URI: `http://localhost:8001/oauth/yandex/callback`
4. Скопируйте Client ID и Client Secret в `.env`

### VK OAuth

1. Перейдите в [VK Developers](https://dev.vk.com/)
2. Создайте приложение
3. Добавьте redirect URI: `http://localhost:8001/oauth/vk/callback`
4. Скопируйте Client ID и Client Secret в `.env`

## Запуск тестов

```bash
cd services/auth_service
pytest
```

## Локальная разработка

См. [DEVELOPMENT.md](DEVELOPMENT.md) для подробных инструкций.

## Troubleshooting

### Проблемы с подключением к БД

Убедитесь, что PostgreSQL запущен:
```bash
docker-compose ps postgres
```

### Проблемы с Redis

Проверьте подключение:
```bash
docker-compose exec redis redis-cli ping
```

### Проблемы с CORS

Убедитесь, что `CORS_ORIGINS` в настройках включает ваш фронтенд URL.

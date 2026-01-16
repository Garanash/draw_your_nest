# Инструкция по запуску проекта

## Шаг 1: Запустите Docker Desktop

Убедитесь, что Docker Desktop запущен на вашем Mac.

## Шаг 2: Запустите проект

### Вариант 1: Автоматический запуск (рекомендуется)

```bash
./START.sh
```

### Вариант 2: Ручной запуск

```bash
# 1. Создайте .env файл (если его нет)
cp .env.example .env

# 2. Добавьте SECRET_KEY в .env (если его нет)
# Откройте .env и добавьте строку:
# SECRET_KEY=ваш-случайный-ключ-32-символа

# 3. Запустите PostgreSQL и Redis
docker-compose up -d postgres redis

# 4. Подождите 5 секунд для инициализации

# 5. Запустите все сервисы
docker-compose up -d --build

# 6. Выполните миграции
docker-compose exec auth_service alembic upgrade head
```

## Шаг 3: Проверьте статус

```bash
docker-compose ps
```

Все сервисы должны быть в статусе "Up".

## Шаг 4: Откройте в браузере

- Frontend: http://localhost:3000
- API Docs: http://localhost:8000/docs

## Просмотр логов

```bash
# Все сервисы
docker-compose logs -f

# Конкретный сервис
docker-compose logs -f api_gateway
docker-compose logs -f auth_service
```

## Остановка

```bash
docker-compose down
```

## Перезапуск

```bash
docker-compose restart
```

## Проблемы?

### Docker daemon не запущен
Запустите Docker Desktop приложение.

### Порт занят
Измените порты в `docker-compose.yml` или остановите приложения, использующие порты 3000, 8000-8005, 5432, 6379.

### Ошибки миграций
```bash
docker-compose exec auth_service alembic upgrade head
```

### Очистка и перезапуск
```bash
docker-compose down -v  # Удаляет volumes
docker-compose up -d --build
```

# Руководство по разработке

## Локальная разработка

### Настройка окружения

1. Клонируйте репозиторий
2. Создайте виртуальное окружение:
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# или
venv\Scripts\activate  # Windows
```

3. Установите зависимости для каждого сервиса:
```bash
cd services/auth_service
pip install -r requirements.txt
```

### Запуск сервисов локально

#### Auth Service
```bash
cd services/auth_service
uvicorn main:app --reload --port 8001
```

#### Project Service
```bash
cd services/project_service
uvicorn main:app --reload --port 8002
```

#### AI Service
```bash
cd services/ai_service
uvicorn main:app --reload --port 8003
```

#### Notification Service
```bash
cd services/notification_service
uvicorn main:app --reload --port 8004
```

#### Admin Service
```bash
cd services/admin_service
uvicorn main:app --reload --port 8005
```

#### API Gateway
```bash
cd services/api_gateway
uvicorn main:app --reload --port 8000
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Запуск воркеров для фоновых задач

```bash
# Terminal 1: Redis
redis-server

# Terminal 2: RQ Worker
cd services/notification_service
rq worker --url redis://localhost:6379/0
```

### Миграции БД

```bash
cd services/auth_service
alembic revision --autogenerate -m "Initial migration"
alembic upgrade head
```

## Тестирование

### Unit тесты
```bash
pytest tests/
```

### Интеграционные тесты
```bash
pytest tests/integration/
```

## Code Style

- Используем Black для форматирования
- Используем isort для сортировки импортов
- Следуем PEP 8

```bash
black .
isort .
```

## Git Workflow

1. Создайте ветку для фичи: `git checkout -b feature/my-feature`
2. Делайте коммиты с понятными сообщениями
3. Создайте Pull Request
4. После ревью - мердж в main

## Добавление нового сервиса

1. Создайте директорию в `services/`
2. Скопируйте структуру из существующего сервиса
3. Обновите `docker-compose.yml`
4. Добавьте роуты в API Gateway
5. Обновите документацию

## Отладка

### Логи
Все сервисы логируют в stdout. Для просмотра:
```bash
docker-compose logs -f service_name
```

### База данных
Подключение к PostgreSQL:
```bash
docker-compose exec postgres psql -U planner_user -d planner_db
```

### Redis
Подключение к Redis:
```bash
docker-compose exec redis redis-cli
```

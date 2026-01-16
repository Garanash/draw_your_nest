#!/bin/bash

# Скрипт для запуска проекта Planner AI

echo "🚀 Запуск Planner AI..."

# Проверка Docker
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker daemon не запущен. Пожалуйста, запустите Docker Desktop."
    exit 1
fi

# Проверка .env файла
if [ ! -f .env ]; then
    echo "📝 Создание .env файла из .env.example..."
    cp .env.example .env
    
    # Генерация SECRET_KEY если его нет
    if ! grep -q "SECRET_KEY=" .env; then
        SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
        echo "SECRET_KEY=$SECRET_KEY" >> .env
        echo "✅ SECRET_KEY сгенерирован"
    fi
fi

# Запуск сервисов
echo "🐳 Запуск Docker контейнеров..."
docker-compose up -d postgres redis

echo "⏳ Ожидание готовности PostgreSQL и Redis..."
sleep 5

# Проверка готовности PostgreSQL
echo "🔍 Проверка PostgreSQL..."
until docker-compose exec -T postgres pg_isready -U planner_user > /dev/null 2>&1; do
    echo "   Ожидание PostgreSQL..."
    sleep 2
done
echo "✅ PostgreSQL готов"

# Запуск остальных сервисов
echo "🚀 Запуск всех сервисов..."
docker-compose up -d --build

# Миграции
echo "📊 Запуск миграций БД..."
sleep 3
docker-compose exec -T auth_service alembic upgrade head || echo "⚠️  Миграции будут выполнены позже"

echo ""
echo "✅ Проект запущен!"
echo ""
echo "📋 Доступные сервисы:"
echo "   - Frontend:        http://localhost:3000"
echo "   - API Gateway:     http://localhost:8000"
echo "   - API Docs:        http://localhost:8000/docs"
echo "   - Auth Service:    http://localhost:8001"
echo "   - Project Service: http://localhost:8002"
echo ""
echo "📝 Для просмотра логов: docker-compose logs -f"
echo "🛑 Для остановки: docker-compose down"

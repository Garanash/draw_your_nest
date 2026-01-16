#!/bin/bash
# Скрипт для создания тестового пользователя в Docker контейнере
# Запуск: ./scripts/create_test_user.sh

echo "🔧 Создание тестового пользователя..."
echo ""

# Проверяем, запущен ли контейнер
if ! docker ps | grep -q "auth_service"; then
    echo "⚠️ Контейнер auth_service не запущен. Запускаю..."
    docker-compose up -d auth_service
    sleep 5
fi

# Выполняем скрипт в контейнере
docker-compose exec -T auth_service python3 /app/scripts/create_test_user.py

echo ""
echo "✅ Готово! Тестовый аккаунт:"
echo "   Email: test@obzhivi.ru"
echo "   Password: test123456"

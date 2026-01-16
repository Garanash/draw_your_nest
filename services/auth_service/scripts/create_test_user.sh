#!/bin/bash
# Скрипт для создания тестового пользователя
# Запуск: ./scripts/create_test_user.sh

cd "$(dirname "$0")/.."

echo "🔧 Создание тестового пользователя..."
echo ""

# Проверяем, что мы в правильной директории
if [ ! -f "main.py" ]; then
    echo "❌ Ошибка: запустите скрипт из директории auth_service"
    exit 1
fi

# Запускаем Python скрипт
python3 scripts/create_test_user.py

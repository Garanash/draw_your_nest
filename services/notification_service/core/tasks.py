"""
Настройка фоновых задач с Redis + RQ.
Согласно принципам из статьи - задачи не теряются при перезагрузке.
"""
from redis import Redis
from rq import Queue
from core.config import settings
import sys
import os

# Добавляем путь для импорта
sys.path.insert(0, os.path.dirname(__file__))


def setup_task_queue() -> Queue:
    """Настройка очереди задач."""
    redis_conn = Redis.from_url(settings.REDIS_URL)
    return Queue("default", connection=redis_conn)


# Функции для выполнения в воркерах
def send_email(to: str, subject: str, body: str, html_body: str = None):
    """Отправка email (выполняется в воркере)."""
    import asyncio
    from core.email_service import EmailService
    
    async def _send():
        email_service = EmailService()
        await email_service.send_email(to, subject, body, html_body)
    
    # Запускаем асинхронную функцию в синхронном контексте
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    loop.run_until_complete(_send())


def send_push_notification(user_id: str, title: str, body: str):
    """Отправка push уведомления."""
    print(f"Sending push to {user_id}: {title}")


def send_sms(phone: str, message: str):
    """Отправка SMS."""
    print(f"Sending SMS to {phone}: {message}")

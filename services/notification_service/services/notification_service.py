"""
Service Layer для уведомлений.
Вся бизнес-логика здесь.
"""
from typing import Optional
from uuid import UUID
from rq import Queue
from core.tasks import send_email, send_push_notification, send_sms
from shared.models import NotificationType
from shared.exceptions import ValidationException


class NotificationService:
    """Сервис для работы с уведомлениями."""
    
    def __init__(self, task_queue: Queue):
        self._queue = task_queue
    
    async def send_notification(
        self,
        user_id: UUID,
        notification_type: NotificationType,
        title: str,
        message: str,
        email: Optional[str] = None,
        phone: Optional[str] = None
    ):
        """
        Отправка уведомления.
        Вся бизнес-логика здесь.
        """
        # Валидация
        if notification_type == NotificationType.EMAIL and not email:
            raise ValidationException("Email требуется для email уведомлений")
        
        if notification_type == NotificationType.SMS and not phone:
            raise ValidationException("Телефон требуется для SMS уведомлений")
        
        # Отправка в очередь задач (не теряется при перезагрузке)
        if notification_type == NotificationType.EMAIL:
            self._queue.enqueue(
                send_email,
                to=email,
                subject=title,
                body=message,
                job_timeout=30
            )
        elif notification_type == NotificationType.PUSH:
            self._queue.enqueue(
                send_push_notification,
                user_id=str(user_id),
                title=title,
                body=message,
                job_timeout=30
            )
        elif notification_type == NotificationType.SMS:
            self._queue.enqueue(
                send_sms,
                phone=phone,
                message=message,
                job_timeout=30
            )
        
        return {"status": "queued", "type": notification_type.value}


def get_notification_service(task_queue: Queue) -> NotificationService:
    """Dependency для получения NotificationService."""
    return NotificationService(task_queue)

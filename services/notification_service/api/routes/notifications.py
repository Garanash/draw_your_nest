"""
Роуты для уведомлений.
"""
from fastapi import APIRouter, Depends, Body
from pydantic import BaseModel, EmailStr
from uuid import UUID
from rq import Queue
from typing import Optional
from shared.models import NotificationType
from services.notification_service import NotificationService, get_notification_service
from core.tasks import setup_task_queue
from core.email_service import EmailService

router = APIRouter()
task_queue = setup_task_queue()


class SendEmailRequest(BaseModel):
    """Модель для отправки email."""
    to: EmailStr
    subject: str
    body: str
    html_body: Optional[str] = None


@router.post("/send")
async def send_notification(
    user_id: str,
    notification_type: NotificationType,
    title: str,
    message: str,
    email: str = None,
    phone: str = None,
    notification_service: NotificationService = Depends(lambda: get_notification_service(task_queue))
):
    """Отправка уведомления."""
    return await notification_service.send_notification(
        UUID(user_id),
        notification_type,
        title,
        message,
        email,
        phone
    )


@router.post("/send-email")
async def send_email(request: SendEmailRequest):
    """Отправка email напрямую."""
    email_service = EmailService()
    try:
        await email_service.send_email(
            to=request.to,
            subject=request.subject,
            body=request.body,
            html_body=request.html_body
        )
        return {"status": "success", "message": "Email отправлен"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

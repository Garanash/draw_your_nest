"""
Сервис для отправки email через SMTP.
"""
import aiosmtplib
from email.message import EmailMessage
from typing import Optional
from core.config import settings
from shared.exceptions import BusinessException


class EmailService:
    """Сервис для отправки email."""
    
    def __init__(self):
        self.smtp_host = settings.SMTP_HOST
        self.smtp_port = settings.SMTP_PORT
        self.smtp_user = settings.SMTP_USER
        self.smtp_password = settings.SMTP_PASSWORD
        self.smtp_from = settings.SMTP_FROM
    
    async def send_email(
        self,
        to: str,
        subject: str,
        body: str,
        html_body: Optional[str] = None
    ) -> bool:
        """
        Отправка email.
        Вся логика отправки здесь.
        """
        if not all([self.smtp_host, self.smtp_user, self.smtp_password]):
            raise BusinessException("SMTP не настроен", "smtp_not_configured")
        
        try:
            message = EmailMessage()
            message["From"] = self.smtp_from or self.smtp_user
            message["To"] = to
            message["Subject"] = subject
            
            if html_body:
                message.set_content(body)
                message.add_alternative(html_body, subtype="html")
            else:
                message.set_content(body)
            
            await aiosmtplib.send(
                message,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_user,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
        except Exception as e:
            raise BusinessException(f"Ошибка отправки email: {str(e)}", "email_send_error")
    
    async def send_welcome_email(self, to: str, user_name: Optional[str] = None):
        """Отправка приветственного email."""
        subject = "Добро пожаловать в Planner AI!"
        body = f"""
Здравствуйте{f', {user_name}' if user_name else ''}!

Добро пожаловать в Planner AI - планировщик квартир с ИИ.

Начните создавать свои проекты прямо сейчас!
        """
        html_body = f"""
        <html>
        <body>
            <h1>Добро пожаловать в Planner AI!</h1>
            <p>Здравствуйте{f', {user_name}' if user_name else ''}!</p>
            <p>Добро пожаловать в Planner AI - планировщик квартир с ИИ.</p>
            <p>Начните создавать свои проекты прямо сейчас!</p>
        </body>
        </html>
        """
        return await self.send_email(to, subject, body, html_body)
    
    async def send_project_created_email(self, to: str, project_name: str):
        """Отправка уведомления о создании проекта."""
        subject = f"Проект '{project_name}' создан"
        body = f"""
Ваш проект '{project_name}' успешно создан.

Вы можете начать работу над планировкой прямо сейчас!
        """
        return await self.send_email(to, subject, body)

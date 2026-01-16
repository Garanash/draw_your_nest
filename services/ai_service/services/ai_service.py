"""
Service Layer для работы с ИИ.
Улучшенная версия с поддержкой OpenAI и Anthropic.
"""
from typing import Dict, Any, Optional
from openai import OpenAI
from anthropic import Anthropic
from core.config import settings
from shared.exceptions import BusinessException
import base64
from io import BytesIO
from PIL import Image


class AIService:
    """Сервис для работы с ИИ."""
    
    def __init__(self):
        self.openai_client = None
        self.anthropic_client = None
        
        if settings.OPENAI_API_KEY:
            self.openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)
        
        if settings.ANTHROPIC_API_KEY:
            self.anthropic_client = Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        
        if not self.openai_client and not self.anthropic_client:
            raise BusinessException("AI сервис не настроен. Укажите OPENAI_API_KEY или ANTHROPIC_API_KEY", "ai_not_configured")
    
    async def generate_layout(
        self,
        prompt: str,
        style: Optional[str] = None,
        provider: str = "openai"
    ) -> Dict[str, Any]:
        """
        Генерация планировки по текстовому описанию.
        Вся бизнес-логика здесь.
        """
        if provider == "openai" and not self.openai_client:
            raise BusinessException("OpenAI не настроен", "openai_not_configured")
        
        if provider == "anthropic" and not self.anthropic_client:
            raise BusinessException("Anthropic не настроен", "anthropic_not_configured")
        
        # Формирование промпта
        full_prompt = self._build_layout_prompt(prompt, style)
        
        try:
            if provider == "openai":
                return await self._generate_with_openai(full_prompt)
            else:
                return await self._generate_with_anthropic(full_prompt)
        except Exception as e:
            raise BusinessException(f"Ошибка генерации: {str(e)}", "generation_error")
    
    def _build_layout_prompt(self, prompt: str, style: Optional[str]) -> str:
        """Построение промпта для генерации планировки."""
        base_prompt = f"""
Создай детальный план квартиры на основе следующего описания:
{prompt}

Верни валидный JSON со следующей структурой:
{{
    "rooms": [
        {{
            "name": "название комнаты",
            "type": "bedroom|kitchen|living|bathroom|hall",
            "width": число в метрах,
            "height": число в метрах,
            "x": координата X,
            "y": координата Y
        }}
    ],
    "walls": [
        {{
            "x1": координата начала,
            "y1": координата начала,
            "x2": координата конца,
            "y2": координата конца,
            "thickness": толщина в метрах
        }}
    ],
    "doors": [
        {{
            "x": координата,
            "y": координата,
            "width": ширина,
            "room1": "комната1",
            "room2": "комната2"
        }}
    ],
    "windows": [
        {{
            "x": координата,
            "y": координата,
            "width": ширина,
            "room": "комната"
        }}
    ]
}}
"""
        if style:
            base_prompt += f"\nСтиль планировки: {style}"
        
        return base_prompt
    
    async def _generate_with_openai(self, prompt: str) -> Dict[str, Any]:
        """Генерация через OpenAI."""
        response = self.openai_client.chat.completions.create(
            model=settings.DEFAULT_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "Ты эксперт по планировке квартир. Всегда возвращай только валидный JSON без дополнительного текста."
                },
                {"role": "user", "content": prompt}
            ],
            max_tokens=settings.MAX_TOKENS,
            temperature=0.7
        )
        
        content = response.choices[0].message.content
        
        # Парсинг JSON (в реальном приложении нужна валидация)
        import json
        try:
            # Убираем markdown код блоки если есть
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                content = content.split("```")[1].split("```")[0]
            
            layout_data = json.loads(content.strip())
        except json.JSONDecodeError:
            # Если не удалось распарсить, возвращаем как есть
            layout_data = {"raw": content}
        
        return {
            "layout": layout_data,
            "status": "generated",
            "provider": "openai"
        }
    
    async def _generate_with_anthropic(self, prompt: str) -> Dict[str, Any]:
        """Генерация через Anthropic."""
        message = self.anthropic_client.messages.create(
            model="claude-3-opus-20240229",
            max_tokens=settings.MAX_TOKENS,
            messages=[
                {
                    "role": "user",
                    "content": f"Ты эксперт по планировке квартир. {prompt}"
                }
            ]
        )
        
        content = message.content[0].text
        
        # Парсинг JSON
        import json
        try:
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                content = content.split("```")[1].split("```")[0]
            
            layout_data = json.loads(content.strip())
        except json.JSONDecodeError:
            layout_data = {"raw": content}
        
        return {
            "layout": layout_data,
            "status": "generated",
            "provider": "anthropic"
        }
    
    async def analyze_image(self, image_data: bytes) -> Dict[str, Any]:
        """
        Анализ изображения помещения и создание плана.
        Вся логика обработки изображения здесь.
        """
        if not self.openai_client:
            raise BusinessException("OpenAI не настроен для анализа изображений", "openai_not_configured")
        
        try:
            # Конвертация изображения
            image = Image.open(BytesIO(image_data))
            
            # Конвертируем в RGB если нужно
            if image.mode != "RGB":
                image = image.convert("RGB")
            
            buffered = BytesIO()
            image.save(buffered, format="PNG")
            image_base64 = base64.b64encode(buffered.getvalue()).decode()
            
            # Запрос к OpenAI Vision
            response = self.openai_client.chat.completions.create(
                model="gpt-4-vision-preview",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": """Проанализируй это изображение плана помещения и верни валидный JSON с описанием:
- rooms: список комнат с размерами и координатами
- walls: список стен с координатами
- doors: список дверей
- windows: список окон
- measurements: размеры в метрах

Верни только JSON без дополнительного текста."""
                            },
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:image/png;base64,{image_base64}"
                                }
                            }
                        ]
                    }
                ],
                max_tokens=settings.MAX_TOKENS
            )
            
            content = response.choices[0].message.content
            
            # Парсинг JSON
            import json
            try:
                if "```json" in content:
                    content = content.split("```json")[1].split("```")[0]
                elif "```" in content:
                    content = content.split("```")[1].split("```")[0]
                
                plan_data = json.loads(content.strip())
            except json.JSONDecodeError:
                plan_data = {"raw": content}
            
            return {
                "plan": plan_data,
                "status": "analyzed",
                "provider": "openai"
            }
        except Exception as e:
            raise BusinessException(f"Ошибка анализа изображения: {str(e)}", "analysis_error")


def get_ai_service() -> AIService:
    """Dependency для получения AIService."""
    return AIService()

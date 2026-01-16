"""
Глобальный обработчик исключений.
"""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from shared.exceptions import BaseAPIException


def setup_exception_handlers(app: FastAPI):
    @app.exception_handler(BaseAPIException)
    async def api_exception_handler(request: Request, exc: BaseAPIException):
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.error_code,
                    "message": exc.detail,
                    **exc.extra
                }
            }
        )

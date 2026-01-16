"""
API версии 1.
"""
from fastapi import APIRouter
from .routes import auth, projects, ai, admin, floor_plans

router = APIRouter()

# Подключение роутеров
router.include_router(auth.router, prefix="/auth", tags=["auth"])
router.include_router(projects.router, prefix="/projects", tags=["projects"])
router.include_router(floor_plans.router, prefix="/floor-plans", tags=["floor-plans"])
router.include_router(ai.router, prefix="/ai", tags=["ai"])
router.include_router(admin.router, prefix="/admin", tags=["admin"])

from fastapi import APIRouter

from studybuddy_api import __version__
from studybuddy_api.dependencies import SettingsDep
from studybuddy_api.schemas import HealthStatus

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthStatus)
def health(settings: SettingsDep) -> HealthStatus:
    return HealthStatus(status="ok", version=__version__, environment=settings.environment)

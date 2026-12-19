from typing import Literal

import httpx
from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.core.config import Settings, get_settings

router = APIRouter()


class DatabaseConnected(BaseModel):
    status: Literal["ok"] = "ok"
    database: Literal["connected"] = "connected"


class DatabaseDisconnected(BaseModel):
    status: Literal["error"] = "error"
    database: Literal["disconnected"] = "disconnected"


@router.get(
    "/health/database",
    response_model=DatabaseConnected,
    summary="Check database availability",
    description="Checks whether the database is reachable through the Data API.",
    responses={
        200: {
            "description": "Database reachable",
            "content": {
                "application/json": {"example": DatabaseConnected().model_dump()}
            },
        },
        503: {
            "model": DatabaseDisconnected,
            "description": "Database unavailable",
            "content": {
                "application/json": {"example": DatabaseDisconnected().model_dump()}
            },
        },
    },
)
def database_health(settings: Settings = Depends(get_settings)):
    try:
        # PostgREST executes the query with LIMIT 0, so it reads no business rows.
        response = httpx.head(
            f"{settings.supabase_url.rstrip('/')}/rest/v1/parties",
            params={"select": "id", "limit": "0"},
            headers={
                "apikey": settings.supabase_anon_key,
                "Authorization": f"Bearer {settings.supabase_anon_key}",
            },
            timeout=5.0,
        )
        response.raise_for_status()
    except (httpx.HTTPError, httpx.InvalidURL):
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=DatabaseDisconnected().model_dump(),
        )

    return DatabaseConnected()

from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str = "jobscope-api"


class DatabaseHealthResponse(HealthResponse):
    database: Literal["connected"] = "connected"

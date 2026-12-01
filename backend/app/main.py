from fastapi import FastAPI
from fastapi.exceptions import HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import OperationalError

from app.config import settings
from app.core.exceptions import (
    database_operational_error_handler,
    http_exception_handler,
    validation_exception_handler,
)
from app.routers.auth import router as auth_router
from app.routers.tickets import router as tickets_router
from app.routers.categories import router as categories_router
from app.routers.agent import active_agents_router, router as agent_router
from app.routers.attachments import router as attachments_router
from app.routers.cms import router as cms_router
from app.routers.admin import router as admin_router
from app.routers.notifications import router as notifications_router
from app.routers.dashboard import router as dashboard_router


app = FastAPI(
    title="AssistFlow API",
    version="0.1.0",
    description="Customer Support and Knowledge Management API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(OperationalError, database_operational_error_handler)
app.include_router(auth_router)
app.include_router(tickets_router)
app.include_router(categories_router)
app.include_router(agent_router)
app.include_router(active_agents_router)
app.include_router(attachments_router)
app.include_router(cms_router)
app.include_router(admin_router)
app.include_router(notifications_router)
app.include_router(dashboard_router)


@app.get("/health")
def health():
    return {"status": "ok"}

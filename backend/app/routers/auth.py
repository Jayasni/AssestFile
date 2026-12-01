from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.core.rate_limiter import login_rate_limiter
from app.core.security import create_access_token, hash_password, verify_password
from app.database import get_db
from app.models import User
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    UserResponse,
)


router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def auth_error(status_code: int, code: str, message: str):
    from fastapi import HTTPException

    raise HTTPException(
        status_code=status_code,
        detail={
            "error": {
                "code": code,
                "message": message,
                "details": None,
            }
        },
    )


@router.post("/register", status_code=status.HTTP_201_CREATED, response_model=UserResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    normalized_email = str(payload.email).strip().lower()
    existing = db.query(User).filter_by(email=normalized_email).one_or_none()
    if existing is not None:
        auth_error(
            409,
            "DUPLICATE_RESOURCE",
            "An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role="customer",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    normalized_email = str(payload.email).strip().lower()
    client_ip = request.client.host if request.client else "unknown"
    limited, retry_after = login_rate_limiter.is_limited(
        client_ip,
        normalized_email,
    )
    if limited:
        return JSONResponse(
            status_code=429,
            headers={"Retry-After": str(retry_after)},
            content={
                "error": {
                    "code": "RATE_LIMIT_EXCEEDED",
                    "message": "Too many failed login attempts.",
                    "details": None,
                }
            },
        )

    user = db.query(User).filter_by(email=normalized_email).one_or_none()
    if (
        user is None
        or not verify_password(payload.password, user.password_hash)
    ):
        login_rate_limiter.record_failure(client_ip, normalized_email)
        auth_error(
            401,
            "INVALID_CREDENTIALS",
            "Email or password is incorrect.",
        )
    if not user.is_active:
        auth_error(
            403,
            "ACCOUNT_DEACTIVATED",
            "This account has been deactivated.",
        )

    login_rate_limiter.clear_failures(client_ip, normalized_email)
    token = create_access_token(user.id, user.role)
    return LoginResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
    )


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)):
    return current_user

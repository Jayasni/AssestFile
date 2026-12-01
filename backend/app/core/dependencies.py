import jwt
from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.database import get_db
from app.models import User


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "TOKEN_INVALID",
                    "message": "A valid bearer token is required.",
                    "details": None,
                }
            },
        )

    token = authorization.removeprefix("Bearer ").strip()
    try:
        payload = decode_access_token(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "TOKEN_EXPIRED",
                    "message": "The access token has expired.",
                    "details": None,
                }
            },
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "TOKEN_INVALID",
                    "message": "The access token is invalid.",
                    "details": None,
                }
            },
        )

    try:
        user_id = int(payload["sub"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "TOKEN_INVALID",
                    "message": "The access token is invalid.",
                    "details": None,
                }
            },
        )

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "TOKEN_INVALID",
                    "message": "The access token is invalid.",
                    "details": None,
                }
            },
        )
    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail={
                "error": {
                    "code": "ACCOUNT_DEACTIVATED",
                    "message": "This account has been deactivated.",
                    "details": None,
                }
            },
        )
    return user


def require_roles(*roles: str):
    def guard(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=403,
                detail={
                    "error": {
                        "code": "INSUFFICIENT_PERMISSIONS",
                        "message": "You do not have permission to perform this action.",
                        "details": None,
                    }
                },
            )
        return current_user

    return guard

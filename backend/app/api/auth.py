from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.common import user_payload
from app.core.config import settings
from app.db import get_db
from app.models import AuthSession, RoleAssignment, StudentProfile, User
from app.schemas import LoginRequest, RefreshRequest, RegisterRequest
from app.security import (
    create_access_token,
    hash_password,
    issue_refresh_session,
    require_roles,
    token_hash,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def token_response(db: Session, user: User) -> dict:
    refresh_token, refresh_expires = issue_refresh_session(db, user)
    return {
        "user": user_payload(user),
        "token": create_access_token(user),
        "refreshToken": refresh_token,
        "refreshExpiresAt": refresh_expires.isoformat(),
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if payload.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Officer and administrator accounts must be provisioned by an administrator.",
        )
    email = str(payload.email).lower()
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")
    user = User(email=email, full_name=payload.name.strip(), password_hash=hash_password(payload.password))
    db.add(user)
    db.flush()
    db.add(RoleAssignment(user_id=user.id, role="student"))
    db.add(
        StudentProfile(
            user_id=user.id,
            branch=payload.branch or "",
            graduation_year=payload.graduation_year or 2026,
        )
    )
    result = token_response(db, user)
    db.commit()
    return result


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == str(payload.email).lower()))
    if user is None or user.status != "active" or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if payload.role and user.role != payload.role:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="The selected role does not match this account.")
    result = token_response(db, user)
    db.commit()
    return result


@router.get("/me")
def current_user(user: User = Depends(require_roles("student", "officer", "admin"))):
    return user_payload(user)


@router.patch("/onboarding")
def update_onboarding(
    payload: dict,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    onboarded = payload.get("onboarded")
    if not isinstance(onboarded, bool):
        raise HTTPException(status_code=422, detail="onboarded must be a boolean.")
    user.onboarded = onboarded
    db.commit()
    db.refresh(user)
    return user_payload(user)


@router.post("/refresh")
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)):
    session = db.scalar(
        select(AuthSession).where(
            AuthSession.refresh_token_hash == token_hash(payload.refresh_token),
            AuthSession.revoked_at.is_(None),
        )
    )
    now = datetime.now(timezone.utc)
    if session is None:
        raise HTTPException(status_code=401, detail="Refresh token is invalid or already rotated.")
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    user = db.get(User, session.user_id)
    if expires_at <= now or user is None or user.status != "active":
        session.revoked_at = now
        db.commit()
        raise HTTPException(status_code=401, detail="Refresh session expired.")
    session.revoked_at = now
    new_refresh, new_expiration = issue_refresh_session(db, user)
    db.commit()
    return {
        "token": create_access_token(user),
        "refreshToken": new_refresh,
        "refreshExpiresAt": new_expiration.isoformat(),
    }


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    payload: RefreshRequest | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student", "officer", "admin")),
):
    if payload:
        session = db.scalar(
            select(AuthSession).where(
                AuthSession.user_id == user.id,
                AuthSession.refresh_token_hash == token_hash(payload.refresh_token),
                AuthSession.revoked_at.is_(None),
            )
        )
        if session:
            session.revoked_at = datetime.now(timezone.utc)
            db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

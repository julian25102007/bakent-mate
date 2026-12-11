from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..audit import audit
from ..db import get_db
from ..models import User
from ..security import PERMISSIONS, create_token, current_payload, current_user, hash_password, revoke, verify_password

router = APIRouter()


class LoginIn(BaseModel):
    email: str | None = None
    matricula: str | None = None
    password: str


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    matricula: str = Field(min_length=3, max_length=20, pattern=r"^[A-Za-z0-9-]+$")
    email: str = Field(min_length=3, max_length=190, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=200)


def user_out(user: User) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email, "matricula": user.matricula, "role": user.role}


@router.post("/auth/login")
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    # Se puede entrar con correo o con matrícula.
    if body.matricula and body.matricula.strip():
        identifier = {"matricula": body.matricula.strip().upper()}
        user = db.scalar(select(User).where(User.matricula == body.matricula.strip().upper()))
    elif body.email and body.email.strip():
        identifier = {"email": body.email.strip().lower()}
        user = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    else:
        raise HTTPException(422, "Indica correo o matrícula")
    if user is None or not user.is_active or not verify_password(body.password, user.password_hash):
        audit(db, user, "auth.login_failed", "user", user.id if user else None, request, identifier)
        db.commit()
        raise HTTPException(401, "Credenciales inválidas")
    audit(db, user, "auth.login", "user", user.id, request)
    db.commit()
    return {"token": create_token(user), "user": user_out(user)}


@router.post("/auth/register", status_code=201)
def register(body: RegisterIn, request: Request, db: Session = Depends(get_db)):
    """Alta pública: crea una cuenta de consulta (viewer) e inicia sesión."""
    email = body.email.strip().lower()
    matricula = body.matricula.strip().upper()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Ya existe una cuenta con ese correo")
    if db.scalar(select(User).where(User.matricula == matricula)):
        raise HTTPException(409, "Ya existe una cuenta con esa matrícula")
    user = User(name=body.name.strip(), email=email, matricula=matricula, role="viewer", password_hash=hash_password(body.password))
    db.add(user)
    db.flush()
    audit(db, user, "auth.register", "user", user.id, request, {"email": email})
    db.commit()
    return {"token": create_token(user), "user": user_out(user)}


@router.get("/auth/me")
def me(user: User = Depends(current_user)):
    return {**user_out(user), "permissions": sorted(PERMISSIONS.get(user.role, set()))}


@router.post("/auth/refresh")
def refresh(
    request: Request,
    payload: dict = Depends(current_payload),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Entrega un token nuevo y revoca el actual."""
    revoke(db, payload)
    audit(db, user, "auth.refresh", "user", user.id, request)
    db.commit()
    return {"token": create_token(user), "user": user_out(user)}


@router.post("/auth/logout", status_code=204)
def logout(
    request: Request,
    payload: dict = Depends(current_payload),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    revoke(db, payload)
    audit(db, user, "auth.logout", "user", user.id, request)
    db.commit()
    return Response(status_code=204)

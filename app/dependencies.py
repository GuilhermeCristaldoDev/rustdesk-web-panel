
import jwt
from sqlmodel import select
from fastapi import Cookie, HTTPException, Request

from .database import SessionDep
from .security import decode_token
from .models.user import User
from .config import settings

def _get_valid_username( request: Request, session: SessionDep) -> str | None:
    token = request.cookies.get(settings.COOKIE_NAME)

    if not token:
        return None

    try:
        username = decode_token(token)
    except jwt.PyJWTError:
        return None

    user_exists = session.exec(select(User.username).where(User.username == username)).first()

    return user_exists


def current_user(request: Request, session: SessionDep) -> str:
    username = _get_valid_username(request, session)

    if not username:
        raise HTTPException(status_code=401, detail="Sessão inválida ou usuário não encontrado")
    return username

def optional_user(request: Request, session: SessionDep) -> str | None:
    return _get_valid_username(request, session)
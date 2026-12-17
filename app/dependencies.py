
import jwt
from sqlmodel import select
from fastapi import Cookie, HTTPException

from .database import SessionDep
from .security import decode_token
from .models.user import User

def _get_valid_username( session: SessionDep, access_token: str | None = Cookie(default=None)) -> str | None:
    if not access_token:
        return None

    try:
        username = decode_token(access_token)
    except jwt.PyJWTError:
        return None

    user_exists = session.exec(select(User.username).where(User.username == username)).first()

    return user_exists


def current_user(session: SessionDep, access_token: str | None = Cookie(default=None)) -> str:
    username = _get_valid_username(session, access_token)

    if not username:
        raise HTTPException(status_code=401, detail="Sessão inválida ou usuário não encontrado")
    return username

def optional_user(session: SessionDep, access_token: str | None = Cookie(default=None)) -> str | None:
    return _get_valid_username(session, access_token)
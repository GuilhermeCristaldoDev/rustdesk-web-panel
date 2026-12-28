from datetime import datetime, timedelta, timezone

from fastapi import Request, HTTPException
import jwt
import pytest

from app.dependencies import current_user, optional_user
from app.security import create_token
from tests.conftest import TEST_USER_CREDENTIALS, create_test_user
from app.config import settings

def _create_fake_request_with_cookie(token: str | None = None):
    headers = []

    if token is not None:
        headers.append((b"cookie", f"{settings.COOKIE_NAME}={token}".encode()))
    
    return Request({"type": "http", "headers": headers})

def test_valid_current_user(session):
    user = create_test_user(session)

    token = create_token(user.username)

    username = current_user(_create_fake_request_with_cookie(token), session)

    assert username == user.username

@pytest.mark.parametrize("token", [
     None,
     "",
     "token-qualquer"
])
def test_current_user_without_cookie_or_missing_token(session, token):
    request = _create_fake_request_with_cookie(token)

    with pytest.raises(HTTPException) as exc_info:
            current_user(request, session)

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Sessão inválida ou usuário não encontrado"


def test_current_user_expired_token(session):
    user = create_test_user(session)

    expired_payload = {
        "sub": user.username,
        "exp": datetime.now(timezone.utc) - timedelta(minutes=5)
    }

    expired_token = jwt.encode(expired_payload, settings.JWT_SECRET, algorithm=settings.ALGORITHM)

    with pytest.raises(HTTPException) as exc_info:
        current_user(_create_fake_request_with_cookie(expired_token), session)
     
    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Sessão inválida ou usuário não encontrado"


def test_current_user_wrong_signature(session):
    user = create_test_user(session)

    fake_token = jwt.encode({
        "sub": user.username}, 
        "invalid-token-with-32-bytes-to-test", 
        algorithm=settings.ALGORITHM    
    )

    with pytest.raises(HTTPException) as exc_info:
        current_user(_create_fake_request_with_cookie(fake_token), session)

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Sessão inválida ou usuário não encontrado"


def test_current_user_deleted_from_db(session):
    token = create_token("fake_user")

    with pytest.raises(HTTPException) as exc_info:
        current_user(_create_fake_request_with_cookie(token), session)

    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Sessão inválida ou usuário não encontrado"


def test_optional_user_valid(session):
    user = create_test_user(session)
    token = create_token(user.username)

    assert optional_user(_create_fake_request_with_cookie(token), session) == user.username

def test_optional_user_invalid_returns_none(session):
    assert optional_user(_create_fake_request_with_cookie(None), session) is None
    assert optional_user(_create_fake_request_with_cookie("invalid-fake-token"), session) is None






import pytest

from app.models.user import User
from app.config import settings

from tests.conftest import create_test_user, TEST_USER_CREDENTIALS
from app.messages import INVALID_CREDENTIALS, LOGOUT_SUCCESS

def test_login_success(http_client, session):
    create_test_user(session)

    response = http_client.post(
        "/auth/login",
        json=TEST_USER_CREDENTIALS
    )

    assert response.status_code == 200
    assert settings.COOKIE_NAME in response.cookies


def test_login_wrong_password(http_client, session):
    create_test_user(session)

    response = http_client.post(
        "/auth/login",
        json={ "username": TEST_USER_CREDENTIALS["username"], "password": "abc123"}
    )

    assert response.status_code == 401
    assert response.json() == {"detail": INVALID_CREDENTIALS}
    assert settings.COOKIE_NAME not in response.cookies

def test_login_blank_password(http_client, session):
    create_test_user(session)

    response = http_client.post(
        "/auth/login",
        json={"username": TEST_USER_CREDENTIALS["username"], "password": ""}
    )

    assert response.status_code == 401
    assert response.json() == {"detail": INVALID_CREDENTIALS}
    assert settings.COOKIE_NAME not in response.cookies

def test_login_invalid_user(http_client):
    response = http_client.post(
        "/auth/login",
        json={"username": "usuario_inexistente", "password": TEST_USER_CREDENTIALS["password"]}
    )

    assert response.status_code == 401
    assert response.json() == {"detail": INVALID_CREDENTIALS}
    assert settings.COOKIE_NAME not in response.cookies

def test_logout_user(logged_in_client):

    assert settings.COOKIE_NAME in logged_in_client.cookies

    response = logged_in_client.post("/auth/logout")

    assert response.status_code == 200
    assert response.json() == {"message": LOGOUT_SUCCESS}
    assert settings.COOKIE_NAME not in logged_in_client.cookies

def test_logot_without_session(http_client):

    response = http_client.post("/auth/logout")

    assert response.status_code == 200
    







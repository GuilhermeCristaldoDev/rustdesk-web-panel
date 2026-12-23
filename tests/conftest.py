import os 
import pytest 
from cryptography.fernet import Fernet

os.environ["ENVIRONMENT"] = "dev"
os.environ["JWT_SECRET"] = "chave-secreta-com-mais-de-16-characteres"
os.environ["PASSWORD_KEY"] = Fernet.generate_key().decode()

from sqlmodel.pool import StaticPool
from fastapi.testclient import TestClient
from sqlmodel import SQLModel, Session, create_engine

from app.main import app
from app.database import get_session
from app.security import hash_password
from app.dependencies import current_user, optional_user
from app.models.user import User

TEST_USER_CREDENTIALS = {
    "username": "admin",
    "password": "admin123"
}

def create_test_user(
        session: Session, 
        *, 
        username: str = TEST_USER_CREDENTIALS["username"], 
        password: str = TEST_USER_CREDENTIALS["password"]
    ) -> User:
    user = User(username=username, password_hash=hash_password(password))

    session.add(user)
    session.commit()

    return user

@pytest.fixture(name="session")
def session_fixture():
    engine = create_engine(
        "sqlite://", 
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


@pytest.fixture(name="http_client")
def client_fixture(session: Session):

    def get_session_override():
        return session

    app.dependency_overrides[get_session] = get_session_override
    with TestClient(app) as http_client:
        yield http_client
    app.dependency_overrides.pop(get_session, None)

@pytest.fixture(name="auth_http_client")
def auth_http_client_fixture(http_client: TestClient):
    app.dependency_overrides[optional_user] = lambda: "admin_test"
    app.dependency_overrides[current_user] = lambda: "admin_test"
    yield http_client
    app.dependency_overrides.pop(optional_user, None)
    app.dependency_overrides.pop(current_user, None)

@pytest.fixture(name="logged_in_client")
def logged_in_client_fixture(http_client: TestClient, session):
    create_test_user(session)

    response = http_client.post(
        "/auth/login",
        json=TEST_USER_CREDENTIALS
    )

    assert response.status_code == 200

    return http_client


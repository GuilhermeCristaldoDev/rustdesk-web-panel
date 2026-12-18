import jwt
from pwdlib import PasswordHash
from datetime import datetime, timezone, timedelta
from cryptography.fernet import Fernet

from .config import settings

_ph = PasswordHash.recommended()
f = Fernet(settings.PASSWORD_KEY)

def hash_password(password: str) -> str:
    return _ph.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return _ph.verify(plain_password, hashed_password)

def create_token(username: str) -> str:
    expire_token = datetime.now(timezone.utc) + timedelta(hours=settings.TOKEN_HOURS)
    return jwt.encode({"sub": username, "exp": expire_token}, settings.JWT_SECRET, algorithm=settings.ALGORITHM)

def decode_token(token: str) -> str:
    payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.ALGORITHM])
    return payload["sub"]

def encrypt_client_password(password: str) -> str:
    return f.encrypt(password.encode('utf-8')).decode("utf-8")

def decrypt_client_password(encrypted_password: str) -> str:
    return f.decrypt(encrypted_password.encode('utf-8')).decode('utf-8')


DUMMY_HASH = hash_password("qualquer-coisa")
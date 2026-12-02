import jwt
from pwdlib import PasswordHash
from datetime import datetime, timezone, timedelta
from cryptography.fernet import Fernet
from .config import JWT_SECRET, TOKEN_HOURS, ALGORITHM, PASSWORD_KEY

_ph = PasswordHash.recommended()

if PASSWORD_KEY:
    f = Fernet(PASSWORD_KEY)

def hash_password(password: str) -> str:
    return _ph.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return _ph.verify(plain_password, hashed_password)

def create_token(username: str) -> str:
    expire_token = datetime.now(timezone.utc) + timedelta(hours=TOKEN_HOURS)
    return jwt.encode({"sub": username, "exp": expire_token}, JWT_SECRET, algorithm=ALGORITHM)

def decode_token(token: str) -> str:
    payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
    return payload["sub"]

def encrypt_client_password(password: str) -> str:
    return f.encrypt(password.encode('utf-8')).decode("utf-8")

def decrypt_client_password(encrypted_password: str) -> str:
    return f.decrypt(encrypted_password.encode('utf-8')).decode('utf-8')


DUMMY_HASH = hash_password("qualquer-coisa")
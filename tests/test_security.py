from cryptography.fernet import InvalidToken
import jwt
import pytest

from app.security import (
    hash_password, 
    verify_password,
    create_token,
    decode_token,
    encrypt_client_password,
    decrypt_client_password
    )

def test_hash_password_and_verify_password():
    password = "SenhaSuperSegura@2026"
    hashed_password = hash_password(password)

    assert hashed_password != password
    assert verify_password(password, hashed_password) is True
    assert verify_password("senha_aleatoria", hashed_password) is False

def test_create_token_and_decode_token():
    username = "Username"
    token = create_token(username)

    assert token != username
    assert username == decode_token(token)

def test_encrypt_password_and_decrypt_password():
    password = "new_password"
    encrypted = encrypt_client_password(password)

    assert password != encrypted
    assert password == decrypt_client_password(encrypted)

def test_decode_invalid_token():
    with pytest.raises(jwt.InvalidTokenError):
        decode_token("token_invalido")

def test_decode_invalid_payload():
    with pytest.raises(InvalidToken):
        decrypt_client_password("texto-nao-cryptografado")
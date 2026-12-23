from pydantic import BaseModel
from fastapi import APIRouter, Response, HTTPException
from sqlmodel import select, Field

from ..models.user import User
from ..database import SessionDep 
from ..security import verify_password, create_token, DUMMY_HASH
from ..config import settings
from app.messages import INVALID_CREDENTIALS, LOGOUT_SUCCESS

router = APIRouter(prefix="/auth", tags=["auth"])

class LoginData(BaseModel):
    username: str = Field(max_length=50)
    password: str = Field(max_length=128)

@router.post("/login")
def login(data: LoginData, response: Response, session: SessionDep):
    user = session.exec(select(User).where(User.username == data.username)).first()

    hashed = user.password_hash if user else DUMMY_HASH
    valid = verify_password(data.password, hashed)

    if not user or not valid:
        raise HTTPException(401, INVALID_CREDENTIALS)

    response.set_cookie(
        settings.COOKIE_NAME, 
        create_token(user.username), 
        httponly=True, 
        secure=settings.is_cookie_secure, 
        samesite="strict", 
        max_age=settings.COOKIE_EXPIRE_TIME
    )
    return {"ok": True}

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key=settings.COOKIE_NAME, httponly=True, secure=settings.is_cookie_secure, samesite="strict")
    return {"message": LOGOUT_SUCCESS}

    

    

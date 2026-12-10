from datetime import datetime, timezone
import re

from typing import Annotated

from pydantic import BeforeValidator, AfterValidator
from sqlmodel import SQLModel, Field
from ..models.organization import Organization

def validate_rustdesk_password(value: str | None) -> str | None:
    if value is None:
        return None

    if not re.search(r"[A-Z]", value):
        raise ValueError("A senha deve ter pelo menos uma letra maiúscula")
    if not re.search(r"[a-z]", value):
        raise ValueError("A senha deve ter pelo menos uma letra minúscula")
    if not re.search(r"[0-9]", value):
        raise ValueError("A senha deve ter pelo menos um número")
    return value
  
def validate_rustdesk_id(value: str) -> str:
    if not value.isdigit():
        raise ValueError("O ID deve conter apenas números")
    return value

def void_to_none(value: str | None) -> str | None:
    if isinstance(value, str) and not value.strip():
        return None
    return value

RustDeskPassword = Annotated[str | None, Field(min_length=8, max_length=64),BeforeValidator(void_to_none), AfterValidator(validate_rustdesk_password)]
RustDeskId = Annotated[str, Field(min_length=8, max_length=10), AfterValidator(validate_rustdesk_id)]

#atributos comuns entre os pymodels
class ClientBase(SQLModel):
    id: RustDeskId
    name: str = Field(default="Novo Cliente",max_length=50)
    device: str | None = Field(default=None, max_length=50)
    organization_id: int

#tabela clientes
class Client(ClientBase, table=True):
    id: RustDeskId = Field(primary_key=True)
    name: str = Field(default="Novo Cliente",max_length=50, index=True)
    encrypted_password: str | None = None
    created_at: datetime | None = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
    last_session: datetime | None = Field(default=None, index=True)

    organization_id: int = Field(foreign_key="organization.id")

class ClientPublic(ClientBase):
    created_at: datetime | None = None
    last_session: datetime | None = None
    organization_name: str | None = None 

class ClientPage(SQLModel):
    items: list[ClientPublic]
    total: int

class ClientCreate(ClientBase):
    password: RustDeskPassword = None
        
class ClientUpdate(SQLModel):
    name: str | None = Field(default=None, max_length=50) 
    device: str | None = Field(default=None, max_length=50)
    password: RustDeskPassword = None
    organization_id: int | None = None

class ClientCredentials(SQLModel):
    password: RustDeskPassword
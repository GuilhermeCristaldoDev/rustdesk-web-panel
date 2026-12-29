from pydantic import BaseModel, ConfigDict
from sqlmodel import SQLModel, Field

class Organization(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True, index=True)
    name: str = Field(max_length=50,unique=True, index=True)
    store_password: bool = False

class OrganizationPublic(BaseModel):
    name: str 
    store_password: bool

class OrganizationsPage(BaseModel):
    items: list[Organization]
    total: int

class OrganizationCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=50)
    store_password: bool = False

class OrganizationUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=2, max_length=50)
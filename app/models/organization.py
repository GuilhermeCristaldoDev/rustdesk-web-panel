from sqlmodel import SQLModel, Field

class Organization(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True, index=True)
    name: str = Field(max_length=50,unique=True, index=True)
    store_password: bool = False

class OrganizationPublic(SQLModel):
    name: str 

class OrganizationsPage(SQLModel):
    items: list[Organization]
    total: int

class OrganizationCreate(SQLModel):
    name: str = Field(min_length=1, max_length=50)
    store_password: bool = False

class OrganizationUpdate(SQLModel):
    name: str | None = Field(default=None, min_length=2, max_length=50)
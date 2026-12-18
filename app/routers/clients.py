from datetime import datetime, timezone
from typing import Annotated
from fastapi import APIRouter, HTTPException, Query
from sqlmodel import col, or_, select, func

from ..database import SessionDep
from ..models.client import Client, ClientCreate, ClientUpdate, ClientPublic, ClientCredentials, ClientPage
from ..models.organization import Organization
from ..security import encrypt_client_password, decrypt_client_password

router = APIRouter(prefix="/clients", tags=["clients"])

@router.get("/", response_model=ClientPage)
def read_clients(
    session: SessionDep,
    search: str | None = Query(None, min_length=2, description="Busca por apelido, ID ou dispositivo"),
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=0, le=10)] = 10
    ):

    statement = (
        select(Client, Organization.name).join(Organization, col(Client.organization_id) == col(Organization.id)).order_by(col(Client.name).asc(), col(Client.id).desc()))
    
    statement_to_count = select(func.count(col(Client.id)))

    if search:
        clean_search = search.strip()

        if clean_search.isdigit():
            filter = col(Client.id).startswith(clean_search)
            
        else:
            term = f"%{clean_search}%"
            filter = or_(
                        col(Client.name).ilike(term),
                        col(Client.device).ilike(term)
                    )

        statement = statement.where(filter)
        statement_to_count = statement_to_count.where(filter)
            
        
    total = session.exec(statement_to_count).one()

    results = session.exec(statement.offset(offset).limit(limit)).all()

    clients = [
        {**client.model_dump(), "organization_name": org_name}
        for client, org_name in results
    ]

    return {"items": clients, "total": total}

@router.get("/{client_id}", response_model=ClientPublic)
def read_client(client_id: str, session: SessionDep):
    client = session.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    return client

@router.post("/", response_model=ClientPublic)
def create_client(client: ClientCreate, session: SessionDep):
    client_exists = session.get(Client, client.id)
    if client_exists:
        raise HTTPException(status_code=409, detail="Este ID de conexão remota já está cadastrado")

    organization = session.get(Organization, client.organization_id)

    if not organization:
        raise HTTPException(status_code=404, detail="Essa organização não existe")

    extra_data = {}
    if client.password and organization.store_password:
        extra_data["encrypted_password"] = encrypt_client_password(client.password)

    db_client = Client.model_validate(client, update=extra_data)    

    session.add(db_client)
    session.commit()
    session.refresh(db_client)
    return db_client

@router.post("/credentials/{client_id}", response_model=ClientCredentials)
def read_credentials(client_id: str, session: SessionDep):
    client = session.get(Client, client_id)
    if not client: 
        raise HTTPException(status_code=404, detail="Cliente não encontado")

    if not client.encrypted_password:
        plain_password = ""
    else:
        plain_password = decrypt_client_password(client.encrypted_password)

    client_data = {
        "last_session": datetime.now(timezone.utc)
    }

    client.sqlmodel_update(client_data)
    session.add(client)
    session.commit()
    session.refresh(client)

    return ClientCredentials(password=plain_password)

@router.delete("/{client_id}")
def delete_client(client_id: str, session: SessionDep):
    client = session.get(Client, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Cliente não foi encontrado")
    session.delete(client)
    session.commit()
    return {"ok": True}

@router.patch("/{client_id}", response_model=ClientPublic)
def update_client(client_id: str, client: ClientUpdate,session: SessionDep):
    client_db = session.get(Client, client_id)
    if not client_db:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    
    client_data = client.model_dump(exclude_unset=True)

    org_id = client_data.get("organization_id", client_db.organization_id)
    organization = session.get(Organization, org_id)

    if not organization:
        raise HTTPException(status_code=404, detail="Essa organização não existe")

    new_password = client_data.pop("password", None)

    if not organization.store_password:
        client_data["encrypted_password"] = None
    elif new_password:
        client_data["encrypted_password"] = encrypt_client_password(new_password)

    client_db.sqlmodel_update(client_data)
    session.add(client_db)
    session.commit()
    session.refresh(client_db)
    return client_db    

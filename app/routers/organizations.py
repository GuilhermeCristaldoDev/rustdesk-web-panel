from fastapi import APIRouter, HTTPException, Query
from typing import Annotated
from pydantic import StringConstraints
from sqlmodel import String, cast, select, col, func, exists

from ..models.organization import Organization, OrganizationPublic, OrganizationCreate, OrganizationsPage, OrganizationUpdate
from ..models.client import Client
from ..database import SessionDep

router = APIRouter(prefix="/organizations", tags=["organizations"])

SearchQuery = Annotated[
    str | None,
    StringConstraints(strip_whitespace=True, min_length=1),
    Query(description="Busca por nome ou ID")
]

@router.get("/", response_model=OrganizationsPage)
def list_organizations(
    session: SessionDep,
    search: SearchQuery = None,
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=10)] = 10
    ):

    statement = select(Organization).order_by(col(Organization.name).asc(), col(Organization.id).asc())
    count_statement = select(func.count(col(Organization.id)))

    if search:
        clean_search = search.strip()

        if clean_search.isdigit():
            filter = cast(col(Organization.id), String).startswith(clean_search)
        else:
            term = f"%{clean_search}%"

            filter = col(Organization.name).ilike(term)

        statement = statement.where(filter)
        count_statement = count_statement.where(filter)
    
    organizations = session.exec(statement.offset(offset).limit(limit)).all()
    total = session.exec(count_statement).one()

    return {"items": organizations, "total": total}

@router.get("/list_all", response_model=list[Organization])
def list_all_organizaionts(
    session: SessionDep
    ):
    statement = select(Organization).order_by(col(Organization.name).asc(), col(Organization.id).asc())

    organizations = session.exec(statement).all()

    return organizations

@router.get("/{organization_id}", response_model=OrganizationPublic)
def read_organization(
    session: SessionDep,
    organization_id: int 
    ):

    organization = session.get(Organization, organization_id)

    if not organization:
        raise HTTPException(status_code=404, detail="Essa organização não existe")

    return organization
    

@router.post("/", response_model=OrganizationPublic)
def create_organization(
    session: SessionDep,
    organization: OrganizationCreate
    ):

    statement = select(Organization.name).where(func.lower(Organization.name) == organization.name.lower())

    organizaton_exists = session.exec(statement).first()

    if organizaton_exists:
        raise HTTPException(status_code=409, detail="Esse nome de organização já existe")

    db_organization = Organization.model_validate(organization)

    session.add(db_organization)
    session.commit()
    session.refresh(db_organization)

    return db_organization

@router.delete("/{organization_id}")
def delete_organization(
    session: SessionDep,
    organization_id: int
    ):

    organization = session.get(Organization, organization_id)

    if not organization:
        raise HTTPException(status_code=404, detail="Essa organização não existe")

    statement = select(
        exists().where(col(Client.organization_id) == organization_id)
    )
    has_client = session.exec(statement).one()

    if has_client:
        raise HTTPException(status_code=409, detail="Não é possivel excluir organizações que possuem clientes ativos!")

    session.delete(organization)
    session.commit()

    return {"ok": True}

@router.patch("/{organization_id}", response_model=OrganizationPublic)
def update_organization(
    session: SessionDep,
    organization: OrganizationUpdate,
    organization_id: int
    ):

    organization_db = session.get(Organization, organization_id)

    if not organization_db:
        raise HTTPException(status_code=404, detail="Essa organização não existe")

    organization_data = organization.model_dump(exclude_unset=True)

    if "name" in organization_data and organization_data["name"].lower() != organization_db.name.lower():
        has_organization = session.exec(select(exists().where(func.lower(col(Organization.name)) == organization_data["name"].lower()))).one()

        if has_organization:
            raise HTTPException(status_code=409, detail="Esse nome de organização já existe")

    organization_db.sqlmodel_update(organization_data)

    session.add(organization_db)
    session.commit()
    session.refresh(organization_db)

    return organization_db




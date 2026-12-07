from fastapi import APIRouter, Query
from typing import Annotated
from sqlmodel import select, col, func

from ..models.organization import Organization, OrganizationPublic
from ..database import SessionDep

router = APIRouter(prefix="/organization", tags=["organizations"])

@router.get("/", response_model=OrganizationPublic)
def read_organization(
    session: SessionDep,
    offset: int = 0,
    limit: Annotated[int, Query(ge=1, le=10)] = 10
    ):
    
    statement = select(Organization).order_by(col(Organization.name).asc(), col(Organization.id).asc())
    count_statement = select(func.count(col(Organization.id)))

    organizations = session.exec(statement.offset(offset).limit(limit)).all()
    total = session.exec(count_statement).one()

    return {"items": organizations, "total": total}

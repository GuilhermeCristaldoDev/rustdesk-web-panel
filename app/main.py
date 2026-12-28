from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, RedirectResponse

from .database import create_db_and_tables
from .routers import organizations, auth, clients
from .dependencies import current_user, optional_user
from .config import settings

STATIC_DIR = Path(__file__).resolve().parent / "static"
PAGES_DIR = Path(__file__).resolve().parent / "pages"

is_prod = settings.ENVIRONMENT == "prod"

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield

app = FastAPI(
    lifespan=lifespan,
    docs_url=None if is_prod else "/docs",
    redoc_url=None if is_prod else "/redoc",
    openapi_url=None if is_prod else "/openapi.json"
)

app.include_router(auth.router)
app.include_router(clients.router, dependencies=[Depends(current_user)])
app.include_router(organizations.router, dependencies=[Depends(current_user)])    

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
def login_page(user: str | None = Depends(optional_user)):
    if user:
        return RedirectResponse("/panel", status_code=303)
    return FileResponse(PAGES_DIR / "login.html")
    
@app.get("/panel")
def panel_page(user: str | None = Depends(optional_user)):
    if not user:
        return RedirectResponse("/", status_code=307) 
    return FileResponse(PAGES_DIR / "panel.html")

@app.get("/organizations_page")
def organization_page(user: str | None = Depends(optional_user)):
    if not user:
        return RedirectResponse("/", status_code=307)
    return FileResponse(PAGES_DIR / "organizations.html")


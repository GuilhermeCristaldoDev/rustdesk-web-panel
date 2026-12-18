FROM python:3.15-slim

# Copia o binário oficial do uv para dentro da imagem
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

# Configurações recomendadas para Python e uv em containers
ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

# Instala apenas as dependências primeiro (aproveita o cache do Docker)
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-install-project --no-dev

# Copia o restante do código do projeto
COPY . .

# Sincroniza o projeto e cria a pasta de dados do SQLite
RUN uv sync --frozen --no-dev && mkdir -p /app/data

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

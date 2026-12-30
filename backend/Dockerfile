FROM python:3.13-slim
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/uv
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 UV_NO_CACHE=1 PATH="/srv/.venv/bin:$PATH"
WORKDIR /srv
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev
COPY . .
RUN useradd --system loja
USER loja
EXPOSE 8000
HEALTHCHECK --interval=5s --timeout=4s --retries=12 CMD ["python", "-c", "import os, urllib.request as u; u.urlopen(f'http://127.0.0.1:{os.getenv(\"PORT\", \"8000\")}/saude', timeout=3)"]
# aplica as migrações, põe os sabores novos e sobe a API
CMD ["sh", "-c", "python -m app.publicar && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]

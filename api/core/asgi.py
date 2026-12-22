"""The ASGI entry point: `uvicorn api.core.asgi:app`. The only module that builds the served application."""

from api.core.main import create_app

app = create_app()

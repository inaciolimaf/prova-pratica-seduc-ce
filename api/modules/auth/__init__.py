"""Accounts and sessions (spec 03): who may use the app. The public interface of the module.

Other code imports only what is listed here. `api/core/main.py` mounts the routers and applies
`require_session` to every route of the API; `api/cli.py` creates the first administrator through
`create_admin`.
"""

from api.modules.auth.accounts import create_user
from api.modules.auth.admin_routes import router as admin_router
from api.modules.auth.deps import require_session
from api.modules.auth.models import Role, User
from api.modules.auth.routes import account_router, public_router

__all__ = [
    "Role",
    "User",
    "account_router",
    "admin_router",
    "create_user",
    "public_router",
    "require_session",
]

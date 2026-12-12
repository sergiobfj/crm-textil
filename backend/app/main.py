from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.health import router as health_router
from app.api.auth import router as auth_router
from app.core.config import settings

app = FastAPI(
    title="SECCO Têxtil API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

app.include_router(
    auth_router,
    prefix="/auth",
    tags=["Auth"],
)

app.include_router(
    health_router,
    tags=["Health"],
)

@app.get("/health")
def health():
    return {"status": "ok"}


# DEBUG: listar todas as rotas registradas
print("\n===== ROTAS REGISTRADAS =====")
for route in app.routes:
    try:
        print(route.path)
    except:
        pass
print("=============================\n")
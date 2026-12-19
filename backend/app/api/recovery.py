import logging

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from supabase import Client

from app.core.config import Settings, get_settings
from app.core.security import security
from app.schemas.auth import RecoverRequest, ResetPasswordRequest
from app.services.supabase import get_supabase_auth

logger = logging.getLogger(__name__)

router = APIRouter()

RECOVER_MESSAGE = (
    "Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha."
)
RESET_MESSAGE = "Senha redefinida. Entre com a nova senha."
INVALID_LINK = "Link inválido ou expirado. Solicite uma nova recuperação de acesso."
WEAK_PASSWORD = "Não foi possível usar essa senha. Escolha outra senha mais forte."
UNAVAILABLE = "Serviço indisponível. Tente novamente em instantes."


def send_recovery_email(supabase_auth: Client, email: str, redirect_to: str) -> None:
    try:
        supabase_auth.auth.reset_password_for_email(
            email,
            {"redirect_to": redirect_to},
        )
    except Exception as exc:
        # Não registra o e-mail nem a mensagem do Supabase, só o tipo da falha.
        logger.warning(
            "Falha ao solicitar recuperação de acesso: %s", type(exc).__name__
        )


@router.post(
    "/recover",
    status_code=202,
    summary="Solicitar recuperação de acesso",
    description=(
        "Envia um link temporário e de uso único para redefinir a senha. "
        "A resposta é sempre a mesma, exista ou não a conta."
    ),
)
def recover(
    data: RecoverRequest,
    background_tasks: BackgroundTasks,
    supabase_auth: Client = Depends(get_supabase_auth),
    settings: Settings = Depends(get_settings),
):
    background_tasks.add_task(
        send_recovery_email,
        supabase_auth,
        data.email,
        settings.password_reset_redirect_url,
    )
    return {"message": RECOVER_MESSAGE}


def _auth_headers(settings: Settings, token: str) -> dict[str, str]:
    return {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {token}",
    }


@router.post(
    "/reset-password",
    summary="Definir nova senha",
    description=(
        "Recebe o token de recuperação do link (header Authorization: Bearer) "
        "e a nova senha. Depois da troca, encerra as sessões do usuário."
    ),
    responses={
        400: {"description": "Link inválido, expirado ou já usado"},
        422: {"description": "Senha recusada"},
        503: {"description": "Serviço indisponível"},
    },
)
def reset_password(
    data: ResetPasswordRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security),
    settings: Settings = Depends(get_settings),
):
    # Chamada REST direta, sem guardar a sessão de recuperação em cliente compartilhado.
    base_url = settings.supabase_url.rstrip("/")
    headers = _auth_headers(settings, credentials.credentials)

    try:
        response = httpx.put(
            f"{base_url}/auth/v1/user",
            json={"password": data.password},
            headers=headers,
            timeout=5.0,
        )
    except (httpx.HTTPError, httpx.InvalidURL) as exc:
        raise HTTPException(status_code=503, detail=UNAVAILABLE) from exc

    if response.status_code in (401, 403):
        raise HTTPException(status_code=400, detail=INVALID_LINK)
    if response.status_code == 422:
        raise HTTPException(status_code=422, detail=WEAK_PASSWORD)
    if response.is_error:
        raise HTTPException(status_code=503, detail=UNAVAILABLE)

    # Encerra todas as sessões, inclusive a de recuperação. Falha aqui não
    # desfaz a troca de senha, então é apenas registrada.
    try:
        httpx.post(
            f"{base_url}/auth/v1/logout",
            params={"scope": "global"},
            headers=headers,
            timeout=5.0,
        )
    except (httpx.HTTPError, httpx.InvalidURL) as exc:
        logger.warning("Falha ao encerrar sessões: %s", type(exc).__name__)

    return {"message": RESET_MESSAGE}

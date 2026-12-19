import json
from dataclasses import dataclass
from decimal import Decimal
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.security import security
from app.schemas.parties import Party, PartyCreate


def request(client: httpx.Client, method: str, path: str, **kwargs):
    try:
        response = client.request(method, path, **kwargs)
        response.raise_for_status()
        return json.loads(response.content, parse_float=Decimal)
    except httpx.HTTPStatusError as exc:
        code = exc.response.status_code
        if code == 401 or (path == "/auth/v1/user" and code in (400, 403)):
            raise HTTPException(401, "Sessão inválida.") from exc
        if code == 403:
            raise HTTPException(403, "Acesso negado.") from exc
        if code == 409:
            raise HTTPException(409, "Conflito no cadastro.") from exc
        raise HTTPException(503, "Serviço indisponível.") from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(503, "Serviço indisponível.") from exc


@dataclass
class PartyStore:
    client: httpx.Client
    organization_id: UUID

    def rows(self, method, **kwargs):
        data = request(self.client, method, "/rest/v1/parties", **kwargs)
        try:
            rows = [Party.model_validate(row) for row in data]
        except (ValidationError, TypeError) as exc:
            raise HTTPException(503, "Resposta inválida.") from exc
        if any(row.organization_id != self.organization_id for row in rows):
            raise HTTPException(403, "Acesso negado.")
        return rows

    def list(self, limit: int, offset: int):
        return self.rows(
            "GET",
            params={
                "organization_id": f"eq.{self.organization_id}",
                "order": "name,id",
                "limit": limit,
                "offset": offset,
            },
        )

    def create(self, party: PartyCreate):
        rows = self.rows(
            "POST",
            headers={"Prefer": "return=representation"},
            json={
                **party.model_dump(mode="json"),
                "organization_id": str(self.organization_id),
            },
        )
        if len(rows) != 1:
            raise HTTPException(503, "Resposta inválida.")
        return rows[0]


def party_store(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    settings: Annotated[Settings, Depends(get_settings)],
):
    headers = {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {credentials.credentials}",
    }
    with httpx.Client(
        base_url=settings.supabase_url, headers=headers, timeout=5
    ) as client:
        user = request(client, "GET", "/auth/v1/user")
        try:
            uid = UUID(user["id"])
            profiles = request(
                client,
                "GET",
                "/rest/v1/profiles",
                params={"select": "id,organization_id,role", "id": f"eq.{uid}"},
            )
            (profile,) = profiles
            if UUID(profile["id"]) != uid or profile["role"] != "owner":
                raise HTTPException(403, "Acesso negado.")
            org = UUID(profile["organization_id"])
        except (KeyError, ValueError, TypeError, AttributeError) as exc:
            raise HTTPException(403, "Perfil sem acesso.") from exc
        yield PartyStore(client, org)

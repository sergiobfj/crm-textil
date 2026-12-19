from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.schemas.parties import Party, PartyCreate
from app.services.parties import PartyStore, party_store

router = APIRouter(
    prefix="/parties",
    tags=["Parties"],
    responses={
        401: {"description": "Sessão inválida"},
        403: {"description": "Acesso negado"},
        503: {"description": "Serviço indisponível"},
    },
)


@router.get("", summary="Listar clientes e fornecedores da organização")
def list_parties(
    store: Annotated[PartyStore, Depends(party_store)],
    limit: int = Query(100, ge=1, le=100),
    offset: int = Query(0, ge=0),
) -> list[Party]:
    return store.list(limit, offset)


@router.post(
    "",
    status_code=201,
    summary="Cadastrar cliente ou fornecedor",
    responses={409: {"description": "Conflito no cadastro"}},
)
def create_party(
    data: PartyCreate, store: Annotated[PartyStore, Depends(party_store)]
) -> Party:
    return store.create(data)

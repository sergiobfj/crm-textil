from fastapi import HTTPException, status
from supabase import Client


def get_user_profile(supabase: Client, user_id: str):
    response = (
        supabase
        .table("profiles")
        .select(
            "id, organization_id, full_name, role, "
            "organizations(id, name)"
        )
        .eq("id", user_id)
        .single()
        .execute()
    )

    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Perfil do usuário não encontrado.",
        )

    return response.data

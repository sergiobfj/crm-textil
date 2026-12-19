from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StrictBool, model_validator


class PartyCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1)
    phone: str | None = None
    city: str | None = None
    document: str | None = Field(
        default=None, pattern=r"^([0-9]{11}|[A-Z0-9]{12}[0-9]{2})$"
    )
    credit_limit: Decimal = Field(
        default=Decimal(0), ge=0, max_digits=14, decimal_places=2
    )
    notes: str | None = None
    is_customer: StrictBool = False
    is_supplier: StrictBool = False

    @model_validator(mode="after")
    def require_role(self):
        if not (self.is_customer or self.is_supplier):
            raise ValueError("Informe cliente, fornecedor ou ambos.")
        return self


class Party(PartyCreate):
    id: UUID
    organization_id: UUID
    created_at: datetime
    updated_at: datetime

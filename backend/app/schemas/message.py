from pydantic import BaseModel, ConfigDict, Field, field_validator


class TicketMessageCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    body: str = Field(min_length=1, max_length=5000)
    is_internal_note: bool = False

    @field_validator("body")
    @classmethod
    def body_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Message body must not be blank.")
        return value.strip()

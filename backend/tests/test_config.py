from secrets import token_urlsafe
from urllib.parse import quote

import pytest
from pydantic import ValidationError
from sqlalchemy.engine import make_url

from app.config import Settings


def test_database_url_normalizes_driver_and_preserves_encoded_password():
    password = "test@pass:word/%"
    encoded_password = quote(password, safe="")
    settings = Settings.model_validate(
        {
            "database_url": (
                "postgresql://test_user:"
                f"{encoded_password}@localhost:55440/assistflow_test"
            ),
            "jwt_secret": token_urlsafe(32),
        }
    )

    parsed_url = make_url(settings.database_url)

    assert parsed_url.drivername == "postgresql+psycopg"
    assert parsed_url.password == password


def test_database_url_rejects_non_psycopg_drivers():
    with pytest.raises(ValidationError):
        Settings.model_validate(
            {
                "database_url": (
                    "postgresql+asyncpg://test_user:test_password@localhost/test_db"
                ),
                "jwt_secret": token_urlsafe(32),
            }
        )

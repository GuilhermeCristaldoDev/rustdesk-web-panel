import pytest
from sqlmodel import select

from app.models.organization import Organization

class TestCreateOrganization:
    def test_create_organization_unauthenticated_user(self, http_client):
        organization_to_create = {
            "name": "Pantaneira Digital",
            "store_password": False
        }

        response = http_client.post("/organizations", json=organization_to_create)

        assert response.status_code == 401
        assert response.json()["detail"] == "Sessão inválida ou usuário não encontrado"

    def test_create_organization_successfully(self, auth_http_client, session):
        organization_to_create = {
            "name": "Pantaneira Digital",
            "store_password": False
        }

        response = auth_http_client.post("/organizations", json=organization_to_create)

        assert response.status_code == 200
        assert response.json() == organization_to_create

        organization = session.exec(select(Organization).where(Organization.name == organization_to_create["name"])).first()

        assert organization is not None
        assert organization.name == organization_to_create["name"]
        assert organization.store_password == organization_to_create["store_password"]

    @pytest.mark.parametrize("invalid_payload", [
        {},
        {"name": "", "store_password": False},
        {"name": " ", "store_password": False},
        {"name": "Pantaneira", "store_password": "abc"},
        {"name": "name_With_more_then_50_characters_pantaneira_pantaneira", "store_password": True},
    ])
    def test_create_organization_invalid_payload(self, auth_http_client, invalid_payload):
        response = auth_http_client.post("/organizations", json=invalid_payload)

        assert response.status_code == 422

    def test_create_organization_invalid_field(self, auth_http_client):
        invalid_payload = {
            "name": "Pantaneira",
            "is_password_stored": True
        }
        response = auth_http_client.post("/organizations", json=invalid_payload)

        assert response.status_code == 200
        assert response.json() == {"name": "Pantaneira", "store_password": False}


    @pytest.mark.parametrize("second_organization", [
        {"name": "Pantaneira"},
        {"name": "pantAneira"},
        {"name": "pantaneira"}
    ])
    def test_create_duplicate_organization_case_insensitive(self, auth_http_client, second_organization):
        organization = {
            "name": "Pantaneira"
        }

        response = auth_http_client.post("/organizations", json=organization)

        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Pantaneira"

        response = auth_http_client.post("/organizations", json=second_organization)

        assert response.status_code == 409
        assert response.json() == {"detail": "Esse nome de organização já existe"}










import pytest
from sqlmodel import select

from app.models.client import Client, RustDeskId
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


class TestGetOrganizations:
    @pytest.fixture
    def seed_organizations(self, session):
        orgs = [
            Organization(name="Zebra Tech", store_password=True),
            Organization(name="Alpha Corp", store_password=False),
            Organization(name="Pantaneira Digital", store_password=False),
        ]

        session.add_all(orgs)
        session.commit()
        for org in orgs:
            session.refresh(org)
        return orgs

    def test_get_empty_organizations(self, auth_http_client):
        response = auth_http_client.get("/organizations")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 0
        assert len(data["items"]) == 0

    def test_list_organizations_and_order(self, auth_http_client, seed_organizations):
        response = auth_http_client.get("/organizations/?offset=1&limit=1")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 3
        assert len(data["items"]) == 1
        assert data["items"][0]["name"] == "Pantaneira Digital"

    @pytest.mark.parametrize("query", [
        "search=",
        "search=%20%20",
        "offset=-1",
        "limit=0",
        "limit=11"
    ])
    def test_list_organizations_invalid_param(self, auth_http_client, query):

        response = auth_http_client.get(f"/organizations/?{query}") 

        assert response.status_code == 422

    def test_read_organization_not_found(self, auth_http_client):

        response = auth_http_client.get("/organizations/999")

        assert response.status_code == 404
        assert response.json()["detail"] == "Essa organização não existe"

    def test_read_organization_exists(self, auth_http_client, seed_organizations):

        org = seed_organizations[0]

        response = auth_http_client.get(f"/organizations/{org.id}")

        assert response.status_code == 200
        assert response.json() == {"name": org.name, "store_password": org.store_password}


    def test_search_organization_by_id(self, auth_http_client, seed_organizations):
        target_org = seed_organizations[0]
        response = auth_http_client.get("/organizations/?search=1")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert data["items"][0]["id"] == target_org.id

    def test_search_organization_by_name(self, auth_http_client, seed_organizations):

        response = auth_http_client.get("/organizations/?search=  pan    ")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert data["items"][0]["name"] == "Pantaneira Digital"

    def test_list_all_organizations(self, auth_http_client, session):
        orgs = [Organization(name=f"Org {i:02d}") for i in range (12, 0, -1)]

        session.add_all(orgs)
        session.commit()

        response = auth_http_client.get("/organizations/list_all")

        assert response.status_code == 200
        data = response.json()
        assert len(data) == 12
        assert data[0]["name"] == "Org 01"

    @pytest.mark.parametrize("end_point", [
        "/organizations",
        "/organizations/list_all",
        "/organizations/999"
    ])
    def test_get_and_list_all_organizations_with_unauthentidated_user(self, http_client, end_point):

        response = http_client.get(end_point)

        assert response.status_code == 401
        data = response.json()
        assert data["detail"] == "Sessão inválida ou usuário não encontrado"
        assert "total" not in data
        assert "items" not in data



class TestDeleteOrganization:
    def test_delete_organization_sucessfully(self, auth_http_client, session):
        org_to_keep = Organization(name="Org Manter")
        org_to_delete = Organization(name="Org Deletar")

        session.add(org_to_keep)
        session.add(org_to_delete)
        session.commit()

        response = auth_http_client.delete(f"/organizations/{org_to_delete.id}")

        assert response.status_code == 200
        assert response.json() == {"ok": True}
        assert session.get(Organization, org_to_delete.id) is None
        assert session.get(Organization, org_to_keep.id) is not None

    def test_delete_inexistent_organization(self, auth_http_client):
        response = auth_http_client.delete(f"/organizations/999")

        assert response.status_code == 404
        assert response.json()["detail"] == "Essa organização não existe"

    def test_delete_organization_with_clients(self, auth_http_client, session):
        org = Organization(name="Pantaneira Digital")
        session.add(org)        
        session.commit()
        session.refresh(org)

        assert org.id is not None

        client = Client(id="123456789", name="Cliente 01", organization_id=org.id)
        
        session.add(client)
        session.commit()
        

        response = auth_http_client.delete(f"/organizations/{org.id}")

        assert response.status_code == 409
        assert response.json()["detail"] == "Não é possivel excluir organizações que possuem clientes ativos!"
        assert session.get(Organization, org.id) is not None

    def test_delete_organization_with_unauthenticated_user(self, http_client, session):

        org = Organization(name="Pantaneira Digital")

        session.add(org)
        session.commit()
        session.refresh(org)

        response = http_client.delete(f"/organizations/{org.id}")

        assert response.status_code == 401
        assert response.json()["detail"] == "Sessão inválida ou usuário não encontrado"
        assert session.get(Organization, org.id) is not None

class TestUpdateOrganization:
    def test_update_organization_name(self, auth_http_client, session):
        org = Organization(name="Pantaneira Digital", store_password=True)

        name_to_update = "Zebra Tech"

        session.add(org)
        session.commit()
        session.refresh(org)

        response = auth_http_client.patch(f"/organizations/{org.id}", json={"name": name_to_update})

        assert response.status_code == 200
        data = response.json()
        assert data == {"name": name_to_update, "store_password": org.store_password}

    def test_ignore_update_store_password_on_update(self, auth_http_client, session):
        org = Organization(name="Pantaneira Digital", store_password=True)

        session.add(org)
        session.commit()
        session.refresh(org)

        response = auth_http_client.patch(f"/organizations/{org.id}", json={"store_password": False})

        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Pantaneira Digital"
        assert data["store_password"] is True

    def test_update_organization_name_to_existing_name(self, auth_http_client,session):
        org1 = Organization(name="Pantaneira Digital")
        org2 = Organization(name="Zebra Tech")

        session.add(org1)
        session.add(org2)
        session.commit()
        session.refresh(org2)

        assert org2.id

        response = auth_http_client.patch(f"/organizations/{org2.id}", json={"name": org1.name})

        assert response.status_code == 409  
        data = response.json()
        assert data["detail"] == "Esse nome de organização já existe"
        org2_db = session.get(Organization, org2.id)
        assert org2_db.name == org2.name 
        org1_db = session.get(Organization, org1.id)
        assert org1_db.name == org1.name

    def test_update_inexistent_organization(self, auth_http_client):

        response = auth_http_client.patch(f"/organizations/999", json={"name": "Pantaneira Digital"})

        assert response.status_code == 404
        assert response.json()["detail"] == "Essa organização não existe"

    @pytest.mark.parametrize("name_to_update", [
        "pantaneira digital",
        "Pantaneira digital",
        "Pantaneira Digital"
    ])
    def test_update_organization_name_to_same_name(self, auth_http_client, session, name_to_update):
        org = Organization(name="Pantaneira Digital")

        session.add(org)
        session.commit()
        session.refresh(org)

        response = auth_http_client.patch(f"/organizations/{org.id}", json={"name": name_to_update})

        assert response.status_code == 200
        assert response.json()["name"] == name_to_update

    @pytest.mark.parametrize("payload", [
        {"name": ""},
        {"name": "  "},
    ])
    def test_update_organization_with_invalid_payload(self, auth_http_client, payload):

        response = auth_http_client.patch(f"/organizations/1", json=payload)

        assert response.status_code == 422

    def test_update_organization_with_unauthenticated_user(self, http_client):

        response = http_client.patch(f"/organizations/999", json={"name": "Pantaneira Digital"})

        assert response.status_code == 401
        assert response.json()["detail"] == "Sessão inválida ou usuário não encontrado"

        








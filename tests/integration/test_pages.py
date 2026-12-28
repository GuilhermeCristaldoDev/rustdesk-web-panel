import pytest


def test_initial_page_logged_user(auth_http_client):
    response = auth_http_client.get("/", follow_redirects=False)

    assert response.status_code == 303
    assert response.headers["location"] == "/panel"

def test_initial_page_unauthenticated_user(http_client):
    response = http_client.get("/", follow_redirects=False)

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]

@pytest.mark.parametrize("route", ["/panel", "/organizations_page"])
def test_protected_pages_logged_user(auth_http_client, route):

    response = auth_http_client.get(route)

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]

@pytest.mark.parametrize("route", ["/panel", "/organizations_page"])
def test_protected_pages_unauthenticated_user_redirects_to_login(http_client, route):

    response = http_client.get(route, follow_redirects=False)

    assert response.status_code == 307
    assert response.headers["location"] == "/"

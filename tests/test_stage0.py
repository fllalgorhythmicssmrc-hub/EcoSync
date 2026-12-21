"""
tests/test_stage0.py - Automatic checks for Stage 0.

Run them in Terminal (inside the ecosync folder) with:
    python3 -m pytest

Each function whose name starts with "test_" is one check.
"assert" means "this must be true, or the test fails".
"""

import pytest

from ecosync import create_app


@pytest.fixture
def client():
    """A pretend browser that can visit our pages without opening Chrome."""
    app = create_app()
    return app.test_client()


def test_home_page_opens(client):
    """The home page loads and says hello."""
    response = client.get("/")
    assert response.status_code == 200          # 200 means "OK"
    assert b"Hello, EcoSync!" in response.data


def test_status_says_running(client):
    """The /status address reports that the app is running."""
    response = client.get("/status")
    assert response.status_code == 200
    assert response.get_json()["status"] == "running"


def test_styles_load(client):
    """The earthy style file is found."""
    response = client.get("/static/css/earth.css")
    assert response.status_code == 200
    assert b"#5C4033" in response.data           # soil brown


def test_nothing_comes_from_the_internet(client):
    """The page must not load anything from the internet,
    so it still works with Wi-Fi off."""
    page = client.get("/").data.decode()
    assert "http://" not in page
    assert "https://" not in page


def test_missing_page_gives_404(client):
    """A wrong address gives 'Not Found' (404), not a crash."""
    response = client.get("/no-such-page")
    assert response.status_code == 404

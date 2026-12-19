"""Developer documentation must work with only the backend reachable."""

import os
import re
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app


class LocalDocsTests(TestCase):
    @patch.dict(os.environ, HUTAO_MODE="local")
    def test_only_local_assets_and_schema(self):
        with TestClient(app) as client:
            schema = client.get("/openapi.json").json()
            self.assertEqual(schema["info"]["version"], app.version)
            self.assertTrue(all(path.startswith("/api/") for path in schema["paths"]))
            for route, files in (
                ("/docs", {"/static-offline-docs/" + file for file in
                           ("favicon.png", "swagger-ui-bundle.js", "swagger-ui.css")}),
                ("/redoc", {"/static-offline-docs/favicon.png", "/redoc/renderer.js"}),
            ):
                response = client.get(route)
                self.assertEqual(response.status_code, 200)
                self.assertIn("/openapi.json", response.text)
                self.assertNotRegex(response.text, r"""(?:href|src)\s*=\s*['"](?!/(?!/))""")
                assets = re.findall(r"""(?:href|src)\s*=\s*['"](/[^'"]+)""", response.text)
                self.assertEqual(set(assets), files)
                for path in assets:
                    local = client.get(path, follow_redirects=False)
                    self.assertEqual(local.status_code, 200, path)
                    self.assertGreater(len(local.content), 100)
            self.assertIn('"validatorUrl": null', client.get("/docs").text)
            renderer = client.get("/redoc/renderer.js").content
            self.assertNotIn(b"cdn.redoc.ly", renderer)
            self.assertIn(b"API docs by Redocly", renderer)

    @patch.dict(os.environ, HUTAO_MODE="invite")
    def test_anonymous_browser_cannot_open_docs_or_ui_assets_in_invite_mode(self):
        with TestClient(app) as client:
            for path in ("/openapi.json", "/docs", "/redoc", "/redoc/renderer.js", "/static-offline-docs/swagger-ui.css"):
                response = client.get(path)
                self.assertEqual(response.status_code, 401)
                self.assertEqual(response.headers["Cache-Control"], "no-store")

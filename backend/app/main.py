from os import getenv

from fastapi import FastAPI, Header


app = FastAPI(
    title="traefik-keycloak backend",
    docs_url="/docs",
    openapi_url="/openapi.json",
)


@app.get("/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/config")
def config() -> dict[str, str]:
    return {
        "app_name": getenv("APP_NAME", "traefik-keycloak"),
        "app_env": getenv("APP_ENV", "docker"),
        "keycloak_realm": getenv("KEYCLOAK_REALM", "traefik-demo"),
        "keycloak_issuer": getenv("KEYCLOAK_ISSUER", ""),
    }


@app.get("/me")
def me(
    authorization: str | None = Header(default=None),
    x_auth_request_user: str | None = Header(default=None),
    x_auth_request_email: str | None = Header(default=None),
) -> dict[str, str | bool | None]:
    return {
        "has_authorization_header": bool(authorization),
        "x_auth_request_user": x_auth_request_user,
        "x_auth_request_email": x_auth_request_email,
    }

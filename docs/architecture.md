# Архитектура

## Цель

Этот стек задает базовую платформу, где `Traefik` является единой внешней точкой входа, а `Keycloak` отвечает за управление идентификацией и OIDC.

При этом:

- `Traefik` решает задачи edge/perimeter слоя;
- `Keycloak` является источником identity и ролей;
- `OAuth2 Proxy` остается опциональным слоем для coarse-grained auth перед приложением;
- `backend` не теряет прикладную авторизацию и не должен полностью доверять gateway.

## Компоненты

### Traefik

Роль:

- reverse proxy;
- API gateway;
- единый входной адрес для frontend, backend и auth-компонентов;
- место для middleware: security headers, redirects, forward auth.

В compose:

- принимает HTTP на `:80`;
- dashboard доступен локально на `http://127.0.0.1:8081`;
- читает маршруты из Docker labels;
- читает общие middleware из `docker/traefik/dynamic.yml`.

### Keycloak

Роль:

- identity provider;
- OIDC endpoints;
- хранение пользователей, групп, ролей и clients;
- точка входа для внешних identity providers в будущем.

В compose:

- работает за `Traefik` на `http://localhost/keycloak`;
- использует отдельный PostgreSQL instance `postgres-keycloak`;
- настроен на работу за reverse proxy через `KC_PROXY_HEADERS=xforwarded`.

### OAuth2 Proxy

Роль:

- auth gate перед приложением;
- удобный слой для внутренних UI, admin routes и служебных маршрутов;
- источник `X-Auth-Request-*` заголовков после успешной аутентификации.

Почему опционален:

- если основной путь это `SPA + Bearer token + backend JWT validation`, он не обязателен;
- если нужен быстрый login wall перед готовым UI, он становится полезен.

В compose он вынесен в профиль `auth`, чтобы не усложнять первый запуск.

### Frontend

Роль:

- публичный UI shell;
- место для будущего OIDC PKCE flow или BFF-подхода;
- отображение базовых entrypoints.

Сейчас это минимальный TypeScript/Vite frontend, чтобы стек можно было поднять и проверить маршрутизацию.

### Backend

Роль:

- API слой;
- будущая проверка JWT, claims и бизнес-прав;
- интеграция с БД приложения.

Сейчас это минимальный FastAPI сервис с health/config endpoints.

## Схема маршрутов

```text
http://localhost/           -> frontend
http://localhost/api        -> backend
http://localhost/keycloak   -> keycloak
http://localhost/oauth2     -> oauth2-proxy (опционально, profile auth)
http://127.0.0.1:8081       -> traefik dashboard
```

## Сетевая модель

Compose использует две сети:

- `edge` для сервисов, которые видит `Traefik`;
- `internal` для внутренних соединений с PostgreSQL и служебных вызовов.

Это разделение полезно потому, что:

- базы данных не торчат в edge-сети;
- трафик от gateway и внутренний трафик не смешиваются полностью;
- можно дальше ужесточать доступ на уровне сети без переделки архитектуры.

## Граница ответственности

### Что стоит делать на gateway

- TLS termination;
- маршрутизацию;
- security headers;
- coarse-grained auth check;
- ограничение входа на internal/admin routes;
- базовые allow/deny правила.

### Что не стоит полностью уносить из backend

- проверку права на конкретную сущность;
- tenant isolation;
- прикладные permission checks;
- финальную проверку bearer token для критичного API.

Иначе backend начнет полностью доверять периметру, а это слишком хрупкая модель.

## Текущая практическая рекомендация

Для этого проекта разумный старт такой:

- `Traefik` как единая точка входа;
- `Keycloak` как единый OIDC provider;
- `backend` проверяет токены и бизнес-права;
- `OAuth2 Proxy` используется точечно для внутренних UI или защищенных маршрутов.

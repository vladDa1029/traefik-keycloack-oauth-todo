# Auth Flow

## Базовый путь для MVP

Рекомендуемый flow для основного приложения:

1. Пользователь открывает `frontend`.
2. Frontend инициирует OIDC login через `Keycloak` на `sso.localhost`.
3. После логина frontend получает access token.
4. Frontend вызывает `backend` с `Authorization: Bearer ...`.
5. Backend валидирует токен и принимает решение по правам доступа.

Это наиболее предсказуемая схема для `TypeScript frontend + Python backend`.

## Где здесь OAuth2 Proxy

`OAuth2 Proxy` не должен автоматически становиться заменой backend-auth.

Его лучше использовать так:

- перед внутренними UI;
- перед админкой;
- перед служебными страницами;
- перед приложениями, которые не умеют OIDC сами.

То есть:

- основной продуктовый API живет по схеме `Bearer token -> backend`;
- proxy auth добавляется как внешний фильтр, а не как полная замена авторизации внутри сервиса.

## Что уже подготовлено в compose

В репозитории заложены две вещи:

1. Сервис `oauth2-proxy` в `docker-compose.yml`.
2. Набор reusable middleware в `docker/traefik/dynamic.yml`:
   - `security-headers`
   - `oauth-errors`
   - `oauth-auth`
   - `secure-chain`

По умолчанию профиль `auth` выключен, чтобы первый запуск проходил без лишней настройки.

## Как включить OAuth2 Proxy

### Шаг 1. Поднять базовый стек

```powershell
Copy-Item .env.example .env
docker compose up --build
```

### Шаг 2. Создать realm и client в Keycloak

Открой:

- `http://sso.localhost`

Создай:

- realm: `traefik-demo`
- confidential client: `oauth2-proxy`

Для клиента укажи:

- redirect URI: `http://auth.localhost/oauth2/callback`
- web origin: `http://auth.localhost`

После этого забери `client secret` и положи его в `.env` как:

```env
OAUTH2_PROXY_CLIENT_SECRET=...
```

### Шаг 3. Сгенерировать cookie secret

Нужен base64 secret длиной 32 байта.

Пример для PowerShell:

```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

Сохрани значение в:

```env
OAUTH2_PROXY_COOKIE_SECRET=...
```

### Шаг 4. Поднять auth profile

```powershell
docker compose --profile auth up -d oauth2-proxy
```

После этого `OAuth2 Proxy` станет доступен через `http://auth.localhost`.

## Как повесить auth на роут

Сейчас frontend использует только `security-headers@file`.

Когда захочешь защитить конкретный router через gateway, замени middleware роутера на:

```text
secure-chain@file
```

Например для frontend это будет выглядеть так:

```yaml
traefik.http.routers.frontend.middlewares: secure-chain@file
```

## Почему не стоит убирать backend validation

Даже если router защищен через `oauth2-proxy`, backend все равно должен уметь:

- валидировать bearer token;
- проверять роли/scopes;
- решать доступ к конкретным данным;
- не доверять только факту прохождения через gateway.

Иначе защита будет зависеть только от сетевого периметра, а это слабая модель.

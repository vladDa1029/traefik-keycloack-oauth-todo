# Deployment

## Локальный старт

### 1. Подготовить окружение

```powershell
Copy-Item .env.example .env
```

Минимум проверь значения:

- `KEYCLOAK_ADMIN_PASSWORD`
- `KEYCLOAK_DB_PASSWORD`
- `APP_DB_PASSWORD`

Если планируешь использовать `oauth2-proxy`, позже также обнови:

- `OAUTH2_PROXY_CLIENT_SECRET`
- `OAUTH2_PROXY_COOKIE_SECRET`

### 2. Поднять базовый стек

```powershell
docker compose up --build
```

После старта будут доступны:

- `http://app.localhost/`
- `http://api.localhost/health`
- `http://api.localhost/docs`
- `http://sso.localhost/`
- `http://127.0.0.1:8081`

## Что делает каждый сервис в compose

### traefik

- принимает весь входящий HTTP трафик;
- маршрутизирует на frontend/backend/keycloak/oauth2-proxy;
- подключает общие middleware из `docker/traefik/dynamic.yml`.

### postgres-keycloak

- отдельная БД для Keycloak.

### postgres-app

- отдельная БД для backend.

### keycloak

- dev-mode instance для локальной настройки realm, clients и ролей.

### oauth2-proxy

- optional service, запускается только с профилем `auth`.

### backend

- FastAPI заглушка под `/api`.

### frontend

- TypeScript/Vite shell, собирается в статический nginx image.

## Полезные команды

### Запустить только базу и auth-инфраструктуру

```powershell
docker compose up -d traefik postgres-keycloak postgres-app keycloak
```

### Включить auth profile

```powershell
docker compose --profile auth up -d oauth2-proxy
```

### Пересобрать frontend/backend

```powershell
docker compose build frontend backend
docker compose up -d frontend backend
```

### Остановить стек

```powershell
docker compose down
```

### Остановить стек и удалить volumes

```powershell
docker compose down -v
```

## Что нужно доделать перед production

Текущий compose это dev/starter конфигурация. Для production нужно как минимум:

- убрать `start-dev` у Keycloak;
- перейти на HTTPS;
- отключить insecure dashboard в Traefik;
- вынести secrets из `.env` в vault/secret store;
- закрепить policy для backup PostgreSQL;
- разделить hostname для frontend, API, Keycloak и admin surfaces;
- включить нормальную observability;
- описать миграции БД и release process.

## Рекомендуемый следующий шаг

После первого запуска логично сделать следующее:

1. Настроить realm и clients в Keycloak.
2. Добавить реальную JWT validation в FastAPI.
3. Подключить frontend к login flow.
4. Решить, какие маршруты надо закрывать через `oauth2-proxy`.

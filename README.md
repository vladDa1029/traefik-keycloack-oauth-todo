# Traefik + Keycloak + OAuth2 Proxy

## Идея

Приложение выступает как шаблон защищенной веб-системы, где:

- `Traefik` отвечает за входящий трафик, reverse proxy и маршрутизацию.
- `Keycloak` управляет пользователями, ролями, группами и OIDC/OAuth2.
- `OAuth2 Proxy` закрывает приложения авторизацией на уровне прокси.
- `TypeScript frontend` реализует пользовательский интерфейс.
- `Python backend` отдает API и бизнес-логику.

Цель: получить базовую платформу, на которой можно быстро поднимать внутренние кабинеты, B2B-панели, админки и private API с нормальной аутентификацией и единым входом.

## Что именно строим

Это не просто "сайт с логином", а заготовка для системы со следующими свойствами:

- единая точка входа через `Traefik`;
- централизованная аутентификация через `Keycloak`;
- возможность подключать внешние OAuth-провайдеры без платных SaaS-решений;
- защита frontend и backend как на уровне приложения, так и на уровне reverse proxy;
- разделение ролей, прав доступа и tenant-логики;
- готовность к локальному запуску через Docker и дальнейшему деплою на VPS/Kubernetes.

## Предлагаемый сценарий использования

Примерный продуктовый сценарий:

- пользователь открывает веб-приложение;
- запрос попадает в `Traefik`;
- неавторизованный пользователь отправляется на `OAuth2 Proxy`;
- `OAuth2 Proxy` перенаправляет его в `Keycloak`;
- `Keycloak` логинит пользователя локально или через внешний OAuth-провайдер;
- после успешного входа пользователь возвращается в frontend;
- frontend вызывает `Python API`;
- backend проверяет JWT/access token и права доступа;
- `Traefik` и `OAuth2 Proxy` дополнительно защищают внутренние маршруты.

## Роли компонентов

### 1. Traefik

Используем как:

- API gateway;
- reverse proxy;
- TLS termination;
- точку маршрутизации на frontend, backend, Keycloak и OAuth2 Proxy;
- место для middleware: rate limit, headers, redirects, basic hardening.

Что он должен уметь в проекте:

- маршруты вида:
  - `/` -> frontend;
  - `/api` -> python backend;
  - `/auth` -> oauth2-proxy;
  - `/keycloak` -> keycloak;
- `forwardAuth` или другие middleware для защиты приватных зон;
- локальный запуск через Docker labels / dynamic config.

### 2. Keycloak

Используем как:

- Identity Provider;
- OIDC provider;
- центр управления пользователями и ролями;
- broker для внешних OAuth-провайдеров.

Что храним в Keycloak:

- пользователей;
- realm/client roles;
- группы;
- clients для frontend, backend и oauth2-proxy;
- identity providers: Google, GitHub, Yandex и т.д.

Идея важная: внешний OAuth лучше подключать через `Keycloak Identity Brokering`, а не напрямую в каждый сервис. Тогда весь контроль остается в одной точке.

### 3. OAuth2 Proxy

Используем как:

- слой "авторизация перед приложением";
- бесплатную интеграцию OAuth/OIDC для сервисов, которые не хотят или не умеют сами реализовывать сложный login flow;
- прокси для проверки сессии и проброса identity-заголовков.

Когда он полезен:

- для защиты frontend/admin/internal tools;
- для BFF-подхода;
- когда не хочется сразу писать полный auth flow в приложении;
- когда нужно быстро закрыть сервис логином через Keycloak.

Важно: `OAuth2 Proxy` не заменяет `Keycloak`. Он удобно встраивается поверх него.

### 4. Frontend (TypeScript)

Рекомендуемый стек:

- `React + Vite + TypeScript`;
- `react-router`;
- `tanstack-query` для API;
- `axios` или `fetch`;
- UI библиотека по желанию.

Варианты авторизации frontend:

- `SPA + OIDC PKCE` напрямую через Keycloak;
- frontend за `OAuth2 Proxy`, если нужен более "server-protected" сценарий.

Для MVP лучше выбрать один путь и не смешивать оба сразу. Практичнее начать с:

- `frontend` работает как SPA;
- логин идет через `Keycloak OIDC PKCE`;
- `OAuth2 Proxy` используется для admin/internal маршрутов или как отдельный защищающий слой.

### 5. Backend (Python)

Рекомендуемый стек:

- `FastAPI`;
- `uvicorn`;
- `pydantic`;
- `SQLAlchemy` или `SQLModel`;
- `PostgreSQL`;
- `python-jose` или аналог для JWT-проверки.

Что должен делать backend:

- отдавать `/api`;
- валидировать access token от Keycloak;
- извлекать user claims, roles, scopes;
- разграничивать доступ по ролям;
- реализовывать бизнес-логику;
- при необходимости принимать identity headers от `OAuth2 Proxy`.

## Архитектура

```mermaid
flowchart LR
    U["User Browser"] --> T["Traefik"]
    T --> F["Frontend (TypeScript)"]
    T --> O["OAuth2 Proxy"]
    T --> B["Backend API (Python)"]
    O --> K["Keycloak"]
    F --> K
    B --> K
    K --> P["External OAuth Providers"]
```

## Базовый поток авторизации

### Вариант A. Основной

- frontend логинится через `Keycloak OIDC PKCE`;
- backend принимает `Bearer token`;
- backend валидирует JWT;
- `OAuth2 Proxy` защищает только служебные маршруты.

Плюсы:

- чище для SPA;
- проще контролировать frontend-состояние;
- стандартный OIDC flow.

### Вариант B. Proxy-first

- пользователь идет в приложение;
- `Traefik` направляет в `OAuth2 Proxy`;
- `OAuth2 Proxy` держит сессию;
- backend получает identity headers.

Плюсы:

- быстрое подключение auth;
- удобно для внутренних сервисов;
- меньше логики авторизации во frontend.

Минусы:

- сложнее для чистой SPA-модели;
- часть логики уходит в proxy-слой.

Для старта проекта лучше взять `Вариант A`, а `OAuth2 Proxy` оставить как слой для защищенных внутренних маршрутов.

## Минимальный набор сервисов

Для `docker-compose` проекта достаточно:

- `traefik`
- `keycloak`
- `postgres`
- `oauth2-proxy`
- `backend`
- `frontend`

Опционально позже:

- `redis` для кэша/сессий;
- отдельный `postgres` для приложения, если не хотим делить БД с Keycloak;
- `mailhog` для локальной отладки email;
- `prometheus + grafana`.

## Предлагаемая структура репозитория

```text
.
├─ docker/
│  ├─ traefik/
│  ├─ keycloak/
│  ├─ oauth2-proxy/
│  └─ compose/
├─ frontend/
│  ├─ src/
│  ├─ public/
│  └─ package.json
├─ backend/
│  ├─ app/
│  │  ├─ api/
│  │  ├─ core/
│  │  ├─ auth/
│  │  ├─ models/
│  │  └─ services/
│  ├─ pyproject.toml
│  └─ Dockerfile
├─ docs/
│  ├─ architecture.md
│  ├─ auth-flow.md
│  └─ deployment.md
├─ .env.example
├─ docker-compose.yml
└─ README.md
```

## Что нужно продумать заранее

### Домены и роутинг

Для этого starter-kit лучше использовать отдельные hostnames:

- `app.localhost` -> frontend
- `api.localhost` -> backend
- `auth.localhost` -> oauth2-proxy
- `sso.localhost` -> keycloak

Так проще поддерживать:

- меньше проблем с redirect URI;
- меньше проблем с `Keycloak admin console`;
- нет конфликта между frontend router и служебными путями `Keycloak`;
- правила в `Traefik` проще и чище.

Для локальной разработки `*.localhost` обычно резолвится автоматически без правки hosts-файла.

### Модель доступа

Нужно определить:

- какие роли есть в системе;
- какие эндпоинты доступны каким ролям;
- нужен ли multi-tenant;
- будет ли self-registration;
- какие внешние провайдеры входа нужны.

### Хранение данных

Минимум:

- PostgreSQL для Keycloak;
- PostgreSQL для backend.

Лучше разделять базы Keycloak и приложения логически, а в идеале и физически.

## MVP

### Этап 1. Инфраструктурный каркас

- поднять `docker-compose`;
- подключить `Traefik`;
- поднять `Keycloak + PostgreSQL`;
- поднять `OAuth2 Proxy`;
- поднять заглушки frontend/backend;
- настроить локальные домены и маршруты.

### Этап 2. Аутентификация

- создать realm;
- создать clients:
  - frontend client;
  - backend client;
  - oauth2-proxy client;
- настроить redirect URIs;
- включить OIDC login для frontend;
- настроить JWT validation в backend.

### Этап 3. Авторизация

- добавить roles/scopes;
- ограничить backend endpoints;
- отобразить роли пользователя во frontend;
- защитить admin/internal routes.

### Этап 4. Продуктовая логика

- сущности приложения;
- CRUD/API;
- UI-экраны;
- аудит действий;
- профиль пользователя.

## Технические решения по умолчанию

Если брать pragmatic MVP, я бы зафиксировал так:

- `Traefik v3`
- `Keycloak`
- `OAuth2 Proxy`
- `Frontend: React + TypeScript + Vite`
- `Backend: FastAPI`
- `DB: PostgreSQL`
- `Auth flow: OIDC PKCE для frontend + JWT validation в backend`
- `Proxy auth: OAuth2 Proxy для служебных или внутренних маршрутов`

## Риски и типичные ошибки

- смешать сразу несколько auth flow и запутать приложение;
- пытаться делать roles только во frontend;
- не разделить clients в Keycloak по назначению;
- передавать access token без нормальной валидации на backend;
- использовать `OAuth2 Proxy` как замену полной IAM-системе;
- слишком рано усложнить архитектуру multi-tenant логикой.

## Что делать дальше

Следующий практический шаг:

1. собрать `docker-compose.yml`;
2. поднять `Traefik + Keycloak + PostgreSQL + OAuth2 Proxy`;
3. добавить пустой `FastAPI backend`;
4. добавить пустой `React frontend`;
5. настроить первый login flow через Keycloak.

Если идти по этому пути, этот репозиторий можно превратить в готовый starter-kit для защищенных веб-приложений.

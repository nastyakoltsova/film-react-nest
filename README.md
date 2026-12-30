# Film!

Открыть [развёрнутое приложение Film!](http://51.250.34.107/).

## Локальный запуск

Из корня проекта выполните:

```bash
docker compose up -d --build
docker compose ps -a
```

Афиша доступна на [localhost](http://localhost/), каталог на [localhost/api/afisha/films](http://localhost/api/afisha/films), pgAdmin на [localhost:8080](http://localhost:8080/).

При создании нового тома PostgreSQL импортирует схему, фильмы и сеансы из `backend/test/prac.*.sql`. База и настройки pgAdmin хранятся в отдельных томах. Контейнер фронтенда копирует сборку в общий том и завершается с кодом 0. Nginx раздаёт сборку и проксирует `/api/` и `/content/` в бэкенд.

Compose читает настройки из корневого `.env`. Чтобы изменить значения по умолчанию, скопируйте `.env.example` в `.env`. При изменении `POSTGRES_DB` обновите имя базы в `DATABASE_URL`. Для входа в pgAdmin используйте `PGADMIN_EMAIL` и `PGADMIN_PASSWORD`. В настройках подключения к БД укажите хост `database`, порт `5432`, базу из `POSTGRES_DB`, пользователя из `POSTGRES_USER` и пароль из `POSTGRES_PASSWORD`.

`LOG_FORMAT` выбирает формат логов NestJS. Доступны `dev`, `json` и `tskv`. Compose по умолчанию использует JSON, а локальный запуск бэкенда использует `dev`.

## Проверки

В каталоге `backend` выполните:

```bash
npm ci
npm run lint -- --no-fix
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

## Публикация и обновление на сервере

Workflow **Publish and deploy Film** запускает проверки, собирает три образа и публикует их в GHCR с тегом коммита. Для основной ветки также публикуется тег `latest`. Для публикации используется встроенный `GITHUB_TOKEN`.

Для автоматического деплоя настройте виртуальную машину с Docker и Compose, привяжите домен и создайте на сервере `~/film-react-nest/.env` по корневому примеру. Задайте собственные пароли. Для закрытых образов предварительно авторизуйте пользователя сервера в GHCR с правом скачивания пакетов. В GitHub Actions задайте переменные `DEPLOY_HOST`, `DEPLOY_USER` и секреты `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`. Workflow скопирует Compose и SQL-файлы, скачает опубликованные образы и обновит контейнеры.

pgAdmin привязан к loopback. Для доступа к нему с рабочей машины используйте SSH-туннель:

```bash
ssh -L 8080:127.0.0.1:8080 USER@HOST
```

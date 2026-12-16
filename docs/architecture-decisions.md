# Fullstack starter: архитектурные решения и план реализации

Сводка обсуждения и аудита от 13.12.2026. Предназначена для продолжения работы
над репозиторием без повторного изучения всей переписки. Последующие уточнения
имеют приоритет над первоначальными предложениями. Версии и результаты аудита
относятся к состоянию проекта на момент исходной переписки, а не к новой
проверке репозитория.

## 1. Контекст и согласованный объём

Универсальный коммерческий starter для SPA, административных панелей, CRM и
SaaS: один разработчик или небольшая команда, с возможностью роста. Горизонт
поддержки 3–5 лет. Приоритеты: корректность, надёжность, простота, DX,
поддерживаемость, слабая связанность, типизация, расширяемость, минимальный
boilerplate, простота обновлений и производительность по необходимости.
KISS/YAGNI, высокая связность внутри модулей, низкая между модулями; добавлять
абстракции только при реальной потребности. Допустимо небольшое дублирование
вместо преждевременного общего слоя.

**Согласовано пользователем:** полный backend (auth, sessions,
roles/permissions, PostgreSQL, Redis/BullMQ, worker/scheduler, S3, logging,
OpenAPI); минимальный frontend (login, пустая защищённая главная страница,
системные состояния, тема, responsive layout, меню пользователя). SDK сохраняет
все backend-операции, включая файлы. Демонстрационных бизнес-модулей и
фиктивного dashboard нет.

- `/login`, `/`, `/no-access`, корневой 404, загрузка/восстановление сессии,
  error boundary. Пока без регистрации, password reset и UI управления
  пользователями.
- Удалить frontend `files`, адаптеры/hooks, навигацию к файлам, ненужные UI
  permissions, фиктивные уведомления, `/workspace` (если не требуется
  совместимость), отдельный `/not-found`. Backend files и SDK не удалять.
- Упростить layout до header, theme toggle, profile (имя, роль, logout). Sidebar
  и его provider/context/controller отложить до появления нескольких разделов.
- Основная архитектура: модульный монолит NestJS, React SPA, pnpm + Turbo, ровно
  три workspace-пакета (`apps/api`, `apps/web`, `packages/api-client`). Не
  создавать микросервисы, универсальные shared-пакеты и enterprise-слои заранее.

## 2. Статус работы и разрешения

**Важно: реализация началась, но первый этап не завершён.** Пользователь
согласовал технологическое направление, monorepo/tooling и цепочку генерации,
затем явно разрешил реализацию этапа 1 и поручил обновлять
`docs/architecture.md`. Отдельно разрешил обновление `@types/node` до ветки 24 и
синхронизацию зависимостей без lifecycle scripts. Это не разрешение на
произвольное обновление всех библиотек или запуск миграций/сервисов.

- Изначально новый экспортер и SDK были untracked; повторная проверка
  подтвердила чистое дерево и их наличие в коммите `55f18ac`. Дефекты генератора
  и BullMQ оставались. Первоначальную проблему отсутствия файлов в HEAD не
  считать текущей без новой проверки.
- Создан `docs/architecture.md` (203 строки), затем обновлён журнал (+11/−6). В
  нём цели, стек, решения, риски, этапы и критерии приёмки; ссылки и
  форматирование документа проверены ранее без отсутствующего Prettier-плагина.
- Последние зафиксированные изменения этапа 1: изменены `.node-version`,
  корневой `package.json`, manifests API/Web/SDK и `pnpm-workspace.yaml`;
  удалены `.npmrc` и `apps/api/.node-version`. Запущена команда
  `pnpm install --lockfile-only --ignore-scripts --prefer-offline --no-frozen-lockfile --reporter=append-only`.
  Её результат, итоговые значения изменённых файлов и синхронизация
  `node_modules` в исходнике **не показаны**. Не считать их успешно
  завершёнными.
- Исходный baseline до этапа 1: API lint — 4 ошибки, typecheck — ошибка BullMQ;
  web и SDK lint/typecheck проходят на старых generated-файлах; Prettier падает
  из-за отсутствующего плагина. Полный clean install/build, offline generation,
  восстановление кеша и runtime не подтверждены.
- Перед продолжением: проверить Git status/diff (включая staged, unstaged,
  untracked), применимые `AGENTS.md`, `docs/architecture.md`, фактические
  версии, lockfile, результаты установки. Сохранить пользовательские изменения.
  Не читать реальные `.env` и секреты. Не выполнять миграции, не запускать
  сервисы и не менять состояние Git без разрешения. По завершении этапа записать
  фактические проверки, отклонения и оставшиеся проблемы в журнал.

## 3. Стек

Фактические версии на момент аудита (не повод обновлять всё сразу).

### Monorepo и tooling

| Технология      |                                В проекте | Моя рекомендация                 |
| --------------- | ---------------------------------------: | -------------------------------- |
| Node.js         | 24.14.0 в конфигурации, 24.21.0 локально | Сохранить 24 LTS, обновить patch |
| pnpm            |                                  12.21.0 | Оставить                         |
| Turborepo       |                                  2.11.11 | Оставить                         |
| TypeScript      |                                    6.0.3 | Пока оставить                    |
| Oxlint          |                                   1.94.0 | Оставить                         |
| oxlint-tsgolint |                                 7.0.2007 | Оставить                         |
| Prettier        |                                   3.10.1 | Оставить, исправить конфигурацию |
| GitHub Actions  |                                       CI | Оставить                         |
| Docker Compose  |                 Локальная инфраструктура | Оставить                         |

### Frontend

| Технология               | Установлено | Назначение                         |
| ------------------------ | ----------: | ---------------------------------- |
| React / React DOM        |      19.3.1 | UI                                 |
| Vite                     |       8.3.8 | Dev server и сборка                |
| TanStack Router          |    1.170.46 | Маршрутизация                      |
| Router Plugin            |     1.169.0 | Генерация и code splitting         |
| Router CLI               |     1.168.0 | Отдельная генерация маршрутов      |
| TanStack Query           |     5.107.1 | Серверные данные и мутации         |
| Zustand                  |       5.1.0 | Сессия и тема                      |
| Zod                      |       4.6.7 | Environment и URL validation       |
| Axios                    |      1.21.1 | HTTP и загрузка файлов             |
| Ant Design               |       6.7.1 | UI-система                         |
| Ant Design Icons         |       6.3.4 | Иконки                             |
| Day.js                   |     1.11.23 | Сейчас преимущественно локализация |
| react-error-boundary     |       6.1.6 | Глобальная обработка ошибок React  |
| vite-plugin-compression2 |       2.5.4 | Gzip и Brotli                      |

### Backend

| Технология        | Установлено | Назначение             |
| ----------------- | ----------: | ---------------------- |
| NestJS            |      12.5.1 | Backend framework      |
| Nest CLI          |     12.0.13 | Компиляция             |
| Nest Config       |      12.1.1 | Конфигурация           |
| Nest Swagger      |      12.1.2 | OpenAPI                |
| Nest BullMQ       |      12.0.2 | Интеграция очередей    |
| BullMQ            |       6.7.6 | Background jobs        |
| Prisma            |      7.10.1 | ORM                    |
| Prisma adapter-pg |      7.10.1 | PostgreSQL adapter     |
| pg                |      8.23.1 | PostgreSQL driver      |
| class-validator   |      0.15.1 | Валидация              |
| class-transformer |       0.5.1 | Преобразование DTO     |
| Pino              |      10.4.0 | Логирование            |
| nestjs-pino       |       5.3.1 | Интеграция логирования |
| nestjs-cls        |       7.0.2 | Request context        |
| AWS S3 SDK        |    3.1169.0 | Object storage         |
| Nest Throttler    |       6.8.0 | Rate limiting          |
| dotenv            |     18.0.10 | Загрузка environment   |

Также используются Express, Helmet, compression, cookie-parser, body-parser,
RxJS, bcrypt, JWT, Smithy, `ms`, `bytes`, `colorette`.

### Инфраструктура и контракты

| Технология          |                   Версия |
| ------------------- | -----------------------: |
| PostgreSQL          |              18.6-alpine |
| Redis               |            8.10.3-alpine |
| RustFS              |                    1.0.4 |
| @hey-api/openapi-ts |                   0.99.0 |
| @starter/api-client | 0.1.0, private workspace |

**Целевой стек:** сохранить Node 24 LTS, pnpm 12, Turbo 2, TypeScript 6,
Oxlint/type-aware, Prettier, React/Vite, TanStack Router/Query, Zustand, Axios,
NestJS + Express, Prisma + adapter-pg, Pino, BullMQ, AWS SDK, Hey API и Docker
Compose. Node 26/TypeScript 7 и массовые обновления отложить до стабилизации
(Nest CLI использует TS ~6.0.2). UI заменить на shadcn/ui + Tailwind 4 + Radix +
Lucide; backend validation/serialization впоследствии на Zod 4 и встроенный Nest
Standard Schema. Не менять UI, DTO и SDK одновременно.

| Решение                    | Что делать                                                                                                                                                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Оставить                   | React error boundary, Helmet, cookie-parser, throttler, bcrypt/JWT, RxJS/reflect-metadata, pg, S3/Smithy и остальные реально используемые runtime-зависимости                                                         |
| Заменить                   | Ant Design/icons/theme/form → shadcn/CSS variables/Lucide/native form или RHF; class-validator/transformer → Standard Schema; @types/node 26 → 24; BullMQ legacy repeat → Job Schedulers                              |
| Удалить                    | Ссылку на отсутствующий prettier-plugin-organize-imports, Day.js после удаления Ant Design (если больше не используется), старые generated aliases, UI-адаптеры файлов                                                |
| Проверить перед удалением  | nestjs-cls (потребителей контекста не найдено), ts-node/ts-loader/tsconfig-paths (проверить runtime и exporter), vite-plugin-compression2 (при компрессии proxy), лишние middleware и транзитивные прямые зависимости |
| Добавлять по необходимости | RHF, Sonner, TanStack Table, date-fns, i18n, dnd-kit, Motion, тестовые инструменты по реальным сценариям                                                                                                              |

## 4. Аудит: проблемы и приоритеты

P0 — критические; P1 — до использования starter; P2 — полезное улучшение; P3 —
отложить. Пути и строки относятся к исходному аудиту, проверить после изменений.
Подтверждённые дефекты отделены от потенциальных runtime-рисков.

| Приоритет / статус                  | Дефект, доказательство и решение                                                                                                                                                                                                                                                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0, статически                      | [`generate-openapi.ts:7–16`](./apps/api/src/generate-openapi.ts#L7) пишет `./openapi.json`, Turbo/SDK ждут `.generated/openapi.json`. Не вызывает `setupApiRouting()` (`/api`), импорт `ApiModule` валидирует runtime env. Старые артефакты маскируют дефекты. Исправить путь, routing, preview и DI-конфигурацию, сохранить Swagger plugin. |
| P0, подтверждён typecheck           | [`file-cleanup.scheduler.ts:16`](./apps/api/src/modules/files/queue/file-cleanup.scheduler.ts#L16): TS2353, `repeat` отсутствует в `JobsOptions` BullMQ 6.7.6. Перейти на `upsertJobScheduler`, сохранить ID/период, продумать миграцию существующих расписаний. Не использовать type assertion для обхода.                                  |
| P0, подтверждён запуском            | [`.prettierrc:15`](./.prettierrc#L15) требует отсутствующий `prettier-plugin-organize-imports`, `format:check` блокирует CI. Удалить plugin и YAML tab override.                                                                                                                                                                             |
| P0, риск сериализации               | [`auth-response.dto.ts:30`](./apps/api/src/modules/auth/dto/auth-response.dto.ts#L30): RefreshResponseDto объявляет одно поле, получает TokenPair; `satisfies` не фильтрует runtime, `plainToInstance` сохраняет лишнее. Явная проекция полей или выходная схема. Фактический HTTP-ответ не проверен.                                        |
| P0, статически                      | Node 24.14.0 несовместим с Nest schematics 12.0.13 и другими пакетами, минимум 24.15.0 (20 записей lockfile). Цель Node 24.24.0 и engines `>=24.15.0 <25`; типы Node 24 вместо 26.                                                                                                                                                           |
| P1, статически                      | [`api.setup.ts:30`](./apps/api/src/app/api/api.setup.ts#L30) возвращает validation HTTP 400, [`apiError.ts:61`](./apps/web/src/api/http/apiError.ts#L61) распознаёт только 422. Сохранить 400, `VALIDATION_FAILED`/стабильный errorCode, нормализация в HTTP, описать ошибки в OpenAPI.                                                      |
| P1, статически, браузер не проверен | [`httpClient.ts:17,78`](./apps/web/src/api/http/httpClient.ts#L17): сравнение относительных auth URL ломается при абсолютном `VITE_API_URL`. Нормализовать pathname или явно определять refresh policy. Для refresh использовать generated `authRefresh` с отдельным клиентом без refresh-interceptor (P2).                                  |
| P1, статически                      | [`tokenStorage.ts:9`](./apps/web/src/api/http/tokenStorage.ts#L9) использует localStorage вопреки `apps/web/AGENTS.md:43–45`. Цель: access token в памяти HTTP-слоя; отдельно согласовать восстановление сессии и несколько вкладок.                                                                                                         |
| P1, статически                      | [`config.validation.ts:54`](./apps/api/src/infrastructure/config/config.validation.ts#L54), `infrastructure.module.ts`: одна схема требует JWT, DB, Redis, S3 даже для scheduler/exporter. Разделить по ответственности/роли; унифицировать `.env.local` и Prisma CLI loading, формирование DB URL.                                          |
| P1, статически                      | `README.md:215` обещает seed entrypoint, `apps/api/package.json:29` вызывает `prisma db seed`, `prisma.config.ts` не задаёт `migrations.seed`, исходника нет. Восстановить опциональную явную команду; не создавать администратора автоматически.                                                                                            |
| P1, риск                            | `compose.yaml:6,26` публикует Postgres/Redis без loopback, `api.setup.ts:60` задаёт `trust proxy: true`. Bind к localhost в local dev, proxy trust зависит от deployment. Сеть не проверена.                                                                                                                                                 |
| P1, статически                      | Нет тестовых файлов/test scripts; AGENTS.md запрещает добавление тестов без запроса. Пересмотреть правило и согласовать регрессии публичных контрактов, сериализации, OpenAPI, ошибок и инфраструктуры.                                                                                                                                      |
| P1, статически                      | pnpm 12 не применяет `engine-strict`/`save-exact` из `.npmrc`; перенести в workspace YAML.                                                                                                                                                                                                                                                   |
| P1, потенциально                    | Параллельные Nest watchers пишут в `dist/` с `deleteOutDir: true`; изолировать dev output при параллельном hot reload.                                                                                                                                                                                                                       |
| P2                                  | Oxlint root vs local configs, старые пути SDK, лишние глобальные cache inputs, повторный web typecheck, устаревший README, tracked route tree, чрезмерный public API файлового модуля, устаревшие minimumReleaseAge исключения.                                                                                                              |

Источники для версионно-зависимых решений:
[BullMQ Job Schedulers](https://docs.bullmq.io/guide/job-schedulers),
[Nest serialization](https://docs.nestjs.com/techniques/serialization),
[Prisma seeding](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding),
[OWASP Web Storage](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html),
[Express proxy](https://expressjs.com/en/guide/behind-proxies/),
[Docker ports](https://docs.docker.com/engine/network/port-publishing/).

## 5. Monorepo и tooling (согласованная архитектура)

### Структура и зависимости

```text
apps/api/            # Nest HTTP и background, prisma/, собственные конфиги
apps/web/            # React/Vite, собственные конфиги
packages/api-client/ # private ESM source TypeScript SDK
.github/workflows/ci.yml
docs/architecture.md
.node-version
pnpm-workspace.yaml
pnpm-lock.yaml
package.json
tsconfig.base.json
turbo.json
.oxlintrc.json
.prettierrc
.prettierignore
.editorconfig
.gitattributes
.gitignore
compose.yaml
AGENTS.md
README.md
```

Root содержит общие dev tools (`turbo`, `prettier`, `oxlint`, `oxlint-tsgolint`)
и orchestration. Компиляторы, типы, сборщики/генераторы — devDependencies
соответствующего workspace. Runtime deps объявлять в каждом непосредственном
потребителе (Axios в web и SDK); peerDeps только при необходимости единого
экземпляра/версии у потребителя, например React в будущем UI-пакете. TypeScript
в каждом workspace через catalog. `workspace:*` для SDK. Версии прямых внешних
зависимостей exact, lockfile в Git, не редактировать вручную. Default catalog
только для повторяющихся зависимостей (typescript, axios, @types/node; Zod при
появлении второго потребителя). Named catalogs не нужны. Не перемещать все
версии в root.

Node: одна `.node-version` в корне (цель 24.24.0); root
`engines.node: >=24.15.0 <25`; @types/node 24, конкретный patch проверить по
фактическому manifest/lockfile. `packageManager: pnpm@12.21.0` оставить; CI
использует закреплённую версию. Удалить дублирующую `.node-version` и устаревшую
`.npmrc` (если в ней только перенесённые настройки).

Целевой фрагмент workspace (не окончательный фактический файл):

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
engineStrict: true
saveExact: true
catalog:
  typescript: 6.0.3
  axios: 1.21.1
  # @types/node: согласованный точный patch ветки 24
allowBuilds:
  '@prisma/engines': true
  '@scarf/scarf': false
  bcrypt: true
  msgpackr-extract: true
  prisma: true
```

Проверить необходимость msgpackr-extract и Prisma lifecycle scripts. Удалить
project-level `postinstall: prisma generate` на этапе генерации, не смешивать
install и codegen. Целевая установка `pnpm install --frozen-lockfile` после
проверки allowBuilds на macOS/Linux; до этого не снимать `--ignore-scripts`
вслепую. Сохранить minimumReleaseAge, убрать устаревшие точечные исключения, не
расширять их до wildcard. Renovate/Dependabot позднее, без автоматического major
upgrade, remote cache, git hooks и собственного CLI пока не нужны.

### TypeScript, lint, formatting

Целевой вариант:

```json
{
  "compilerOptions": {
    "strict": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noUncheckedIndexedAccess": true,
    "noUncheckedSideEffectImports": true
  }
}
```

Текущий [tsconfig.base.json](./tsconfig.base.json#L1) уже содержит большую часть
этих настроек.

Root base содержит общие strict-параметры; локально
target/lib/module/moduleResolution/types/jsx/paths/outDir/decorators/include/exclude.
`exactOptionalPropertyTypes` отложить; `skipLibCheck: true`. API: ES2025,
NodeNext, CJS output (нет type:module), decorators + metadata, локальный
`strictPropertyInitialization: false` до Zod. Удалить дубли strict flags после
проверки effective config. Web: ESNext/Bundler, verbatimModuleSyntax, noEmit,
react-jsx, отдельный Vite tsconfig.node. SDK: ESM source TS, без отдельной
сборки и межпакетных project references; compiled output/declarations только при
внешних потребителях или других runtime.

Aliases: API — `@app`, `@modules`, `@infra`, `@common`, `@generated` по
существующим конфигам; удалить неиспользуемый дублирующий `@/*`. Web —
существующие layer aliases; внутри модуля относительные импорты, между модулями
публичные index, между workspace — package name/exports. Не импортировать чужие
generated/internal paths. Проверить необходимость
ts-node/ts-loader/tsconfig-paths на production и OpenAPI entrypoints.

Один корневой Oxlint config с overrides для Node/API, browser/React/hooks/a11y,
Vite/tooling, routes/modules/shared/SDK boundaries. Сохранить type-aware,
deny-warnings, no-floating-promises, switch-exhaustiveness-check,
no-explicit-any там где применимо, import/no-cycle, React/a11y и существующие
ограничения импортов. Явно указывать plugins в overrides, проверить effective
config из каждого workspace. Сохранить workspace lint scripts и Turbo cache, не
заменять одним `oxlint .`.

Предлагаемая организация:

```json
{
  "ignorePatterns": [
    "**/dist/**",
    "**/.generated/**",
    "apps/api/src/generated/**",
    "apps/web/src/routeTree.gen.ts",
    "packages/api-client/src/generated/**"
  ]
}
```

Пример локальной команды API:
`oxlint --type-aware --deny-warnings -c ../../.oxlintrc.json src/ prisma.config.ts`
(добавить prisma.generate.config.ts и прочие новые tooling files при появлении).
Web — `src/ vite.config.ts`, SDK — `src/ openapi-ts.config.ts`.

Prettier: единый config без organize-imports и YAML tabs; исключить
generated/dist и устаревшие пути SDK. Не форматировать generated output из Hey
API. Импорты: external → workspace → app aliases → relative; без отдельного
сортировщика и перестановки side-effect imports.

```json
{
  "$schema": "https://json.schemastore.org/prettierrc",
  "singleQuote": true,
  "printWidth": 100,
  "endOfLine": "lf",
  "quoteProps": "consistent",
  "overrides": [
    {
      "files": "*.md",
      "options": {
        "printWidth": 80,
        "proseWrap": "always"
      }
    }
  ]
}
```

### Turbo, env и команды

Root + локальные turbo.json: root задаёт общие defaults, workspace — собственные
зависимости, inputs/outputs. При наследовании массивов проверить необходимость
`$TURBO_EXTENDS$` и не потерять базовые inputs. Только общий tsconfig и
.node-version — globalDependencies, Oxlint config — input lint, Prettier
отдельно. Ниже проектный эскиз:

```json
{
  "$schema": "./node_modules/turbo/schema.json",
  "globalDependencies": ["tsconfig.base.json", ".node-version"],
  "tasks": {
    "dev": {
      "cache": false,
      "persistent": true
    },
    "build": {
      "outputs": ["dist/**"]
    },
    "typecheck": {},
    "lint": {
      "inputs": ["$TURBO_DEFAULT$", "$TURBO_ROOT$/.oxlintrc.json"]
    }
  }
}
```

Приложения владеют окружением (`apps/api/.env`, `.env.example`; web
`.env.local`, `.env.production`, `.env.example`); root `.env` не нужен. `env`
влияет на task hash, `passThroughEnv` передаёт без hash, `inputs` учитывает
файлы. Runtime API/background получают только нужные role-specific переменные.
API build/lint/typecheck/codegen не требуют secrets, не включать backend `.env`
в их inputs. Web dev `passThroughEnv: ["VITE_*"]`; web build
`env: ["VITE_*", "NODE_ENV"]`, inputs `$TURBO_DEFAULT$`, `.env`, `.env.local`,
`.env.production`, `.env.production.local`. `VITE_*` публичны, не хранить
секреты. При кастомных modes добавить их env-файлы.

Целевые root scripts (инфраструктурные/seed команды только после проверки
реализации; не запускать их автоматически):

```json
{
  "scripts": {
    "dev": "turbo run dev",
    "dev:background": "turbo run dev:background --filter=@starter/api",

    "generate": "turbo run sdk:generate routes:generate",
    "api:generate": "turbo run sdk:generate --filter=@starter/api-client",

    "build": "turbo run build",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",

    "format": "prettier --write .",
    "format:check": "prettier --check .",

    "check": "pnpm format:check && turbo run lint typecheck build",

    "db:seed": "turbo run db:seed --filter=@starter/api",

    "infra:up": "docker compose --env-file apps/api/.env -f compose.yaml up -d",
    "infra:down": "docker compose --env-file apps/api/.env -f compose.yaml down"
  }
}
```

`pnpm dev --filter=@starter/web` проходит через Turbo и готовит SDK/routes, в
отличие от `pnpm --filter @starter/web dev` (обход графа). `web#build` — только
`vite build`; `dependsOn: ["typecheck"]` в Turbo, чтобы `pnpm build`
гарантировал проверку без дублирования в CI. Прямой workspace build не
гарантирует prerequisites. API/worker/scheduler остаются в одном production
build (`dist/main.js`, `dist/background.js`); HTTP watcher и background из
готового артефакта либо отдельные output directories при параллельном hot
reload. Не вводить PM2/concurrently/отдельный worker workspace ради этого.

Ссылки: [pnpm settings](https://pnpm.io/settings),
[catalogs](https://pnpm.io/catalogs),
[build settings](https://pnpm.io/settings/build),
[Turbo config](https://turborepo.dev/docs/reference/configuration),
[environment](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables),
[Vite env](https://vite.dev/guide/env-and-mode).

## 6. Генерация Prisma → OpenAPI → SDK (согласованная архитектура)

Каждый артефакт имеет единственного владельца, источник и задачу. Backend
runtime не нужен для генерации;
`pnpm install --frozen-lockfile && pnpm generate` должно работать без
настроенного `.env`, PostgreSQL, Redis, S3 и HTTP API. После подготовки
toolchain дополнительно проверить network offline. Установка из пустого store
требует registry.

### Prisma

Текущая конфигурация [schema.prisma:1–8](./apps/api/prisma/schema.prisma#L1) мне
нравится.

| Параметр      | Значение                  |
| ------------- | ------------------------- |
| Provider      | `prisma-client`           |
| Output        | `../src/generated/prisma` |
| Module format | `cjs`                     |

Она соответствует выбранной CommonJS-архитектуре backend и позволяет явно
управлять generated-кодом.

Переносить Prisma Client в отдельный workspace пока нет оснований. HTTP и
background являются двумя точками входа одного приложения и используют одну
инфраструктуру.

#### Разделить generate-конфигурацию и database-конфигурацию

Сейчас [prisma.config.ts:1–33](./apps/api/prisma.config.ts#L1) импортирует
`dotenv/config` и собирает URL базы данных.

Уже реализовано поведение, позволяющее вернуть `undefined`, когда отсутствуют
все необходимые переменные.

Но частично заполненное окружение всё ещё может нарушить генерацию. Кроме того,
загрузка runtime-конфигурации для генерации клиента избыточна.

Я предлагаю следующее распределение.

| Файл                        | Ответственность                                        |
| --------------------------- | ------------------------------------------------------ |
| `prisma.config.ts`          | Работа с реальной БД, migrations, deploy, studio, seed |
| `prisma.generate.config.ts` | Только расположение Prisma schema                      |

Целевая команда внутри API-пакета:

```bash
prisma generate --config ./prisma.generate.config.ts
```

Второй конфигурационный файл содержит исключительно указание на каталог
`prisma`.

Без `dotenv`, `DATABASE_URL`, настройки migrations и seed.

Убрать Prisma `postinstall` и дублирование generation. `db:generate` не
выполняет миграции и seed. Prisma schema — модель БД, не HTTP-контракт; не
экспортировать Prisma types во frontend. Для реальной DB-конфигурации
унифицировать env loading и построение URL, не привязывая generate config к этим
функциям.

### Offline OpenAPI: runtime-конфигурация и bootstrap

Использовать реальный `ApiModule` и Nest `preview: true`: обычные
providers/factories не инициализируются, но JavaScript верхнего уровня
выполняется. Поэтому импорт модулей не должен читать `.env`, валидировать
runtime env, создавать подключённые клиенты, запускать jobs или сеть. Разрешены
декларации классов, декораторы, статические константы, deferred factories. Не
использовать fake env, `.env.example`, `SKIP_ENV_VALIDATION`, `OPENAPI_MODE`,
отдельный дублирующий OpenApiModule или live Swagger URL для основной генерации.

HTTP/background entrypoints загружают окружение до первого использования
(включая `parseBackgroundRuntimeConfig()`), DI-фабрика валидирует `process.env`
через существующий `validate()`, возвращает неизменяемый объект в
`EnvConfigService`. Preview пропускает эту фабрику. Сохранить публичные методы
EnvConfigService; `@nestjs/config` удалить только если больше не нужен.
Конфигурацию разделять по подключённым возможностям. Источник:
[Nest injector 12.5.1](https://github.com/nestjs/nest/blob/v12.5.1/packages/core/injector/injector.ts).

Единые функции настройки контракта:

| Функция                   |      HTTP runtime      | OpenAPI generation |
| ------------------------- | :--------------------: | :----------------: |
| `setupApiRouting()`       |           Да           |         Да         |
| `createOpenApiDocument()` | При включённом Swagger |         Да         |
| `setupValidation()`       |           Да           |        Нет         |
| `setupHttpMiddleware()`   |           Да           |        Нет         |
| `setupSecurity()`         |           Да           |        Нет         |
| `setupSwagger()`          |    По конфигурации     |        Нет         |
| `app.listen()`            |           Да           |        Нет         |

Не нужно создавать отдельную копию `DocumentBuilder` для генератора.

Экспортер `apps/api/src/generate-openapi.ts`: создать Nest с
`{ preview: true, logger: false, abortOnError: false }`; вызвать
`setupApiRouting()` и `createOpenApiDocument()`; проверить непустые операции,
корректный `/api`, наличие и уникальность operationId; закрыть приложение в
finally; сериализовать JSON, записать временный файл и атомарно переименовать в
`apps/api/.generated/openapi.json`; при ошибке ненулевой exit code. Не вызывать
`app.init()`/`app.listen()`. Путь вычислять однозначно; даже при оставшемся
старом JSON Turbo не должен запускать SDK после неуспешного экспорта. Swagger UI
runtime может быть выключен независимо от генерации.

Сохранить отдельный `tsconfig.openapi.json` и Swagger compiler plugin (не
заменять `tsx`/ts-node без гарантии compiler transforms):

```bash
nest build --path tsconfig.openapi.json && node .generated/nest/generate-openapi.js
```

`tsconfig.openapi.json` наследует build config, но явно включает exporter;
production build исключает его. `dist/` — production output, `.generated/nest/`
— intermediate (не кешировать), `.generated/openapi.json` — контракт
(кешировать). Разные output directories позволяют параллельную компиляцию без
взаимной очистки.

### OpenAPI contract / SDK / HTTP

Источник истины: Nest controllers для методов/URL, request/response DTO (позднее
Zod) для схем, OpenAPI для клиента, generated SDK для transport types. UI form
schemas локальные. Оставить operationIdFactory `Controller__method` →
`authLogin`, `authRefresh`, `authGetMe`, `filesCreateUpload`; переименование
контроллера/метода требует регенерации и typecheck потребителей. Явные
стабильные ID при появлении внешних клиентов. В локальном документе 8 операций,
10 схем, описаны только success responses. Добавить применимые
400/401/403/404/409/429/500 через общий ExceptionResponseDto,
контроллерные/составные декораторы + специфические ответы. Согласовать Swagger
bearer и `@Public()`, cookie security где нужно, не менять guard behavior.
Клиент обязан корректно обрабатывать unknown/network/proxy HTML errors.

SDK `@starter/api-client` private, `type: module`, `exports: ./src/index.ts`
(source package); без отдельного build, без direct imports из backend. Публичный
index:

```ts
export { createClient } from './generated/client';
export * from './generated';
```

Hey API plugins: `@hey-api/typescript`, `@hey-api/client-axios`, `@hey-api/sdk`;
`clean: true`, единственный фиксированный локальный input
`.generated/openapi.json`. Удалить `OPENAPI_INPUT` из канонической цепочки;
внешний документ — отдельная некешируемая команда/каталог при необходимости. Не
генерировать React Query, Zod validators, не публиковать SDK, не вводить
contracts/database/codegen packages. SDK не знает React, Zustand, Query, auth
приложения, localStorage, refresh, toast, VITE env. Web `api/http` владеет
baseURL, timeout, credentials, interceptors, refresh, normalization; модуль —
query keys/options/mutations/invalidation/optimistic update; UI —
loading/errors. Использовать generated operations вместо ручных endpoint URL;
refresh — отдельный клиент без refresh-interceptor.

Документация:
[Prisma config](https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference),
[Nest OpenAPI](https://docs.nestjs.com/openapi/introduction),
[Swagger CLI plugin](https://docs.nestjs.com/openapi/cli-plugin),
[Hey API](https://heyapi.dev/docs/openapi/typescript/configuration),
[Axios client](https://heyapi.dev/docs/openapi/typescript/clients/axios).

### Граф задач и cache policy

```mermaid
flowchart TD
    P["api#db:generate"]

    P --> O["api#openapi:generate"]
    O --> S["api-client#sdk:generate"]

    P --> AB["api#build"]
    P --> AT["api#typecheck"]
    P --> AL["api#lint"]
    P --> AD["api#dev"]

    S --> ST["api-client#typecheck"]
    S --> SL["api-client#lint"]

    R["web#routes:generate"]

    S --> WT["web#typecheck"]
    R --> WT

    S --> WL["web#lint"]
    R --> WL

    S --> WD["web#dev"]
    R --> WD

    WT --> WB["web#build"]
```

Обратите внимание на несколько решений.

- `openapi:generate` не зависит от полного `api#build`.
- `web#build` не зависит от `api#build`.
- `api#dev` не зависит от SDK.
- `routes:generate` может выполняться параллельно Prisma и OpenAPI.
- `sdk:generate` не зависит от React.
- `web#build` получает типизированный и проверенный SDK через `web#typecheck`.

Все пути ниже указаны относительно соответствующего workspace.

| Задача                 | Depends on             | Inputs                                   | Outputs                   | Cache |
| ---------------------- | ---------------------- | ---------------------------------------- | ------------------------- | :---: |
| API `db:generate`      | —                      | Prisma generate config, schema, manifest | `src/generated/prisma/**` |  Да   |
| API `openapi:generate` | `db:generate`          | `$TURBO_DEFAULT$`                        | `.generated/openapi.json` |  Да   |
| API `build`            | `db:generate`          | `$TURBO_DEFAULT$`                        | `dist/**`                 |  Да   |
| API `typecheck`        | `db:generate`          | `$TURBO_DEFAULT$`                        | —                         |  Да   |
| API `lint`             | `db:generate`          | Default + lint config                    | —                         |  Да   |
| SDK `sdk:generate`     | API `openapi:generate` | `$TURBO_DEFAULT$`                        | `src/generated/**`        |  Да   |
| SDK `typecheck`        | `sdk:generate`         | `$TURBO_DEFAULT$`                        | —                         |  Да   |
| SDK `lint`             | `sdk:generate`         | Default + lint config                    | —                         |  Да   |
| Web `routes:generate`  | —                      | Routes и router config                   | `src/routeTree.gen.ts`    |  Да   |
| Web `typecheck`        | SDK + routes           | `$TURBO_DEFAULT$`                        | —                         |  Да   |
| Web `lint`             | SDK + routes           | Default + lint config                    | —                         |  Да   |
| Web `build`            | `typecheck`            | Default + Vite environment               | `dist/**`                 |  Да   |
| `dev`                  | Необходимые генераторы | —                                        | —                         |  Нет  |

Prisma inputs: `package.json`, `prisma.generate.config.ts`, `prisma/**/*.prisma`
(не SQL migrations/seed/controllers/.env). OpenAPI и SDK: консервативный
`$TURBO_DEFAULT$` для workspace плюс хеши predecessor tasks; не включать
generated files вручную в inputs до их создания. Изменения services могут
избыточно регенерировать документ/SDK даже при одинаковом содержимом; не вводить
ручной SHA, `jit`/`dependencyOutputs` и remote cache до измерений. `clean: true`
работает только при выполнении генератора, а не при cache hit; проверить A→B→A и
остаточные файлы SDK/Prisma, cleanup только при воспроизведении проблемы.

| Изменение                 | Prisma | OpenAPI | SDK | Web build |
| ------------------------- | :----: | :-----: | :-: | :-------: |
| Prisma model              |   Да   |   Да    | Да  |    Да     |
| API DTO                   |   —    |   Да    | Да  |    Да     |
| API controller            |   —    |   Да    | Да  |    Да     |
| API service               |   —    |   Да    | Да  |    Да     |
| Swagger config            |   —    |   Да    | Да  |    Да     |
| Hey API config            |   —    |    —    | Да  |    Да     |
| SDK public exports        |   —    |    —    | Да  |    Да     |
| React component           |   —    |    —    |  —  |    Да     |
| Frontend route            |   —    |    —    |  —  |    Да     |
| `VITE_API_URL`            |   —    |    —    |  —  |    Да     |
| Backend JWT secret        |   —    |    —    |  —  |     —     |
| Backend database password |   —    |    —    |  —  |     —     |
| Prettier config           |   —    |    —    |  —  |     —     |
| Общий tsconfig            |  Да*   |   Да    | Да  |    Да     |

\* При глобальном учёте общего tsconfig это допустимая избыточная инвалидация.

TanStack routes: CLI перед lint/typecheck, Vite plugin для HMR/live
generation/code splitting. Их router-generator версия совпадает (1.168.0).
Оставить стандартные пути, `autoCodeSplitting`; при кастомизации единый
`tsr.config.json` для CLI/plugin. Route tree перестать отслеживать Git только
после подтверждения генерации при его отсутствии и работы consumers;
`.gitignore` сам по себе не снимает tracked status.

Git: коммитить исходники, schema, migrations, генерационные конфиги, SDK public
index, shadcn source, lockfile. Игнорировать Prisma Client, OpenAPI JSON, Hey
API SDK, route tree, промежуточные build outputs и реальные env. OpenAPI хранить
как release artifact/проверяемый контракт при внешних consumers, независимом
lifecycle или breaking-change review.

### DX и CI

- После clone: `pnpm install --frozen-lockfile`, `pnpm generate`, затем
  `pnpm dev --filter=@starter/web` (без backend infra; реальные API requests
  требуют backend).
- При изменении DTO/controller: `pnpm api:generate`, `pnpm typecheck`; при
  изменении только Prisma schema `pnpm --filter @starter/api db:generate`, при
  изменении публичных enums/DTO — полная API generation. При смене ветки frozen
  install + generate; `pnpm api:generate --force` только для диагностики.
- `dependsOn` готовит prerequisites до dev, не отслеживает DTO во время
  работающей сессии. Оставить явную регенерацию; `turbo watch`/`pnpm api:watch`
  только при необходимости, после проверки циклов, concurrent writes и HMR. Не
  создавать daemon, не генерировать при каждом Nest restart.
- CI: pinned Node/pnpm, frozen install (политику lifecycle согласовать с
  локальной), `pnpm format:check`, `pnpm exec turbo run lint typecheck build`.
  Отдельный codegen invocation не нужен после исправления графа. pnpm store
  cache + локальный Turbo cache внутри job; remote cache отложить.

### Критерии приёмки

| Сценарий                                         | Ожидаемый результат                     |
| ------------------------------------------------ | --------------------------------------- |
| Чистый checkout без `.env`                       | `pnpm generate` успешно работает        |
| Нет PostgreSQL и Redis                           | Генерация успешно работает              |
| Нет S3                                           | Генерация успешно работает              |
| Сеть запрещена после подготовки toolchain        | Генерация успешно работает              |
| Повторная генерация без изменений                | Cache hit для всех этапов               |
| Удалены generated-артефакты при сохранённом кеше | Turbo полностью восстанавливает их      |
| Изменён Prisma enum                              | Обновляются Prisma, OpenAPI и SDK       |
| Изменён request DTO                              | Обновляются OpenAPI и SDK               |
| Изменён URL endpoint                             | SDK получает новый URL                  |
| Переименован метод контроллера                   | Typecheck выявляет устаревшие вызовы    |
| Изменён React-компонент                          | API-генерация не повторяется            |
| Изменён `.env` backend                           | SDK остаётся неизменным                 |
| Экспортер завершился с ошибкой                   | SDK не генерируется                     |
| Ошибка Swagger metadata                          | CI не проходит проверку контракта       |
| Два последовательных принудительных запуска      | Результаты идентичны                    |
| Переключение веток A → B → A                     | Нет лишних generated-файлов             |
| Сравнение runtime и offline Swagger              | Совпадают paths, schemas, operation IDs |

Сравнение runtime-документа потребуется выполнить отдельно в изолированном
окружении с разрешённым запуском API.

Дополнительно: clean checkout/clean Linux CI, отсутствие phantom dependencies,
lint overrides реально действуют, build/typecheck без запущенных сервисов,
отдельно web и API dev, отсутствие повторной typecheck, без изменений
tracked/generated исходников после сборки. Проверить offline/runtime OpenAPI в
изолированном разрешённом окружении. Пока эти критерии не выполнены, не
объявлять starter готовым.

## 7. Целевая backend-архитектура

Оставить `src/app` (composition, API и background bootstrap), `infrastructure`
(config/database/logging/queue), `modules` (auth/files и будущие features),
`common` (узкие технические механизмы), `generated/prisma`, entrypoints
main/background/generate-openapi. Не создавать
repository/use-case/domain/application/interface/CQRS/clean/hexagonal layers без
самостоятельной проблемы. Prisma можно использовать прямо в сервисах;
ObjectStorage port оправдан внешней интеграцией. Модули экспортируют только
нужные services/ports; global modules ограничить действительно общей
инфраструктурой; не превращать common в сборник бизнес-логики. HTTP и background
— разные точки входа одного workspace, scheduler не требует HTTP. Выделять
worker в отдельное приложение только при независимом deployment, существенно
разных зависимостях/масштабировании или необходимости изоляции.

Целевые зависимости процессов:

| Процесс           | PostgreSQL               | Redis            | S3  | JWT |
| ----------------- | ------------------------ | ---------------- | --- | --- |
| HTTP              | Да                       | По необходимости | Да  | Да  |
| File worker       | Да                       | Да               | Да  | Нет |
| Scheduler         | Нет                      | Да               | Нет | Нет |
| OpenAPI generator | Нет                      | Нет              | Нет | Нет |
| Prisma generate   | Не требуется подключение | Нет              | Нет | Нет |

Это целевое состояние. Сейчас общий `InfrastructureModule` и единая валидация
конфигурации не обеспечивают такую изоляцию.

Config schemas: app, database, logging, HTTP, queue; auth config внутри auth;
storage config внутри files/object-storage. Подключённая роль валидирует только
свои настройки, удаление модуля не требует редактирования общей гигантской
схемы. HTTP и worker используют одну Prisma инфраструктуру; queue/S3 должны
удаляться без перестройки фундамента. Сохранить структурированные Pino logs; не
вводить свой logging framework. Проверить реальных потребителей nestjs-cls до
удаления.

### Zod (отдельный этап P2)

Цель — встроенные NestJS 12 `StandardSchemaValidationPipe`,
`StandardSchemaSerializerInterceptor` и Swagger Standard Schema + Zod 4 (на
момент аудита 4.6.7; нужный Standard JSON Schema начиная с 4.2). Не использовать
`nestjs-zod@5.6.0` без совместимости Nest/Swagger 12; overrides не применять. До
миграции оставить class-validator/transformer. Разделить input/output schemas,
сохранить отказ от unknown fields (не молча stripping), преобразования, nested
error paths, формат ошибок, enums/nullable, Date serialization, имена/типы SDK.
Выходная runtime-сериализация или явная проекция обязательна для чувствительных
данных. Проверить OpenAPI, regenerated SDK и контракты до/после.
[Nest validation](https://docs.nestjs.com/techniques/validation),
[serialization](https://docs.nestjs.com/techniques/serialization).

## 8. Целевая frontend-архитектура

> Ниже сохранено предложение от 13 декабря. Действующие
> [структура и имена файлов](../apps/web/README.md#file-and-folder-names)
> приняты 17 декабря и применены в `apps/web`.

Простой гибрид module/feature-based, не полный FSD. Структура растёт по
потребности:

```text
apps/web/src/
├── app/
│   ├── layouts/
│   │   ├── ApplicationLayout.tsx
│   │   ├── AppHeader.tsx
│   │   └── UserMenu.tsx
│   │
│   ├── styles/
│   │   └── globals.css
│   │
│   ├── App.tsx
│   ├── bootstrap.ts
│   ├── queryClient.ts
│   └── router.ts
│
├── routes/
│   ├── (auth)/
│   │   └── login.tsx
│   │
│   ├── (system)/
│   │   └── no-access.tsx
│   │
│   ├── _protected/
│   │   ├── route.tsx
│   │   └── index.tsx
│   │
│   ├── __root.tsx
│   ├── -context.ts
│   └── -guards.ts
│
├── modules/
│   ├── auth/
│   │   ├── components/
│   │   │   ├── LoginForm.tsx
│   │   │   └── PermissionGuard.tsx
│   │   ├── model/
│   │   │   ├── authStore.ts
│   │   │   └── permissions.ts
│   │   ├── pages/
│   │   │   └── LoginPage.tsx
│   │   └── index.ts
│   │
│   └── home/
│       ├── HomePage.tsx
│       └── index.ts
│
├── api/
│   └── http/
│       ├── apiError.ts
│       ├── httpClient.ts
│       ├── tokenStorage.ts
│       └── index.ts
│
├── shared/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── alert.tsx
│   │   └── dropdown-menu.tsx
│   │
│   ├── components/
│   │   ├── StatusPage.tsx
│   │   └── SessionLoading.tsx
│   │
│   ├── config/
│   │   └── env.ts
│   │
│   ├── lib/
│   │   └── utils.ts
│   │
│   └── theme/
│       ├── ThemeToggle.tsx
│       └── themeStore.ts
│
├── main.tsx
└── routeTree.gen.ts
```

`app` — composition/providers/layouts; `routes` — URL, loaders, search params,
guards, redirects (тонкие route files); `modules` — функциональная логика,
pages, hooks, model, query/mutations; `api/http` — transport; `shared/ui` —
primitives; `shared/components` — независимые compositions;
`shared/config/lib/theme` — узкие обязанности. Не создавать одинаковую
вложенность для каждого модуля. Home из одного файла + index достаточно.

Импорты: app → все внутренние слои; routes → modules/layouts/shared и публичная
HTTP error classification; modules → собственный код, публичный API другого
модуля (без циклов), HTTP, SDK, shared; api/http → SDK/shared; shared → только
независимый shared. Запретить shared → app/routes/modules/http, http →
modules/app/routes, modules → app/routes, SDK → apps. Проверять Oxlint.
Публичные index экспортируют только реальных потребителей; при попадании lazy
pages в основной chunk разделить entrypoints. Внутренние типы/адаптеры не
экспортировать без необходимости.

Владельцы состояния:

| Состояние                   | Владелец                             |
| --------------------------- | ------------------------------------ |
| Открытое меню               | React                                |
| Sidebar                     | React / локальный Context            |
| Текущая страница таблицы    | Router search                        |
| Фильтры и сортировка        | Router search                        |
| Серверный список записей    | TanStack Query                       |
| Состояние серверной мутации | TanStack Query                       |
| Поля формы                  | Форма                                |
| Ошибки полей                | Форма                                |
| Тема                        | Zustand или небольшой theme provider |
| Состояние сессии            | Zustand                              |
| Access token                | HTTP-слой                            |
| Refresh coordination        | HTTP-слой                            |
| Типы API                    | Generated SDK                        |
| Прогресс локальной загрузки | Компонент / специализированный hook  |

В текущей реализации серьёзного дублирования серверного кеша между Zustand и
Query я не обнаружил. Более того, Query пока используется преимущественно для
мутаций.

Новый модуль (пример `customers`): `api/customerQueries.ts`,
`api/customerMutations.ts`, `pages/CustomersPage.tsx`, `index.ts`; по
потребности добавить `components/CustomerForm.tsx`, `CustomersTable.tsx`,
`CustomersFilters.tsx`, `model/customerSchema.ts`, `CustomerDetailsPage.tsx`.
Routes `_protected/customers/index.tsx`, `$customerId.tsx`. Query keys рядом с
options, фильтры/пагинация в URL, формы локально. Не создавать автоматически
customerService/repository/store/facade/hooks или копии SDK types. Адаптер
только когда транспортная и UI модели реально отличаются. Naming согласовать при
frontend-этапе, предпочтительно текущие camelCase и PascalCase components;
shadcn generated filenames kebab-case.

## 9. Миграция Ant Design → shadcn/ui

Сначала удалить ненужный frontend files/workspace/sidebar, затем мигрировать
оставшиеся страницы. Не переносить upload UI, который удаляется, но backend/SDK
оставить. Если функциональность upload понадобится снова, сохранить независимые
per-file progress/cancel/errors/delete и multiple upload; старый `useFileUpload`
отменяет предыдущую загрузку, поэтому его нельзя использовать как drop-in
replacement.

Целевой UI — Tailwind 4 + @tailwindcss/vite, shadcn, Radix (Base UI достойная
альтернатива, не смешивать), Lucide; CVA по шаблону; один актуальный `cn` helper
(не дублировать `cn` и clsx/tailwind-merge без необходимости); native forms для
простого login или RHF + Zod для сложных; TanStack Form только при реальной
выгоде для динамических форм. Sonner при необходимости toast; TanStack Table
только для сложной таблицы; Intl для дат/форматирования, date-fns/calendar по
необходимости; CSS transitions, i18n и DnD позднее. Проверить совместимость и
версии при установке.

Хранить shadcn в `apps/web/src/shared/ui`, не `packages/ui` до появления второго
приложения с общей дизайн-системой и синхронным развитием. UI primitives без
modules/router/http/app imports, чтобы перенос был механическим. При выделении
пакета учесть React peerDeps, exports, Tailwind source detection, CSS и оба
components.json (одинаковые style/iconLibrary/baseColor; Tailwind v4 config
пустой). Сейчас один `components.json` в web, aliases на `shared/ui`,
`shared/lib`, существующие tsconfig/Vite aliases согласовать.
`app/styles/globals.css` — одна глобальная точка, CSS variables в `:root` и
`.dark`, semantic tokens
(background/foreground/card/primary/secondary/muted/border/destructive/ring/sidebar);
themeStore + один механизм применения темы к document root без мерцания. Не
дублировать design tokens в TypeScript.

Shadcn source — собственный код: редактировать primitive при глобальном
изменении дизайна, composition при повторяемом UI, wrapper только при
самостоятельном поведении/контракте; без Button→BaseButton→AppButton. Обновления
через diff, сохранять локальные изменения. Accessibility, responsive, focus
management и loading/error states сохранять.

Замены оставшихся компонентов (исходно 20 файлов импортировали Ant Design/icons;
после упрощения пересчитать):

| Ant Design         | Предлагаемая замена                   | Сложность | Особенности                      | Риски                  |
| ------------------ | ------------------------------------- | --------- | -------------------------------- | ---------------------- |
| ConfigProvider     | CSS variables                         | Средняя   | Смена механизма темы             | Несогласованные цвета  |
| `AntApp`           | Удаление, Toaster при необходимости   | Низкая    | Проверить использование App API  | Потеря сообщений       |
| `theme.useToken()` | Tailwind + CSS tokens                 | Средняя   | Перенос inline-стилей            | Визуальные расхождения |
| Button             | shadcn Button                         | Низкая    | Loading, disabled, icons         | Доступность            |
| Card               | shadcn Card                           | Низкая    | Структура заголовков             | Отступы                |
| Typography         | Семантический HTML                    | Низкая    | Общая типографика                | Иерархия заголовков    |
| Alert              | shadcn Alert                          | Низкая    | Сообщения ошибок                 | Screen reader          |
| Skeleton           | shadcn Skeleton                       | Низкая    | Размеры заглушек                 | Layout shift           |
| Result             | Собственный StatusPage                | Низкая    | 403, 404, ошибки                 | Единообразие           |
| Avatar             | shadcn Avatar                         | Низкая    | Fallback                         | Незначительные         |
| Tooltip            | shadcn Tooltip                        | Низкая    | Provider и focus                 | Keyboard UX            |
| Layout             | CSS Grid / Flex                       | Средняя   | Каркас приложения                | Overflow               |
| Row / Col          | Tailwind Grid                         | Низкая    | Breakpoints                      | Изменение адаптивности |
| Grid.useBreakpoint | CSS / matchMedia                      | Средняя   | Согласование с CSS               | Различия breakpoint    |
| Menu               | Семантическая навигация + Router Link | Средняя   | Активный маршрут                 | Keyboard navigation    |
| Dropdown           | DropdownMenu                          | Средняя   | MenuProps заменяется композицией | Focus management       |
| Drawer             | Sheet                                 | Средняя   | Мобильное меню                   | Возврат фокуса         |
| Form               | Native / React Hook Form              | Средняя   | Состояние и validation           | Ошибки полей           |
| Input              | shadcn Input                          | Низкая    | Label и autocomplete             | Accessibility          |
| Input.Password     | Input + toggle                        | Средняя   | Кнопка отображения               | Keyboard UX            |
| App.message        | Sonner / inline feedback              | Низкая    | Асинхронные ошибки               | Дублирование           |
| Upload             | Native file input + композиция        | Высокая   | Список, progress, cancel         | Потеря поведения       |
| UploadProps        | Собственные локальные типы            | Средняя   | Удаление адаптера                | Связанность            |
| Ant icons          | Lucide                                | Низкая    | Размеры, stroke                  | Визуальные различия    |
| ru_RU              | Явные UI-строки и Intl                | Средняя   | Локализация компонентов          | Английские подписи     |

Modal, DatePicker, Table в исходном UI не найдены; не устанавливать замены
заранее. Пересмотреть `apps/web/AGENTS.md:64–70` (обязательный Ant Design,
запрет Tailwind), CSS import/boundaries в Oxlint, разрешить один global CSS.
Удалить Ant providers, theme tokens, icons, imports/types/adapters, специальную
chunk group Ant Design в Vite и прямые зависимости. Проверить reset/Preflight
при временном сосуществовании, login, logout, restore session, permission
guards, 403/404, error/loading, light/dark, mobile, keyboard/focus/a11y и
bundle. Не настраивать manualChunks заранее без измерений.
[shadcn Vite](https://ui.shadcn.com/docs/installation/vite),
[monorepo](https://ui.shadcn.com/docs/monorepo),
[theming](https://ui.shadcn.com/docs/theming).

## 10. План реализации

Последний согласованный порядок первых шести этапов (предыдущие списки заменены
этим):

| Этап  | Содержание                                                                                                                                                             | Статус                                                                                                            |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 1     | Monorepo, pnpm, зависимости, TypeScript, Oxlint, Prettier                                                                                                              | Начат; проверить последнюю попытку lockfile-only, продолжить, прогнать baseline/проверки                          |
| 2     | Backend configuration, environment validation и bootstrap                                                                                                              | Запланирован; role-specific env, side-effect-free imports, устранить конфликт watchers                            |
| 3     | Prisma → OpenAPI → SDK, offline generation                                                                                                                             | Запланирован; P0 путь/префикс, preview, отдельная Prisma generate config, убрать postinstall, fixed Hey API input |
| 4     | Turbo, cache, DX                                                                                                                                                       | Запланирован; prerequisites, commands, route tree policy, устранить двойной typecheck                             |
| 5     | CI/CD и clean checkout                                                                                                                                                 | Запланирован; frozen install, offline/cache restoration/contract checks                                           |
| 6     | README и AGENTS.md                                                                                                                                                     | Запланирован; актуальные команды, правила, инструкции и журнал                                                    |
| Далее | BullMQ scheduler, исправление сериализации/ошибок/auth HTTP, seed, safe infrastructure defaults; упрощение web, shadcn migration, Zod Standard Schema, финальный аудит | Запланировано; P0/P1 блокеры исправить до использования starter, независимо от номеров этапов                     |

На каждом этапе сверять состояние репозитория, выполнять только согласованные
изменения, не скрывать ошибки типов и существующие дефекты, обновлять
`docs/architecture.md` с результатами команд и критериями приёмки. README —
практическая документация: требования, quick start, команды, env без секретов,
архитектура и удаление опциональной инфраструктуры; версии брать из manifests,
не дублировать исторические списки. Не вводить дополнительные abstraction
layers, workspace configs/UI/shared/types/utils, test stack, remote cache и
watch daemon заранее. При появлении второго приложения, external API consumers
или независимого worker пересмотреть соответствующие границы, а не весь
фундамент.

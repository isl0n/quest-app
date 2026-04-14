# Stack Versions — quest-app

**Status:** living reference (pin/upgrade decisions should be tracked via ADR if they impact architecture)  
**Last updated:** 2026-04-12

Этот документ фиксирует **реально используемые** версии ключевых инструментов/пакетов в репозитории (source of truth — `package.json`, `package-lock.json`, `docker/docker-compose.yml`) и **целевые** версии, на которые мы ориентируемся для дальнейших workstream’ов.

> Примечание: `package-lock.json` должен соответствовать `package.json`. Если меняем зависимости вручную в архиве, lock-файл нужно регенерировать локально после `npm i`.

---

## 1) Матрица версий

| Компонент | Текущее в репо | Цель (baseline) | Комментарий |
|---|---:|---:|---|
| Nx | `22.5.2` | `22.5.2` | совпадает (`nx`, `@nx/*`) |
| Angular | `~21.1.5` | `21.1.x` | patch фиксируем через `~` |
| Angular Signal Forms (`@angular/forms/signals`) | bundled with Angular `~21.1.5` | pilot only | доступны в Angular 21, но используем **только точечно** для простых форм; не baseline, см. ADR-0010 |
| Angular Animations | `~21.1.5` | installed (peer) | пакет **deprecated** с Angular v20.2; мы **не используем** `provideAnimations()` и не добавляем legacy animation providers; держим пока как peer dependency Angular Material |
| Node.js | `engines: ^24.0.0` | `24` | `.nvmrc` задаёт дефолт и baseline локальной разработки/CI |
| NestJS | `^11.0.0` | `11.x` | диапазон `^11.0.0` |
| GraphQL (Nest) | `@nestjs/graphql ^13.2.4` | `13.2.x` | совпадает по major |
| Apollo Server | `@apollo/server ^5.4.0` | `5.x` | используется для GraphQL runtime |
| Apollo Client (FE) | `~4.1.6` | `4.1.6` | runtime для фронта |
| apollo-angular (FE) | `~13.0.0` | `13.0.0` | поддержка Angular 21 |
| NgRx Signals | `21.0.1` | `21.0.1` | baseline для frontend state management |
| Prisma ORM | `prisma ^7.4.0`, `@prisma/client ^7.4.0` | `7.4.x` | совпадает по major |
| Prisma adapter (pg) | `@prisma/adapter-pg ^7.4.0` | `7.4.x` | используется для pg |
| prisma-nestjs-graphql | `^21.2.0` | `21.x` | генерация GraphQL моделей/inputs из Prisma |
| graphql-js | `graphql ^16.12.0` | `16.x` | совпадает по major |
| Zod | `^4.3.6` | `4.3.x` | совпадает по major |
| Postgres (docker) | `postgres:17-alpine` | `17-alpine` | `docker/docker-compose.yml` |
| TypeScript | `~5.9.2` | `5.9.x` | важно для DX/Angular/Nx |
| RxJS | `~7.8.0` | `7.x` | Angular runtime |
| Tailwind CSS | `4.2.1` | `4.2.1` | installed |
| @tailwindcss/postcss | `4.2.1` | `4.2.1` | installed |
| postcss | `8.5.6` | `8.5.6` | installed |
| Angular Material | `~21.1.5` | `~21.1.5` | installed |
| Angular CDK | `~21.1.5` | `~21.1.5` | installed |
| GraphQL Codegen CLI | `6.1.2` | `6.1.2` | installed |
| GraphQL Codegen client preset | `5.2.3` | `5.2.3` | installed |
| Vitest | `^4.0.8` | `^4.0.8` | frontend unit/store/component baseline |
| jsdom | `^27.1.0` | `^27.1.0` | frontend DOM test environment for Vitest |
| Jest | `^30.0.2` | `^30.0.2` | backend unit/integration baseline |
| Playwright Test | `^1.36.0` | `^1.36.0` | frontend e2e baseline |

---

## 2) Planned / optional next

| Пакет | Цель | Статус |
|---|---:|---|
| NgRx Store | `21.0.1` | optional / not installed |
| NgRx Effects | `21.0.1` | optional / not installed |
| NgRx Store Devtools | `21.0.1` | optional / not installed |

---

## 3) Неопределённости (явно)

1) **Patch-версии Angular/Nest**: в `package.json` стоят диапазоны (`~`/`^`). Это нормально для dev, но для воспроизводимости CI можно закрепить точнее (решение — отдельным ADR или в рамках DX workstream).
2) **@types/node vs runtime Node**: сейчас `@types/node` пинится на `20.19.x`. Это не мешает текущему baseline runtime Node 24, но если начнём использовать API Node 24 в TS-части, имеет смысл поднять `@types/node` до `24.x`.
3) **Animations (Angular 20.2+)**: legacy API (`@angular/animations`, `provideAnimations()`/`provideNoopAnimations()`) помечены deprecated, с намерением удалить в v23. Сейчас мы их **не включаем**; если позже появится библиотека/компонент, который всё ещё требует legacy providers, зафиксируем решение отдельным ADR (либо миграция на native CSS/`animate.enter`/`animate.leave`, либо временный компромисс).
4) **NgRx devtools**: для MVP baseline выбран только `@ngrx/signals`. Подключать `@ngrx/store-devtools` имеет смысл только если действительно появится необходимость в глобальной отладке состояния вне feature-scoped store’ов.
5) **Angular Signal Forms**: API остаётся experimental. Поэтому мы не считаем Signal Forms общим стандартом проекта и используем их только точечно, как pilot для простых форм (см. ADR-0010).

---

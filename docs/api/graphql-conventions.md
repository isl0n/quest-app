# GraphQL Conventions — quest-app

**Last updated:** 2026-03-02

Этот документ фиксирует договорённости по **публичному GraphQL-контракту** в quest-app.
Он нужен, чтобы развивать API последовательно и без «протекания» деталей Prisma наружу.

## 1) Источник истины

1. Источник истины — **схема GraphQL**, которую собирает NestJS (code-first).
2. Документация в репозитории должна соответствовать актуальной схеме.

### 1.1 Schema snapshot

Мы коммитим snapshot схемы для детерминированного codegen и ревью изменений контракта:

- файл: `libs/web/data-access-gql/schema.graphql`
- обновление: `npm run gql:schema` (требует запущенного API + доступной БД)

## 2) Генерация типов (prisma-nestjs-graphql)

Мы **оставляем** `prisma-nestjs-graphql`, но используем его выборочно.

### 2.1 Используем

- `@ObjectType()` модели и enum’ы из `@quest-app/api-data-access-prisma/gql` как **return types** резолверов.
- Общие enum’ы, безопасные для публичного контракта (например, `SortOrder`).

### 2.2 Не используем как публичный контракт

- Сгенерированные Prisma-ориентированные `*CreateInput`, `*UpdateInput`, `*WhereInput`, `*OrderByWithRelationInput`.

Причина: они слишком близки к Prisma/БД и в будущем приводят к:

- необходимости «санитайзить» входные данные (клиент мог прислать `authorId`, `createdAt`, nested connect/create и т.п.),
- утечке деталей модели/связей наружу,
- сложным и неустойчивым контрактам для фронта.

> Примечание: сгенерированные Prisma-типы могут присутствовать в схеме (из-за re-export),
> но публичные операции должны использовать **наши DTO** (не Prisma-Where/OrderBy/Create/Update).

## 3) Публичные Input / Args

Для публичных входных типов мы пишем **свои** DTO:

- `@InputType()` для `input`/`args` объектов
- минимальные поля (только то, что реально нужно клиенту)
- без возможностей nested-write и «всего Prisma»

Принцип: **API контракт продуктовый, а не Prisma-овый**.

## 4) Нейминг операций

Мы используем **entity-first** нейминг для мутаций:

- `questCreate`, `questUpdate`, `questDelete`
- `questionCreate`, ...
- `answerCreate`, ...

Для query:

- `quest(id)`, `questsPage(args)`
- `question(id)`, `questions(args)`
- `answer(id)`, `answers(args)`

Use-case операции именуем рядом с сущностью:

- `questForPass`, `questPass`, ...

## 5) List arguments

Списки принимают один объект `args`. Для page-query контракт выглядит так:

```graphql
questsPage(args: QuestListArgs): QuestPage!
```

Для array-returning list-query, которые ещё не выведены из контракта, используется тот же паттерн `args`.

`*ListArgs` содержит:

- `skip?: Int`
- `take?: Int` (сервер всегда ограничивает `take` через `env.OUT_LIMIT`)
- `filter?: *FilterInput` (узкий фильтр)
- `orderBy?: [*OrderByInput!]` (узкая сортировка)

## 6) RBAC и «сервер — граница безопасности»

- Все аргументы фильтрации/сортировки от клиента — **hint**, сервер всегда накладывает ограничения.
- USER никогда не может получить чужие данные (например, результаты).
- Для квестов: USER не должен видеть draft-квесты; сервер возвращает **NOT_FOUND** (чтобы не «светить» факт существования).
- Вопросы и ответы содержат данные, позволяющие «читерить» (например, `Answer.isCorrect`), поэтому их CRUD операции должны быть **ADMIN-only**.
  USER получает вопросы/ответы только через `questForPass`.

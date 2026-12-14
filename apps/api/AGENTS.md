# NestJS API

## HTTP contracts and access

- Keep controllers in `src/modules/<feature>` thin. Use services for business
  rules and `src/infrastructure` for database, configuration, logging and
  queues. Follow `src/modules/files/files.controller.ts` for a
  request-to-response example.
- Authentication and role guards run globally. Use `@Public()` only for
  intentionally anonymous endpoints. It bypasses both guards. Use `@Roles(...)`
  for role restrictions and verify resource ownership in the service using the
  identity from `@CurrentUser()`.
- Use strict Zod schemas with Nest's global StandardSchemaValidationPipe for
  request bodies. Name schemas for Swagger and derive input DTO types. Keep
  explicit pipes for scalar parameters. Project responses onto public DTO fields
  explicitly, including nested objects.
- Let the `@nestjs/swagger` compiler plugin infer DTO properties. Specify
  `@ApiProperty` or `@ApiPropertyOptional` for enums and ambiguous nested types.
  Controller and method names determine SDK operation IDs. Check callers after
  renames, even if the URL stays the same.
- Keep error codes and response shapes consistent with `src/common/http`. Let
  `ApiExceptionFilter` normalize and log HTTP failures. Preserve context for
  unexpected failures without logging tokens, credentials or request bodies.

## Data and background work

- Use Prisma ORM only. Do not write raw SQL, run Prisma migrations or reset the
  database. For schema changes in `prisma/models`, use
  `pnpm --filter @starter/api db:validate` and
  `pnpm --filter @starter/api db:generate` from the repo root. Report any
  migration still required.
- Select only needed fields and batch related reads to avoid N+1 queries. Use
  async/await and keep related writes atomic.
- HTTP and BullMQ run separately (`src/main.ts` and `src/background.ts`). For
  file jobs, check the contracts, producer, scheduler and worker together in
  `src/modules/files/queue`. Preserve repeat-job identity and safe retries.

Keep plans short and end with any unresolved questions. In reviews, give
evidence for each issue, explain its impact and suggest a fix. If no issues are
supported, state what you checked and any remaining gaps.

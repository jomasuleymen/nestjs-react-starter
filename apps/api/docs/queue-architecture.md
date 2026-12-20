# Queue Architecture

API and background processing have separate entrypoints:

- `pnpm run start` starts HTTP controllers and user-facing modules.
- `pnpm run start:background` starts the configured worker or scheduler modules.

Run these commands inside `apps/api`, or use `pnpm --filter ./apps/api run` from
the monorepo root.

`BACKGROUND_ROLE` is required and accepts `worker` or `scheduler`.
`BACKGROUND_JOBS` accepts a comma- or whitespace-separated list of domains. If
it is absent or empty, every registered background domain starts.

Run each background configuration as a separate deployment. The worker uses
`BACKGROUND_ROLE=worker BACKGROUND_JOBS=files,maintenance`; the singleton
scheduler uses `BACKGROUND_ROLE=scheduler BACKGROUND_JOBS=files,maintenance`.
Register a domain and its supported roles in
`src/app/background/background.config.ts`. Map the roles to Nest modules in
`src/background.module.ts`.

## Maintenance

Include `maintenance` in both worker and scheduler job lists. At startup the
scheduler upserts `maintenance:cleanup:v1` with a 15-minute interval. Each
`maintenance.cleanup` run removes up to 500 expired tokens, 500 idle or expired
sessions and 500 old events per configured category. Each delete checks
eligibility again. Set the same idle timeout as HTTP. Audit deletion is disabled
independently for each unset variable. Set a whole number of days (1–36500) only
after confirming the policy for that category.

- `AUDIT_RETENTION_SECURITY_DAYS`
- `AUDIT_RETENTION_ADMINISTRATION_DAYS`
- `AUDIT_RETENTION_BUSINESS_DAYS`

## Module Layout

Each queue-backed domain should use this shape:

- `<domain>.module.ts` owns HTTP controllers and synchronous domain providers.
- `queue/<domain>-queue.module.ts` registers the queue and exports `BullModule`
  so background services can use `@InjectQueue`.
- `queue/<domain>-worker.module.ts` imports the queue and required integrations.
  Register processors and worker-only services here. The files worker imports
  `ObjectStorageModule` without the HTTP controller.
- `queue/<domain>-scheduler.module.ts` imports the queue module and registers
  services that upsert schedules on bootstrap.
- `queue/<domain>-job.contracts.ts` contains job names and payload types.

Keep processors and schedulers out of HTTP modules. Add a producer only for
on-demand jobs. HTTP producers need separate fail-fast Redis settings.

## Job Rules

- Queue Redis must use `maxmemory-policy=noeviction`; the Compose service sets
  this explicitly and enables AOF persistence.
- Give each schedule a stable scheduler ID. BullMQ generates the job ID for each
  occurrence.
- Handlers must be idempotent because BullMQ retries failed jobs and can rerun
  stalled jobs.
- Persist business state in PostgreSQL before doing external side effects when
  possible.
- Let scheduler bootstrap fail if a required repeatable job cannot be
  registered.
- Log `jobId`, `jobName`, `attemptsMade`, and domain identifiers in
  processors/handlers.
- Keep job payloads small: identifiers and immutable inputs, not large documents
  or blobs.

## Files Cleanup

The scheduler calls `upsertJobScheduler` on the `files` queue with scheduler ID
`files:cleanup:v1` and job name `files.cleanup`. New schedules start at the next
quarter hour and repeat every 15 minutes. The worker reads current state from
the database. The job needs no payload and inherits the queue's retry policy.

The worker processes expired `PENDING` uploads and files in `DELETING` state. It
marks a record `DELETED` only after the object is deleted or confirmed absent.
Temporary object-storage failures leave the record in `DELETING` so a later run
retries it. Failed objects move behind older work by updating `updatedAt`.
Database failures propagate to BullMQ.

### Existing BullMQ 5 queues

Fresh queues need no migration. The old `jobId` was an input to the v5 repeat
key. Reusing its text as the scheduler ID does not remove the old definition.
Before switching an existing queue to v6, stop the old scheduler and follow the
[BullMQ migration guide](https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6#migrating-legacy-repeatable-jobs)
using a v5 client. Identify the old definition by queue, job name and interval.
Create and verify the new schedule, then retire only the matching legacy
definition. Check that only one cleanup schedule remains before starting v6
workers. Application startup never deletes legacy schedules.

## Adding A Queue

1. Add the queue name to the domain's job contracts.
2. Add job names and payloads in `queue/<domain>-job.contracts.ts`.
3. Register the background queue in its queue module.
4. Add a separate fail-fast producer if HTTP requests enqueue jobs.
5. Add processors and handlers to the worker module.
6. Add a scheduler module only when repeatable jobs are required.
7. Add the domain and supported roles in
   `src/app/background/background.config.ts`.
8. Register its worker and scheduler modules in `src/background.module.ts`.

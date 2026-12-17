# Architecture log

## 2026-12-17 — Frontend engineering conventions

Adopted the [frontend handbook](frontend-engineering-handbook.md) for Starter
Web. Keep query state in TanStack Query, shareable filters in Router, session
state in Zustand and submitted drafts in React Hook Form. Use the full Zod entry
point for runtime validation. The web lint rules restrict alternative form and
schema imports.

Login and Customers use the same resolver and field presentation. Customer
queries are scoped to one login. During a transient refetch failure the last
usable result remains visible with a retry action.

The upload service owns the signed transfer and confirmation. Cancellation
before confirmation can clean up a pending file. After confirmation starts, a
missing response cannot prove that the server discarded the file. Avoid
automatic deletion or replay. The per-page queue drops completed file objects.

The Documents examples, real-time updates, offline writes and additional test
tools in the handbook are conditional guidance. They are outside this change.

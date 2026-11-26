# AGENTS.md

Monorepo starter template: NestJS API, React web app and a shared package.
Every rule here is decided. If something seems wrong, ask before working around it.

## Git

- Conventional commits, one reason per commit. Each commit must pass format:check, lint,
  typecheck and tests.
- Formatting and lint config live at the root only (`.prettierrc`, `.prettierignore`,
  `.oxlintrc.json`). Don't add per-package configs. Package-specific lint rules go in an
  `overrides` entry, and an override that changes a plugin's rules must list that plugin.
- Don't commit until told "commit". Never push unless told.
- Ask before doing anything outside the task. Report anything you did that wasn't asked for.
- LF line endings everywhere (`.editorconfig`, `.gitattributes`).

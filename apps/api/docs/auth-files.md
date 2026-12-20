# Auth and Files

## Authentication

The API uses short-lived access JWTs and a refresh JWT stored in the
`refresh_token` HTTP-only cookie. Clients send the access token as
`Authorization: Bearer <token>`.

| Method | Route               | Authentication | Purpose                                            |
| ------ | ------------------- | -------------- | -------------------------------------------------- |
| `POST` | `/api/auth/login`   | Public         | Create a session and return access token plus user |
| `POST` | `/api/auth/refresh` | Refresh cookie | Validate the session and return fresh tokens       |
| `POST` | `/api/auth/logout`  | Public         | Revoke the session and clear the refresh cookie    |
| `GET`  | `/api/auth/me`      | Bearer token   | Return the current active user                     |

Login accepts a login and password. Only active employees can sign in. Login and
`/me` return `roles` and `effectiveActions`. Bootstrap the first
[administrator](../README.md#administrator-seed) before issuing employee links.
Submit the fragment token and new password to `POST /api/auth/activate` or
`POST /api/auth/reset-password`. Reissuing a link replaces the old digest.

Both JWTs identify the session. The server enforces `SESSION_IDLE_TTL` (30m) and
`SESSION_ABSOLUTE_TTL` (7d). Only foreground activity sent to
`POST /api/auth/activity` advances the idle deadline. Refresh, reads and
background polling leave both deadlines unchanged. Earlier signed refresh tokens
remain valid until token or session expiry or revocation.

Use `GET /api/auth/sessions` and `DELETE /api/auth/sessions/:id` to inspect and
revoke personal sessions. Logout clears the cookie and revokes the session
identified by the refresh token or a fallback bearer token. Blocking,
deactivation and completed password reset revoke all sessions. File actions
require the corresponding permission and ownership, even for administrators.

## File Upload Flow

All file endpoints require a bearer token. A user can access only records whose
`ownerUserId` matches the authenticated user.

| Method   | Route                         | Purpose                                                  |
| -------- | ----------------------------- | -------------------------------------------------------- |
| `GET`    | `/api/files`                  | List the signed-in employee’s ready files                |
| `POST`   | `/api/files/uploads`          | Create a pending file and receive a presigned upload URL |
| `POST`   | `/api/files/:id/complete`     | Verify the uploaded object and mark the file ready       |
| `GET`    | `/api/files/:id/download-url` | Receive a short-lived presigned download URL             |
| `DELETE` | `/api/files/:id`              | Logically delete the file and start physical deletion    |

Upload sequence:

1. Call `POST /api/files/uploads` with `originalName`, `contentType`,
   `sizeBytes` and optional hex-encoded `checksumSha256`.
2. Upload the body directly to `uploadUrl` using every header returned in
   `requiredHeaders`.
3. Call `POST /api/files/:id/complete`.
4. The API compares object size, content type and optional checksum before
   changing the state from `PENDING` to `READY`.

Allowed content types and limits are defined in `files.constants.ts`. Download
URLs are issued only for `READY` files.

## File States

```text
PENDING -> READY -> DELETING -> DELETED
    |                    ^
    +--------------------+
       expired upload
```

Deletion is intentionally two-phase. If object storage is unavailable, the
database record remains `DELETING`; the files cleanup worker retries it. Expired
pending uploads use the same deletion path.

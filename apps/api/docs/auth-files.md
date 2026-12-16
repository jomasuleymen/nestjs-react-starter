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

Access and refresh JWTs carry the user ID and session ID. Login creates the
session and removes that user's expired sessions. Refresh updates `lastSeenAt`
only for a live session with an active user. Reissuing a refresh JWT does not
invalidate earlier signed copies before their expiry. Logout revokes the session
for both token types and clears the cookie. It uses a valid refresh cookie or,
as a fallback, a valid bearer token. A repeated logout returns 204.

The template defines `USER` and `ADMIN` roles and retains the existing role
guard and decorators. File ownership is enforced for both roles; admin status
does not grant access to another user's files. Account registration is outside
this template. Use the [optional seed](../README.md#administrator-seed) for the
first administrator.

Access authentication verifies the JWT and checks the session and loads the
active user from PostgreSQL. Blocking a user therefore takes effect immediately
instead of waiting for all access tokens to expire.

## File Upload Flow

All file endpoints require a bearer token. A user can access only records whose
`ownerUserId` matches the authenticated user.

| Method   | Route                         | Purpose                                                  |
| -------- | ----------------------------- | -------------------------------------------------------- |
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

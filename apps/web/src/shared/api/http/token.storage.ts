import { z } from 'zod';

const accessTokenKey = 'access-token';
const id = z.string().min(1);
const claims = z.object({ sub: id, sid: id.optional() });

// Unverified claims only identify a change of session. The API authorizes every request.
function identity(token: string | null) {
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    const body = atob(payload.replaceAll('-', '+').replaceAll('_', '/'));
    return claims.parse(JSON.parse(body));
  } catch {
    return null;
  }
}

export function sameSession(left: string, right: string, afterRefresh = false): boolean {
  if (left === right) return true;
  const a = identity(left);
  const b = identity(right);
  // Only a refresh can upgrade a pre-session-ID access token.
  return !!a && !!b?.sid && a.sub === b.sub && (a.sid === b.sid || (afterRefresh && !a.sid));
}

const read = () => localStorage.getItem(accessTokenKey);
let active: ReturnType<typeof identity> | undefined;

export const tokenStorage = {
  hasToken: () => !!read(),
  get(): string | null {
    const token = read();
    const current = identity(token);
    if (active === undefined) active = current;
    // Storage can change before the browser delivers its event.
    return active?.sid === current?.sid && active?.sub === current?.sub ? token : null;
  },
  set(token: string): void {
    localStorage.setItem(accessTokenKey, token);
    active = identity(token);
  },
  clear(): void {
    if (tokenStorage.get()) localStorage.removeItem(accessTokenKey);
    active = null;
  },
  subscribe(onLogout: () => void, onRefresh: () => void): () => void {
    const handleStorage = (event: StorageEvent) => {
      if (
        event.storageArea !== localStorage ||
        (event.key !== null && event.key !== accessTokenKey)
      ) {
        return;
      }
      if (!read()) {
        active = null;
        onLogout();
      } else if (!tokenStorage.get()) {
        // Drop router state, cached queries and in-flight UI work from the previous account.
        window.location.reload();
      } else {
        onRefresh();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  },
};

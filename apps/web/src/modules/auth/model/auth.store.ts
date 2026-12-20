import { ACTION_KEYS } from '@starter/access';
import {
  authActivity,
  authGetMe,
  authLogin,
  authLogout,
  type AuthUserDto,
  type LoginDto,
} from '@starter/api-client';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import {
  ApiError,
  apiClient,
  normalizeApiError,
  parseResponse,
  runSessionOperation,
  sessionClient,
  tokenStorage,
} from '@api/http';

import { createAccess } from './auth.permissions';
import { authUserSchema, loginResponseSchema } from './auth.schemas';

export type AuthState =
  | { status: 'bootstrapping'; user: null }
  | { status: 'anonymous'; user: null }
  | {
      status: 'authenticated';
      user: AuthUserDto;
      access: ReturnType<typeof createAccess>;
      scope: { id: string; key: string };
      profileError?: string;
    };

export type SessionInvalidationReason = 'expired' | 'external' | 'logout';

const store = createStore<AuthState>()(() => ({
  status: 'bootstrapping',
  user: null,
}));

let sessionBootstrap: Promise<AuthState> | null = null;
let bootstrapGeneration = 0;
let accessSequence = 0;
let profileChanged = (): void => undefined;
let invalidatedHandler: (reason: SessionInvalidationReason) => void = () => undefined;

const setState = (state: AuthState): AuthState => {
  store.setState(state, true);
  return state;
};

function authenticated(user: AuthUserDto, scope?: { id: string; key: string }) {
  const key = String(++accessSequence);
  const access = createAccess(user, key, () => {
    const current = store.getState();
    return current.status === 'authenticated' && current.access.key === key;
  });
  return setState({ status: 'authenticated', user, scope: scope ?? { id: user.id, key }, access });
}

function sameProfile(previous: AuthUserDto, next: AuthUserDto) {
  return (
    previous.login === next.login &&
    previous.roles.length === next.roles.length &&
    previous.roles.every(({ key, name }) =>
      next.roles.some((role) => role.key === key && role.name === name),
    ) &&
    ACTION_KEYS.every((key) => previous.effectiveActions[key] === next.effectiveActions[key])
  );
}

const cancelSessionBootstrap = (): void => {
  bootstrapGeneration += 1;
  sessionBootstrap = null;
};

const clearSession = (reason: SessionInvalidationReason): void => {
  const previousState = store.getState();
  if (previousState.status === 'anonymous') {
    return;
  }

  cancelSessionBootstrap();
  if (reason === 'logout') tokenStorage.clear();
  setState({ status: 'anonymous', user: null });

  if (previousState.status === 'authenticated') {
    invalidatedHandler(reason);
  }
};

const loadSession = async (generation: number): Promise<AuthState> => {
  const isCurrent = (): boolean => generation === bootstrapGeneration;

  try {
    const response = await authGetMe({ client: apiClient, throwOnError: true });
    if (!isCurrent()) {
      return store.getState();
    }

    const user = parseResponse(authUserSchema, response.data);
    const current = store.getState();
    if (current.status === 'authenticated') {
      if (current.user.id !== user.id) {
        tokenStorage.clear();
        clearSession('expired');
        return store.getState();
      }
      if (sameProfile(current.user, user)) return setState({ ...current, profileError: undefined });
      const state = authenticated(user, current.scope);
      profileChanged();
      return state;
    }
    return authenticated(user);
  } catch (error: unknown) {
    if (!isCurrent()) {
      return store.getState();
    }

    const apiError = normalizeApiError(error);
    if (apiError.status === 401 || apiError.status === 403 || apiError.kind === 'contract') {
      tokenStorage.clear();
      clearSession('expired');
      return store.getState();
    }

    const current = store.getState();
    if (current.status === 'authenticated') {
      return setState({ ...current, profileError: 'Не удалось обновить права доступа.' });
    }
    throw apiError;
  } finally {
    if (isCurrent()) {
      sessionBootstrap = null;
    }
  }
};

const ensureSession = async (): Promise<AuthState> => {
  const current = store.getState();
  if (current.status !== 'bootstrapping') {
    return current;
  }

  if (!tokenStorage.get()) {
    return setState({ status: 'anonymous', user: null });
  }

  sessionBootstrap ??= loadSession(bootstrapGeneration);
  return sessionBootstrap;
};

function revalidateProfile() {
  if (store.getState().status !== 'authenticated' || sessionBootstrap) return;
  sessionBootstrap = loadSession(bootstrapGeneration);
}

const login = async (credentials: LoginDto): Promise<void> => {
  try {
    const generation = bootstrapGeneration;
    await runSessionOperation(async () => {
      if (generation !== bootstrapGeneration || tokenStorage.hasToken())
        throw new ApiError('Сессия изменилась', { kind: 'aborted' });
      const response = await authLogin({
        body: credentials,
        client: sessionClient,
        throwOnError: true,
      });
      if (generation !== bootstrapGeneration)
        throw new ApiError('Сессия изменилась', { kind: 'aborted' });
      const { accessToken, user } = parseResponse(loginResponseSchema, response.data);
      tokenStorage.set(accessToken);
      cancelSessionBootstrap();
      authenticated(user);
    });
  } catch (error: unknown) {
    throw normalizeApiError(error);
  }
};

const logout = async (): Promise<void> => {
  const accessToken = tokenStorage.get();
  if (!accessToken) {
    clearSession('external');
    return;
  }
  clearSession('logout');

  try {
    await runSessionOperation(async () => {
      if (tokenStorage.hasToken()) return;
      await authLogout({
        client: sessionClient,
        headers: { Authorization: `Bearer ${accessToken}` },
        throwOnError: true,
      });
    });
  } catch {
    // Local logout has already completed.
  }
};

export const authSession = {
  ensureSession,
  revalidateProfile,
  revalidateAfterChange: () => {
    // An in-flight profile read can predate the committed access change.
    if (store.getState().status !== 'authenticated') return;
    if (sessionBootstrap) cancelSessionBootstrap();
    revalidateProfile();
  },
  setProfileChangedHandler(handler: () => void) {
    profileChanged = handler;
  },
  revoked(key: string) {
    const current = store.getState();
    if (current.status === 'authenticated' && current.scope.key === key) clearSession('logout');
  },
  expire: () => clearSession('expired'),
  login,
  logout,
  setInvalidatedHandler: (handler: typeof invalidatedHandler): void => {
    invalidatedHandler = handler;
  },
  subscribeToSessionEvents() {
    const unsubscribe = tokenStorage.subscribe(() => clearSession('external'), revalidateProfile);
    function onVisible() {
      if (!document.hidden) revalidateProfile();
    }
    let recentScope: string | undefined;
    let nextActivity = 0;
    function onActivity(event: Event) {
      const current = store.getState();
      if (!event.isTrusted || document.hidden || current.status !== 'authenticated') return;
      const now = Date.now();
      if (recentScope === current.scope.key && now < nextActivity) return;
      recentScope = current.scope.key;
      nextActivity = now + 30_000;
      // Only another foreground input may retry. Authentication failures go through apiClient.
      void authActivity({ client: apiClient, throwOnError: true }).catch((cause: unknown) => {
        const error = normalizeApiError(cause);
        if (recentScope !== current.scope.key) return;
        if (error.retryAfterSeconds) nextActivity = Date.now() + error.retryAfterSeconds * 1000;
        if (error.kind !== 'aborted' && error.status !== 401)
          console.warn('Session activity failed', error.toJSON());
      });
    }
    const inputs = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
    for (const name of inputs)
      document.addEventListener(name, onActivity, { passive: true, capture: true });
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubscribe();
      for (const name of inputs) document.removeEventListener(name, onActivity, true);
      document.removeEventListener('visibilitychange', onVisible);
    };
  },
};

export type AuthSession = typeof authSession;

export const useCurrentAccess = () =>
  useStore(store, (state) => (state.status === 'authenticated' ? state.access : null));

export function useProfileError() {
  return useStore(store, (state) =>
    state.status === 'authenticated' ? state.profileError : undefined,
  );
}

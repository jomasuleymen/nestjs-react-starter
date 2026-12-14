import {
  authGetMe,
  authLogin,
  authLogout,
  type AuthUserDto,
  type LoginDto,
} from '@starter/api-client';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { apiClient, normalizeApiError, sessionClient, tokenStorage } from '@api/http';

export type AuthState =
  | { status: 'bootstrapping'; user: null }
  | { status: 'anonymous'; user: null }
  | { status: 'authenticated'; user: AuthUserDto };

export type SessionInvalidationReason = 'expired' | 'external' | 'logout';

const store = createStore<AuthState>()(() => ({
  status: 'bootstrapping',
  user: null,
}));

let sessionBootstrap: Promise<AuthState> | null = null;
let bootstrapGeneration = 0;
let invalidatedHandler: (reason: SessionInvalidationReason) => void = () => undefined;
const sessionEventKey = 'starter:session-ended';

const setState = (state: AuthState): AuthState => {
  store.setState(state, true);
  return state;
};

const cancelSessionBootstrap = (): void => {
  bootstrapGeneration += 1;
  sessionBootstrap = null;
};

const clearSession = (reason: SessionInvalidationReason, broadcast: boolean): void => {
  const previousState = store.getState();
  if (previousState.status === 'anonymous') {
    return;
  }

  cancelSessionBootstrap();
  tokenStorage.clear();
  setState({ status: 'anonymous', user: null });

  if (broadcast && reason !== 'external') {
    try {
      localStorage.setItem(sessionEventKey, `${reason}:${Date.now()}`);
    } catch {
      // Cross-tab logout is best-effort when Web Storage is unavailable.
    }
  }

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

    const user = response.data;
    return setState({ status: 'authenticated', user });
  } catch (error: unknown) {
    if (!isCurrent()) {
      return store.getState();
    }

    const apiError = normalizeApiError(error);
    if (apiError.status === 401) {
      return setState({ status: 'anonymous', user: null });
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

const login = async (credentials: LoginDto): Promise<void> => {
  try {
    const response = await authLogin({
      body: credentials,
      client: sessionClient,
      throwOnError: true,
    });
    cancelSessionBootstrap();
    tokenStorage.set(response.data.accessToken);
    setState({ status: 'authenticated', user: response.data.user });
  } catch (error: unknown) {
    throw normalizeApiError(error);
  }
};

const logout = async (): Promise<void> => {
  const accessToken = tokenStorage.get();
  clearSession('logout', true);

  try {
    await authLogout({
      client: sessionClient,
      headers: accessToken === null ? undefined : { Authorization: `Bearer ${accessToken}` },
      throwOnError: true,
    });
  } catch {
    // Local logout has already completed.
  }
};

const subscribeToSessionEvents = (): (() => void) => {
  const handleStorage = (event: StorageEvent): void => {
    if (event.key === sessionEventKey) {
      clearSession('external', false);
    }
  };

  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
};

export const authSession = {
  ensureSession,
  getState: store.getState,
  invalidate: (reason: 'expired' | 'external'): void => clearSession(reason, reason !== 'external'),
  login,
  logout,
  setInvalidatedHandler: (handler: typeof invalidatedHandler): void => {
    invalidatedHandler = handler;
  },
  subscribeToSessionEvents,
};

export type AuthSession = typeof authSession;

export const useCurrentUser = (): AuthUserDto | null => useStore(store, (state) => state.user);

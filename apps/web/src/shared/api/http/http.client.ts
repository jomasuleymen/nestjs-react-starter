import { authRefresh, createClient } from '@starter/api-client';
import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { env } from '@shared/config/env';

import { ApiError, normalizeApiError } from './api.error';
import { accessToken, parseResponse } from './response.schema';
import { runSessionOperation } from './session.operations';
import { sameSession, tokenStorage } from './token.storage';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retryAfterRefresh?: boolean;
}

const transport = {
  baseURL: env.apiBaseUrl,
  timeout: 30_000,
  withCredentials: true,
};

// Login, refresh and logout must never trigger the protected client's retry.
export const sessionClient = createClient(transport);
const httpClient = axios.create(transport);
export const apiClient = createClient({ ...transport, axios: httpClient });

let refreshing: { token: string; promise: Promise<void> } | undefined;
let profileHandler = (): void => undefined;
export function setProfileHandler(handler: () => void) {
  profileHandler = handler;
}

let unauthorizedHandler: () => void = () => undefined;

export const setUnauthorizedHandler = (handler: () => void): void => {
  unauthorizedHandler = handler;
};

const expireSession = (token: string) => {
  if (tokenStorage.get() !== token) return;
  tokenStorage.clear();
  unauthorizedHandler();
};

const refreshAccessToken = async (previous: string): Promise<void> => {
  try {
    const { data } = await authRefresh({ client: sessionClient, throwOnError: true });
    if (tokenStorage.get() !== previous) return;
    const nextToken = parseResponse(accessToken, data.accessToken);
    if (!sameSession(previous, nextToken, true)) {
      expireSession(previous);
      return;
    }
    tokenStorage.set(nextToken);
    profileHandler();
  } catch (error) {
    const apiError = normalizeApiError(error);
    if (apiError.status === 401) expireSession(previous);
    throw apiError;
  }
};

const sessionChanged = () => new ApiError('Сессия изменилась', { kind: 'aborted' });

httpClient.interceptors.request.use((config: RetryableRequestConfig) => {
  const token = tokenStorage.get();
  if (!token) throw sessionChanged();
  if (config._retryAfterRefresh && config.headers.Authorization !== `Bearer ${token}`) {
    throw sessionChanged();
  }
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

httpClient.interceptors.response.use(
  (response) => {
    const header = response.config.headers.Authorization;
    const current = tokenStorage.get();
    if (!current || typeof header !== 'string' || !sameSession(header.slice(7), current)) {
      throw sessionChanged();
    }
    return response;
  },
  async (error: AxiosError) => {
    const request = error.config as RetryableRequestConfig | undefined;
    const header = request?.headers.Authorization;
    if (
      (error.response?.status === 403 || error.response?.status === 404) &&
      header === `Bearer ${tokenStorage.get()}`
    )
      profileHandler();
    if (error.response?.status !== 401 || !request || typeof header !== 'string') {
      throw normalizeApiError(error);
    }

    const sent = header.slice(7);
    if (request._retryAfterRefresh) {
      expireSession(sent);
      throw normalizeApiError(error);
    }

    const needsRefresh = tokenStorage.get() === sent;
    if (needsRefresh) {
      if (refreshing?.token !== sent) {
        const promise = runSessionOperation(async () => {
          if (tokenStorage.get() === sent) await refreshAccessToken(sent);
        }).finally(() => {
          if (refreshing?.token === sent) refreshing = undefined;
        });
        refreshing = { token: sent, promise };
      }
      await refreshing.promise;
    }

    // A later 401 can reuse a completed refresh, but never another login.
    const current = tokenStorage.get();
    if (!current || !sameSession(sent, current, needsRefresh)) throw normalizeApiError(error);

    request._retryAfterRefresh = true;
    request.headers.Authorization = `Bearer ${current}`;
    return httpClient.request(request);
  },
);

import { authRefresh, createClient } from '@starter/api-client';
import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { env } from '@shared/config/env';

import { normalizeApiError } from './apiError';
import { tokenStorage } from './tokenStorage';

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

let refreshPromise: Promise<string> | null = null;
let unauthorizedHandler: () => void = () => undefined;

export const setUnauthorizedHandler = (handler: () => void): void => {
  unauthorizedHandler = handler;
};

const refreshAccessToken = async (previousToken: string): Promise<string> => {
  try {
    const { data } = await authRefresh({ client: sessionClient, throwOnError: true });
    // A logout in another tab may have cleared the token during the request.
    if (tokenStorage.get() === previousToken) {
      tokenStorage.set(data.accessToken);
    }
    return data.accessToken;
  } catch (error) {
    const apiError = normalizeApiError(error);
    if (apiError.status === 401 && tokenStorage.get() === previousToken) {
      tokenStorage.clear();
      unauthorizedHandler();
    }
    throw apiError;
  } finally {
    refreshPromise = null;
  }
};

httpClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const request = error.config as RetryableRequestConfig | undefined;
  if (error.response?.status !== 401 || !request || request._retryAfterRefresh) {
    throw normalizeApiError(error);
  }

  const previousToken = tokenStorage.get();
  if (!previousToken || request.headers.Authorization !== `Bearer ${previousToken}`) {
    throw normalizeApiError(error);
  }

  refreshPromise ??= refreshAccessToken(previousToken);
  const token = await refreshPromise;
  if (tokenStorage.get() !== token) {
    throw normalizeApiError(error);
  }

  request._retryAfterRefresh = true;
  request.headers.Authorization = `Bearer ${token}`;
  try {
    return await httpClient.request(request);
  } catch (retryError: unknown) {
    const apiError = normalizeApiError(retryError);
    if (apiError.status === 401 && tokenStorage.get() === token) {
      tokenStorage.clear();
      unauthorizedHandler();
    }
    throw apiError;
  }
});

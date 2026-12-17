import axios from 'axios';
import { z } from 'zod/mini';

const validationIssue = z.object({ field: z.string(), message: z.string().check(z.minLength(1)) });
const optionalText = z.catch(z.optional(z.string()), undefined);
const errorBody = z.object({
  message: optionalText,
  errorCode: optionalText,
  requestId: optionalText,
  validationErrors: z.catch(z.array(validationIssue), []),
});

export type ApiErrorKind =
  'aborted' | 'authentication' | 'authorization' | 'http' | 'network' | 'unknown' | 'validation';

interface ApiErrorOptions {
  cause?: unknown;
  body?: z.infer<typeof errorBody>;
  details?: unknown;
  kind: ApiErrorKind;
  status?: number;
}

export class ApiError extends Error {
  readonly errorCode?: string;
  readonly requestId?: string;
  readonly validationErrors: readonly z.infer<typeof validationIssue>[];
  readonly details?: unknown;
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(message: string, options: ApiErrorOptions) {
    super(message, { cause: options.cause });
    this.name = 'ApiError';
    this.kind = options.kind;
    this.status = options.status;
    this.details = options.details;
    const { body } = options;
    this.errorCode = body?.errorCode;
    this.requestId = body?.requestId;
    this.validationErrors = options.kind === 'validation' ? (body?.validationErrors ?? []) : [];
  }

  static fromResponse(status: number, data: unknown, cause?: unknown): ApiError {
    const body = errorBody.safeParse(data).data;
    const validationFailed = status === 400 && body?.errorCode === 'VALIDATION_FAILED';
    const kind: ApiErrorKind =
      status === 401
        ? 'authentication'
        : status === 403
          ? 'authorization'
          : validationFailed || status === 422
            ? 'validation'
            : 'http';

    // Keep upstream diagnostics out of the UI. A short request ID is enough for support.
    const requestId = body?.requestId;
    const reference =
      requestId && /^[a-zA-Z0-9._:-]{1,100}$/.test(requestId) ? ' Код запроса: ' + requestId : '';
    const message =
      status >= 500
        ? 'Сервер не смог выполнить запрос.' + reference
        : body?.message?.trim() || 'Сервер не смог выполнить запрос.';

    return new ApiError(message, {
      kind,
      status,
      body,
      details: data,
      cause,
    });
  }
}

export const normalizeApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) {
    return error;
  }

  if (!axios.isAxiosError(error)) {
    return new ApiError('Произошла непредвиденная ошибка', {
      kind: 'unknown',
      cause: error,
    });
  }

  if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
    return new ApiError('Запрос отменён', {
      kind: 'aborted',
      cause: error,
    });
  }

  if (!error.response) {
    return new ApiError('Сервер недоступен. Проверьте подключение.', {
      kind: 'network',
      cause: error,
    });
  }

  return ApiError.fromResponse(error.response.status, error.response.data, error);
};

export const isApiError = (value: unknown): value is ApiError => value instanceof ApiError;

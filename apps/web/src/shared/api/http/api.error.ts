import axios from 'axios';
import { z } from 'zod';

const validationIssue = z.object({ field: z.string(), message: z.string().min(1) });
const optionalText = z.string().optional().catch(undefined);
const diagnosticId = z
  .string()
  .regex(/^[a-zA-Z0-9._:-]{1,100}$/)
  .optional()
  .catch(undefined);
const errorBody = z.object({
  message: optionalText,
  errorCode: diagnosticId,
  requestId: diagnosticId,
  validationErrors: z.array(validationIssue).catch([]),
});

export type ApiErrorKind =
  | 'timeout'
  | 'contract'
  | 'aborted'
  | 'authentication'
  | 'authorization'
  | 'http'
  | 'network'
  | 'unknown'
  | 'validation';

interface ApiErrorOptions {
  retryAfterSeconds?: number;
  body?: z.infer<typeof errorBody>;
  kind: ApiErrorKind;
  status?: number;
}

export class ApiError extends Error {
  readonly errorCode?: string;
  readonly requestId?: string;
  readonly validationErrors: readonly z.infer<typeof validationIssue>[];
  readonly retryAfterSeconds?: number;
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(message: string, options: ApiErrorOptions) {
    super(message);
    this.name = 'ApiError';
    this.kind = options.kind;
    this.status = options.status;
    this.retryAfterSeconds = options.retryAfterSeconds;
    const { body } = options;
    this.errorCode = body?.errorCode;
    this.requestId = body?.requestId;
    this.validationErrors = options.kind === 'validation' ? (body?.validationErrors ?? []) : [];
  }

  toJSON() {
    const { kind, status, errorCode, requestId } = this;
    return { kind, status, errorCode, requestId };
  }

  static fromResponse(status: number, data: unknown, retryAfterSeconds?: number): ApiError {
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
    const reference = requestId ? ' Код запроса: ' + requestId : '';
    let message = body?.message?.trim() || 'Сервер не смог выполнить запрос.';
    if (status >= 500) message = 'Сервер не смог выполнить запрос.' + reference;
    if (status === 409 || status === 412)
      message =
        body?.message?.trim() || 'Данные изменились. Обновите запись перед повторной отправкой.';
    if (status === 429)
      message = retryAfterSeconds
        ? `Слишком много запросов. Повторите через ${retryAfterSeconds} с.`
        : 'Слишком много запросов. Повторите позже.';

    return new ApiError(message, {
      kind,
      status,
      body,
      retryAfterSeconds,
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
    });
  }

  if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
    return new ApiError('Запрос отменён', {
      kind: 'aborted',
    });
  }

  if (
    error.code === 'ECONNABORTED' ||
    error.code === 'ETIMEDOUT' ||
    error.response?.status === 408
  ) {
    return new ApiError('Время ожидания истекло. Проверьте результат перед повторной отправкой.', {
      kind: 'timeout',
      status: error.response?.status,
    });
  }

  if (!error.response) {
    return new ApiError('Сервер недоступен. Проверьте подключение.', {
      kind: 'network',
    });
  }

  const { status, data, headers } = error.response;
  return ApiError.fromResponse(status, data, retryDelay(headers?.['retry-after']));
};

export const isApiError = (value: unknown): value is ApiError => value instanceof ApiError;

export function isTemporaryFailure(error: ApiError) {
  return error.kind === 'network' || error.kind === 'timeout' || (error.status ?? 0) >= 500;
}

export function canKeepQueryData(error: Error | null) {
  return !error || (isApiError(error) && isTemporaryFailure(error));
}

function retryDelay(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  const seconds = /^\d+$/.test(value)
    ? Number(value)
    : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined;
}

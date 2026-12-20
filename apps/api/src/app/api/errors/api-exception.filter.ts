import { RequestAudit } from '@common/http/request-audit';
import { ERROR_CODE, ErrorCode } from '@common/http/api-error-codes';
import {
  ExceptionResponseDto,
  ValidationErrorResponseDto,
} from '@common/http/exception-response.dto';
import { getRequestPath } from '@common/http/request-path';
import { Prisma } from '@generated/prisma/client';
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Logger } from 'nestjs-pino';

interface HttpExceptionBody {
  error?: string;
  errorCode?: ErrorCode;
  message?: string | string[];
  validationErrors?: ValidationErrorResponseDto[];
}

interface NormalizedException {
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  error: string;
  validationErrors?: ValidationErrorResponseDto[];
}

const HTTP_STATUS_ERROR_CODE: Partial<Record<HttpStatus, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ERROR_CODE.BAD_REQUEST,
  [HttpStatus.UNAUTHORIZED]: ERROR_CODE.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ERROR_CODE.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ERROR_CODE.NOT_FOUND,
  [HttpStatus.CONFLICT]: ERROR_CODE.CONFLICT,
  [HttpStatus.INTERNAL_SERVER_ERROR]: ERROR_CODE.INTERNAL_SERVER_ERROR,
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly logger: Logger,
    private readonly audit: RequestAudit,
  ) {}

  async catch(exception: unknown, host: ArgumentsHost): Promise<void> {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const normalized = this.normalizeException(exception);

    this.logException(exception, normalized, request);
    const route: unknown = request.route?.path;
    if (
      typeof route === 'string' &&
      (request.method !== 'GET' || [401, 403, 404, 429].includes(normalized.statusCode))
    ) {
      try {
        await this.audit.failure(request.method + ' ' + route, normalized.statusCode);
      } catch {
        this.logger.error(
          { requestId: getRequestId(request) },
          'Could not persist request failure',
        );
      }
    }

    const exceptionResponse: ExceptionResponseDto = {
      statusCode: normalized.statusCode,
      errorCode: normalized.errorCode,
      message: normalized.message,
      error: normalized.error,
      timestamp: new Date().toISOString(),
      path: getRequestPath(request.originalUrl),
      method: request.method,
      requestId: getRequestId(request),
      validationErrors: normalized.validationErrors,
    };

    response.status(normalized.statusCode).json(exceptionResponse);
  }

  private normalizeException(exception: unknown): NormalizedException {
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.normalizePrismaException(exception);
    }

    if (exception instanceof HttpException) {
      return this.normalizeHttpException(exception);
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: ERROR_CODE.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'Internal Server Error',
    };
  }

  private normalizeHttpException(exception: HttpException): NormalizedException {
    const statusCode = exception.getStatus();
    const response = exception.getResponse();

    if (typeof response === 'string') {
      return {
        statusCode,
        errorCode: this.getErrorCode(statusCode),
        message: response,
        error: exception.name,
      };
    }

    const body = response as HttpExceptionBody;
    const validationErrors = body.validationErrors;

    return {
      statusCode,
      errorCode:
        body.errorCode ??
        (validationErrors ? ERROR_CODE.VALIDATION_FAILED : this.getErrorCode(statusCode)),
      message: this.getHttpExceptionMessage(body.message, exception.message, validationErrors),
      error: body.error ?? exception.name,
      validationErrors,
    };
  }

  private normalizePrismaException(
    exception: Prisma.PrismaClientKnownRequestError,
  ): NormalizedException {
    if (exception.code === 'P2034') {
      return {
        statusCode: 409,
        errorCode: ERROR_CODE.CONFLICT,
        error: 'Conflict',
        message: 'Данные изменились. Повторите операцию.',
      };
    }
    if (exception.code === 'P2002') {
      const target = JSON.stringify(exception.meta ?? {});
      const field = ['login', 'email', 'employee_number', 'employeeNumber', 'key', 'name'].find(
        (key) => target.includes('"' + key + '"') || target.includes('_' + key + '_key'),
      );
      if (field)
        return {
          statusCode: 400,
          errorCode: ERROR_CODE.VALIDATION_FAILED,
          error: 'Bad Request',
          message: 'Validation failed',
          validationErrors: [
            {
              field: field === 'employee_number' ? 'employeeNumber' : field,
              message: 'Значение уже используется',
            },
          ],
        };
      return {
        statusCode: HttpStatus.CONFLICT,
        errorCode: ERROR_CODE.RESOURCE_ALREADY_EXISTS,
        message: 'Resource already exists',
        error: 'Conflict',
      };
    }

    if (exception.code === 'P2025') {
      return {
        statusCode: HttpStatus.NOT_FOUND,
        errorCode: ERROR_CODE.RESOURCE_NOT_FOUND,
        message: 'Resource not found',
        error: 'Not Found',
      };
    }

    if (exception.code === 'P2003') {
      return {
        statusCode: HttpStatus.CONFLICT,
        errorCode: ERROR_CODE.RELATED_RESOURCE_CONFLICT,
        message: 'Related resource constraint failed',
        error: 'Conflict',
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: ERROR_CODE.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'Internal Server Error',
    };
  }

  private getErrorCode(statusCode: number): ErrorCode {
    return HTTP_STATUS_ERROR_CODE[statusCode as HttpStatus] ?? ERROR_CODE.INTERNAL_SERVER_ERROR;
  }

  private getHttpExceptionMessage(
    message: HttpExceptionBody['message'],
    fallback: string,
    validationErrors?: ValidationErrorResponseDto[],
  ): string {
    if (validationErrors) {
      return 'Validation failed';
    }

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    return message ?? fallback;
  }

  private logException(
    exception: unknown,
    normalized: NormalizedException,
    request: Request,
  ): void {
    const payload = {
      exception: exception instanceof Error ? exception.name : 'Unknown',
      stack:
        exception instanceof Error && normalized.statusCode >= 500
          ? exception.stack
              ?.split('\n')
              .filter((line) => line.trimStart().startsWith('at '))
              .join('\n')
          : undefined,
      statusCode: normalized.statusCode,
      errorCode: normalized.errorCode,
      method: request.method,
      path: getRequestPath(request.originalUrl),
      requestId: getRequestId(request),
    };

    if (normalized.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(payload, 'Request failed');

      return;
    }

    if (
      normalized.statusCode === HttpStatus.CONFLICT ||
      normalized.statusCode === HttpStatus.TOO_MANY_REQUESTS
    ) {
      this.logger.warn(payload, 'Request rejected');

      return;
    }

    this.logger.debug(payload, 'Request rejected');
  }
}

function getRequestId(request: Request): string | undefined {
  // oxlint-disable-next-line typescript/no-base-to-string -- Preserve Pino request ID normalization.
  return request.id === undefined ? undefined : String(request.id);
}

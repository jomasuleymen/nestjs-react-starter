import { ERROR_CODE } from '@common/http/api-error-codes';
import { AUTH_COOKIE } from '@common/http/auth-cookie';
import { EnvConfigService } from '@infra/config/config.service';
import {
  BadRequestException,
  INestApplication,
  StandardSchemaValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

export const API_PREFIX = 'api';

export const setupApiRouting = (app: NestExpressApplication): void => {
  app.setGlobalPrefix(API_PREFIX);
  app.enableVersioning({
    type: VersioningType.MEDIA_TYPE,
    key: 'v=',
  });
};

const setupValidation = (app: NestExpressApplication): void => {
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) =>
        new BadRequestException({
          errorCode: ERROR_CODE.VALIDATION_FAILED,
          message: 'Ошибка валидации',
          validationErrors: issues.flatMap((issue) => {
            if ('keys' in issue && Array.isArray(issue.keys)) {
              return issue.keys.map((field: string) => ({ field, message: 'Поле не разрешено' }));
            }
            const field =
              issue.path?.map((part) => (typeof part === 'object' ? part.key : part)).join('.') ??
              '';
            return [{ field, message: issue.message }];
          }),
        }),
    }),
  );
};

const setupHttpMiddleware = (app: NestExpressApplication): void => {
  const limit = app.get(EnvConfigService).http.bodyLimitBytes;
  app.set('query parser', 'extended');
  app.use(cookieParser());
  app.useBodyParser('json', { limit });
  app.useBodyParser('urlencoded', { limit, extended: true });
  app.use(compression());
};

const setupSecurity = (app: NestExpressApplication): void => {
  const config = app.get(EnvConfigService);

  app.use(helmet());

  if (config.http.corsEnabled) {
    app.enableCors({
      origin: [...config.http.corsOrigins],
      credentials: true,
    });
  }
};

export const createOpenApiDocument = (app: INestApplication): OpenAPIObject => {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Starter API')
    .setDescription('Internal CRM, access management and personal files')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      'bearer',
    )
    .addCookieAuth(AUTH_COOKIE.RefreshToken)
    .addSecurityRequirements('bearer')
    .setVersion('1.0')
    .build();

  return SwaggerModule.createDocument(app, swaggerConfig, {
    operationIdFactory: (controllerKey, methodKey) =>
      `${controllerKey.replaceAll('Controller', '')}__${methodKey}`,
  });
};

const setupSwagger = (app: INestApplication): void => {
  const config = app.get(EnvConfigService);

  if (!config.http.swaggerEnabled) {
    return;
  }

  SwaggerModule.setup('swagger', app, createOpenApiDocument(app), {
    swaggerOptions: {
      persistAuthorization: true,
      defaultModelsExpandDepth: 2,
      defaultModelExpandDepth: 2,
    },
    jsonDocumentUrl: '/swagger/json',
    yamlDocumentUrl: '/swagger/yaml',
  });
};

export const setupApi = (app: NestExpressApplication): void => {
  setupApiRouting(app);
  setupValidation(app);
  setupHttpMiddleware(app);
  setupSecurity(app);
  setupSwagger(app);
};

import { ERROR_CODE } from '@common/http/api-error-codes';
import { EnvConfigService } from '@infra/config/config.service';
import { AUTH_COOKIE } from '@modules/auth/auth.constants';
import {
  BadRequestException,
  INestApplication,
  StandardSchemaValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import bodyParser from 'body-parser';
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
  app.set('query parser', 'extended');
  app.use(cookieParser());
  app.use(bodyParser.json({ limit: '5mb' }));
  app.use(bodyParser.urlencoded({ limit: '5mb', extended: true }));
  app.use(compression());
};

const setupSecurity = (app: NestExpressApplication): void => {
  const config = app.get(EnvConfigService);

  app.use(helmet());

  if (config.getCorsEnabled()) {
    app.enableCors({
      origin: config.getCorsOrigins() ?? false,
      credentials: true,
    });
  }
};

export const createOpenApiDocument = (app: INestApplication): OpenAPIObject => {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Starter API')
    .setDescription('Authentication and file storage API')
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

  if (!config.getSwaggerEnabled()) {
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

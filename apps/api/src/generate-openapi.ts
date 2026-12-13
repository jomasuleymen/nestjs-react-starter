import { ApiModule } from '@app/api/api.module';
import { createOpenApiDocument } from '@app/api/api.setup';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as fs from 'fs';

async function generateOpenApi() {
  const app = await NestFactory.create(ApiModule, { logger: false });
  
  const document = createOpenApiDocument(app)
  fs.writeFileSync('./openapi.json', JSON.stringify(document, null, 2));

    await app.close();
  }

  generateOpenApi();

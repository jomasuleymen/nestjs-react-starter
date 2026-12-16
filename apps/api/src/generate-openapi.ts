import { API_PREFIX, createOpenApiDocument, setupApiRouting } from '@app/api/api.setup';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject } from '@nestjs/swagger';
import { rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ApiModule } from './app/api/api.module';

const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const;

function validateDocument(document: OpenAPIObject): void {
  const ids = new Set<string>();
  for (const [path, item] of Object.entries(document.paths)) {
    if (path !== `/${API_PREFIX}` && !path.startsWith(`/${API_PREFIX}/`)) {
      throw new Error(`Missing API prefix on ${path}`);
    }
    for (const method of methods) {
      const operation = item[method];
      if (!operation) continue;

      const id = operation.operationId;
      if (!id?.trim()) throw new Error(`Missing operationId for ${method} ${path}`);
      if (ids.has(id)) throw new Error(`Duplicate operationId ${id} for ${method} ${path}`);
      ids.add(id);
    }
  }
  if (!ids.size) throw new Error('OpenAPI document has no operations');
}

async function generateOpenApi(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(ApiModule, {
    preview: true,
    logger: false,
    abortOnError: false,
  });
  let document: OpenAPIObject;
  try {
    setupApiRouting(app);
    document = createOpenApiDocument(app);
    validateDocument(document);
  } finally {
    await app.close();
  }

  const output = resolve(__dirname, '../openapi.json');
  const temporary = `${output}.${process.pid}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(document, null, 2)}\n`);
    await rename(temporary, output);
  } finally {
    await rm(temporary, { force: true });
  }
}

generateOpenApi().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

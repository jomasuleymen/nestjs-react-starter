import { defineConfig } from '@hey-api/openapi-ts';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  input:
    process.env.OPENAPI_INPUT ??
    fileURLToPath(new URL('../../apps/api/.generated/openapi.json', import.meta.url)),
  output: {
    clean: true,
    path: 'src/generated',
  },
  plugins: [
    {
      name: '@hey-api/typescript',
      enums: 'typescript',
    },
    '@hey-api/client-axios',
    '@hey-api/sdk',
  ],
});

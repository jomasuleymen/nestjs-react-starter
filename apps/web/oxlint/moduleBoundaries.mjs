import { dirname, relative, resolve, sep } from 'node:path';

const modulesDir = resolve(import.meta.dirname, '../src/modules');

function create(context) {
  const directory = dirname(context.filename);
  const [domain] = relative(modulesDir, directory).split(sep);
  const root = resolve(modulesDir, domain);

  function check({ source, type }) {
    const template = source?.type === 'TemplateLiteral';
    const path = template ? source.quasis[0].value.cooked : source?.value;
    if (typeof path !== 'string') return;

    if (path.startsWith('.')) {
      const target = resolve(directory, path);
      if (target === root || target.startsWith(root + sep)) return;
    } else {
      // no-restricted-imports already checks ordinary alias imports.
      if (!template && type !== 'TSImportType') return;
      if (!path.startsWith('@modules/')) return;
    }

    context.report({
      node: source,
      message: 'Keep relative imports inside the module. Compose domains in routes or app.',
    });
  }

  return {
    ImportDeclaration: check,
    ExportNamedDeclaration: check,
    ExportAllDeclaration: check,
    ImportExpression: check,
    TSImportType: check,
  };
}

export default {
  meta: { name: 'web' },
  rules: { 'module-boundaries': { create } },
};

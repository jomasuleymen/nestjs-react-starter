import { dirname, relative, resolve, sep } from 'node:path';

const src = resolve(import.meta.dirname, '../src');
const aliases = { '@app': 'app', '@routes': 'routes', '@modules': 'modules', '@shared': 'shared' };

function create(context) {
  const directory = dirname(context.filename);
  const [layer, domain] = relative(src, directory).split(sep);
  const inModule = layer === 'modules';
  const inApp = !layer || layer === 'app';
  const composer = inApp || layer === 'routes';
  const moduleRoot = inModule && domain ? resolve(src, layer, domain) : undefined;

  function check(node) {
    const { source } = node;
    const template = source?.type === 'TemplateLiteral';
    const path = template ? source.quasis[0].value.cooked : source?.value;
    if (typeof path !== 'string') return;
    const report = (message) => context.report({ node: source, message });

    if (
      node.type === 'ExportAllDeclaration' &&
      moduleRoot === directory &&
      /^index\.tsx?$/.test(relative(directory, context.filename))
    ) {
      return report('Name the public exports of a module explicitly.');
    }

    if (path.startsWith('@starter/')) {
      if (
        composer ||
        /^@starter\/(api|web)(\/|$)/.test(path) ||
        path.startsWith('@starter/api-client/')
      ) {
        report(
          'Use public workspace packages in modules or shared. Keep applications independent.',
        );
      }
      return;
    }

    const [prefix, ...rest] = path.split('/');
    const local = path.startsWith('.');
    if (!local && !Object.hasOwn(aliases, prefix)) return;
    const target = local ? resolve(directory, path) : resolve(src, aliases[prefix], ...rest);
    const [destination] = relative(src, target).split(sep);

    if (destination === '..') return report('Use a workspace package to share code across apps.');

    if (inModule && local) {
      if (!moduleRoot || !target.startsWith(moduleRoot + sep)) {
        return report('Keep relative imports inside the module. Use aliases for shared code.');
      }
      if (/^index(?:\.[jt]sx?)?$/.test(relative(moduleRoot, target))) {
        return report('Import the local implementation directly inside a module.');
      }
      return;
    }

    if (destination === 'modules') {
      const page = layer === 'routes' && /^@modules\/[\w-]+\/pages\/\w+Page$/.test(path);
      if (!page && (!composer || !/^@modules\/[\w-]+$/.test(path))) {
        report('Use @modules/<domain>. Routes may also import individual pages.');
      }
      return;
    }

    if (destination === 'shared' || destination === 'assets' || destination === layer) return;
    if (inApp && ['app', 'routes', 'routeTree.gen', 'routeTree.gen.ts'].includes(destination))
      return;
    report('Follow the app → routes → modules → shared dependency direction.');
  }

  return {
    // Query filters accept partial tuples, even prefixes that omit session scope.
    Property(node) {
      const name = node.key.name ?? node.key.value;
      if (
        (name === 'queryKey' || name === 'mutationKey') &&
        node.value.type === 'ArrayExpression'
      ) {
        context.report({
          node: node.value,
          message: 'Use a domain key factory instead of an inline cache key.',
        });
      }
    },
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

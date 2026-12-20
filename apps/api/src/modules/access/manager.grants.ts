import type { EffectiveActions } from '@starter/access';

export const MANAGER_GRANTS = {
  'workspace.view': 'ALLOW',
  'files.view': 'ALLOW',
  'files.upload': 'ALLOW',
  'files.download': 'ALLOW',
  'files.delete': 'ALLOW',
  'customers.create': 'ALLOW',
  'customers.view': 'OWN',
  'customers.update': 'OWN',
  'customers.archive': 'OWN',
  'customers.restore': 'OWN',
  'customers.statistics': 'OWN',
} satisfies EffectiveActions;

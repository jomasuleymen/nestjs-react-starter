import type { ActionLabels, EventLabels } from './labels.types';

export const auditEventLabels = {
  'audit.export': 'Экспорт журнала',
} satisfies EventLabels<'audit'>;

export const auditActionLabels = {
  'audit.view': 'Просмотр журнала',
  'audit.export': 'Экспорт журнала',
} satisfies ActionLabels<'audit'>;

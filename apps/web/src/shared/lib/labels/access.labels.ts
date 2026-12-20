import type { EventLabels } from './labels.types';

export const accessEventLabels = {
  'roles.create': 'Создание роли',
  'roles.update': 'Изменение роли',
  'roles.delete': 'Удаление роли',
  'permissions.create': 'Создание разрешения',
  'permissions.update': 'Изменение разрешения',
  'permissions.delete': 'Удаление разрешения',
} satisfies EventLabels<'roles' | 'permissions'>;

import type { EventLabels } from './labels.types';

export const userEventLabels = {
  'user.bootstrap': 'Создан первый администратор',
  'users.create': 'Создание сотрудника',
  'users.update': 'Изменение профиля сотрудника',
  'users.status': 'Смена статуса сотрудника',
} satisfies Partial<EventLabels<'users'>> & { 'user.bootstrap': string };

export const userAccessEventLabels = {
  'users.roles': 'Изменение ролей сотрудника',
  'users.override': 'Изменение индивидуального права',
} satisfies Omit<EventLabels<'users'>, keyof typeof userEventLabels>;

export const userChangeLabels = {
  firstName: 'Имя',
  lastName: 'Фамилия',
  middleName: 'Отчество',
  login: 'Логин',
  employeeNumber: 'Табельный номер',
  ACTIVE: 'Активен',
  PENDING: 'Ожидает активации',
  BLOCKED: 'Заблокирован',
  DEACTIVATED: 'Деактивирован',
};

import type { AuditEventKey } from '@starter/audit-events';

export const eventLabels = {
  'user.bootstrap': 'Создан первый администратор',
  'users.create': 'Создание сотрудника',
  'users.update': 'Изменение профиля сотрудника',
  'users.status': 'Смена статуса сотрудника',
  'credential.issued': 'Выдача одноразовой ссылки',
  'user.activated': 'Активация аккаунта',
  'password.reset': 'Сброс пароля',
  'auth.login': 'Вход в систему',
  'auth.logout': 'Выход из системы',
  'session.revoked': 'Завершение сеанса',
  'users.roles': 'Изменение ролей сотрудника',
  'users.override': 'Изменение индивидуального права',
  'customers.create': 'Создание клиента',
  'customers.update': 'Изменение данных клиента',
  'customers.archive': 'Архивация клиента',
  'customers.restore': 'Возврат клиента из архива',
  'customers.assign': 'Смена ответственного',
  'customers.delete': 'Удаление клиента',
  'files.upload_expired': 'Срок загрузки истёк',
  'files.storage_deleted': 'Удаление файла из хранилища',
  'files.upload_link_issued': 'Выдача ссылки для загрузки',
  'files.upload_completed': 'Завершение загрузки файла',
  'files.download_link_issued': 'Выдача ссылки для скачивания',
  'files.delete_requested': 'Запрос удаления файла',
  'roles.create': 'Создание роли',
  'roles.update': 'Изменение роли',
  'roles.delete': 'Удаление роли',
  'permissions.create': 'Создание разрешения',
  'permissions.update': 'Изменение разрешения',
  'permissions.delete': 'Удаление разрешения',
  'audit.export': 'Экспорт журнала',
} satisfies Record<AuditEventKey, string>;

export function eventLabel(action: string) {
  return Object.hasOwn(eventLabels, action)
    ? eventLabels[action as keyof typeof eventLabels]
    : action;
}

const values: Record<string, string> = {
  name: 'Имя',
  email: 'Почта',
  company: 'Компания',
  phone: 'Телефон',
  notes: 'Заметка',
  active: 'Активный',
  lead: 'Потенциальный',
  archived: 'В архиве',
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

function label(value: string) {
  return Object.hasOwn(values, value) ? values[value] : undefined;
}

export function changeSummary(value: string) {
  try {
    const changes: unknown = JSON.parse(value);
    if (!changes || typeof changes !== 'object') return null;
    if ('fields' in changes && Array.isArray(changes.fields))
      return changes.fields
        .map((item: unknown) => (typeof item === 'string' ? label(item) : undefined))
        .filter(Boolean)
        .join(', ');
    if ('status' in changes && typeof changes.status === 'string') return label(changes.status);
    if (
      'from' in changes &&
      'to' in changes &&
      typeof changes.from === 'string' &&
      typeof changes.to === 'string'
    )
      return [label(changes.from), label(changes.to)].filter(Boolean).join(' → ');
  } catch {
    return value;
  }
  return null;
}

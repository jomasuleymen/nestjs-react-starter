import type { HistoryPageDto } from '@starter/api-client';
import { Pagination } from './Pagination';

const labels: Record<string, string> = {
  'user.bootstrap': 'Создан первый администратор',
  'users.create': 'Создан сотрудник',
  'users.update': 'Профиль обновлён',
  'users.status': 'Статус изменён',
  'credential.issued': 'Выдана одноразовая ссылка',
  'user.activated': 'Аккаунт активирован',
  'password.reset': 'Изменён пароль',
  'auth.login': 'Вход в систему',
  'auth.logout': 'Выход из системы',
  'session.revoked': 'Сеанс завершён',
  'users.roles': 'Изменены роли',
  'users.override': 'Изменено индивидуальное право',
  'customers.create': 'Карточка создана',
  'customers.update': 'Данные обновлены',
  'customers.archive': 'Клиент архивирован',
  'customers.restore': 'Клиент восстановлен',
  'customers.assign': 'Ответственный изменён',
  'customers.delete': 'Карточка удалена',
};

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

function changeSummary(value: string) {
  try {
    const changes: unknown = JSON.parse(value);
    if (!changes || typeof changes !== 'object') return null;
    if ('fields' in changes && Array.isArray(changes.fields))
      return changes.fields
        .map((item: unknown) => (typeof item === 'string' ? values[item] : undefined))
        .filter(Boolean)
        .join(', ');
    if ('status' in changes && typeof changes.status === 'string') return values[changes.status];
    if (
      'from' in changes &&
      'to' in changes &&
      typeof changes.from === 'string' &&
      typeof changes.to === 'string'
    )
      return [values[changes.from], values[changes.to]].filter(Boolean).join(' → ');
  } catch {
    return value;
  }
  return null;
}

interface HistoryProps {
  data: HistoryPageDto;
  page: number;
  size: number;
  onPage: (page: number) => void;
}

export function History({ data, page, size, onPage }: HistoryProps) {
  return (
    <>
      {!data.items.length && (
        <p className="px-5 pb-5 text-sm text-muted-foreground">Событий пока нет.</p>
      )}
      {data.items.map((event) => (
        <div key={event.id} className="space-y-1 border-t px-5 py-4 text-sm wrap-anywhere">
          <p className="font-medium">{labels[event.action] ?? event.action}</p>
          <p className="text-muted-foreground">
            {new Date(event.createdAt).toLocaleString('ru-RU')} · {event.actor || 'Система'}
          </p>
          {event.changes && event.action !== 'customers.assign' && (
            <p>{changeSummary(event.changes)}</p>
          )}
        </div>
      ))}
      <Pagination page={page} size={size} total={data.total} onPage={onPage} />
    </>
  );
}

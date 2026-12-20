import type { ActionLabels, EventLabels } from './labels.types';

export const customerEventLabels = {
  'customers.create': 'Создание клиента',
  'customers.update': 'Изменение данных клиента',
  'customers.archive': 'Архивация клиента',
  'customers.restore': 'Возврат клиента из архива',
  'customers.assign': 'Смена ответственного',
  'customers.delete': 'Удаление клиента',
} satisfies EventLabels<'customers'>;

export const customerChangeLabels = {
  name: 'Имя',
  email: 'Почта',
  company: 'Компания',
  phone: 'Телефон',
  notes: 'Заметка',
  active: 'Активный',
  lead: 'Потенциальный',
  archived: 'В архиве',
};

export const customerActionLabels = {
  'customers.create': 'Создание клиентов',
  'customers.view': 'Просмотр клиентов',
  'customers.update': 'Изменение клиентов',
  'customers.archive': 'Архивация клиентов',
  'customers.restore': 'Возврат клиентов из архива',
  'customers.statistics': 'Статистика клиентов',
  'customers.assign': 'Назначение ответственных',
  'customers.delete': 'Удаление клиентов',
  'customers.history.view': 'История клиентов',
} satisfies ActionLabels<'customers'>;

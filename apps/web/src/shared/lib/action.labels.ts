import type { Action } from '@api/http';

export const actionLabels = {
  'workspace.view': 'Обзор рабочего пространства',
  'files.view': 'Просмотр файлов',
  'files.upload': 'Загрузка файлов',
  'files.download': 'Скачивание файлов',
  'files.delete': 'Удаление файлов',
  'customers.create': 'Создание клиентов',
  'customers.view': 'Просмотр клиентов',
  'customers.update': 'Изменение клиентов',
  'customers.archive': 'Архивация клиентов',
  'customers.restore': 'Возврат клиентов из архива',
  'customers.statistics': 'Статистика клиентов',
  'customers.assign': 'Назначение ответственных',
  'customers.delete': 'Удаление клиентов',
  'customers.history.view': 'История клиентов',
  'audit.view': 'Просмотр журнала',
  'audit.export': 'Экспорт журнала',
} satisfies Record<Action, string>;

export const levelLabels = {
  ALLOW: 'Разрешено',
  OWN: 'Свои клиенты',
  ALL: 'Все клиенты',
  DENY: 'Запрещено',
  INHERIT: 'По ролям',
};

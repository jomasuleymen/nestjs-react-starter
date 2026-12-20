import type { ActionLabels, EventLabels } from './labels.types';

export const fileEventLabels = {
  'files.upload_expired': 'Срок загрузки истёк',
  'files.storage_deleted': 'Удаление файла из хранилища',
  'files.upload_link_issued': 'Выдача ссылки для загрузки',
  'files.upload_completed': 'Завершение загрузки файла',
  'files.download_link_issued': 'Выдача ссылки для скачивания',
  'files.delete_requested': 'Запрос удаления файла',
} satisfies EventLabels<'files'>;

export const fileActionLabels = {
  'files.view': 'Просмотр файлов',
  'files.upload': 'Загрузка файлов',
  'files.download': 'Скачивание файлов',
  'files.delete': 'Удаление файлов',
} satisfies ActionLabels<'files'>;

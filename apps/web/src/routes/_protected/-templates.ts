import { FolderUp, PanelLeft, ShieldCheck, Users } from 'lucide-react';

import { canAccess, type AuthUser } from '@modules/auth';
import type { WorkspaceTemplate } from '@modules/workspace';

import { pageAccess } from './-access';

const templates = [
  {
    to: '/customers',
    title: 'Клиенты',
    description: 'База клиентов с поиском, карточками, формой и групповыми действиями.',
    icon: Users,
  },
  {
    to: '/permissions',
    title: 'Permissions',
    description: 'Проверка ролей и прав для маршрутов и отдельных элементов интерфейса.',
    icon: ShieldCheck,
  },
  {
    to: '/files',
    title: 'Файлы',
    description: 'Загрузка нескольких файлов с прогрессом и отменой, скачивание и удаление.',
    icon: FolderUp,
  },
  {
    to: '/sidebar',
    title: 'Боковое меню',
    description: 'Сворачиваемая навигация с активным разделом и выдвижной панелью на телефоне.',
    icon: PanelLeft,
  },
] as const;

export function getVisibleTemplates(user: AuthUser): WorkspaceTemplate[] {
  return templates.filter(({ to }) => canAccess(user, pageAccess[to]));
}

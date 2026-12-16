import { FolderUp, PanelLeft, ShieldCheck, Users } from 'lucide-react';

import { ACCESS_RULES, canAccess, type AuthUser } from '@modules/auth';
import type { WorkspaceTemplate } from '@modules/workspace';

const templates = [
  {
    to: '/customers',
    title: 'Клиенты',
    description: 'База клиентов с поиском, карточками, формой и групповыми действиями.',
    icon: Users,
    access: ACCESS_RULES.CUSTOMERS,
  },
  {
    to: '/permissions',
    title: 'Permissions',
    description: 'Проверка ролей и прав для маршрутов и отдельных элементов интерфейса.',
    icon: ShieldCheck,
    access: ACCESS_RULES.WORKSPACE,
  },
  {
    to: '/files',
    title: 'Файлы',
    description: 'Загрузка нескольких файлов с прогрессом и отменой, скачивание и удаление.',
    icon: FolderUp,
    access: ACCESS_RULES.FILES,
  },
  {
    to: '/sidebar',
    title: 'Боковое меню',
    description: 'Сворачиваемая навигация с активным разделом и выдвижной панелью на телефоне.',
    icon: PanelLeft,
    access: ACCESS_RULES.WORKSPACE,
  },
] as const;

export function getVisibleTemplates(user: AuthUser): WorkspaceTemplate[] {
  return templates.filter(({ access }) => canAccess(user, access));
}

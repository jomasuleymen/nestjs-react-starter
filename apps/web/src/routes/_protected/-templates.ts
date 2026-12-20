import { CircleUserRound, FolderOpen, ShieldCheck, Users } from 'lucide-react';
import { canAccess, type AuthUser } from '@modules/auth';
import type { WorkspaceTemplate } from '@modules/workspace';
import { pageAccess } from './-access';

const templates = [
  {
    to: '/customers',
    title: 'Клиенты',
    description: 'Контакты, компании и статусы клиентов',
    icon: Users,
  },
  {
    to: '/files',
    title: 'Файлы',
    description: 'Загрузить, скачать или удалить файл',
    icon: FolderOpen,
  },
  {
    to: '/permissions',
    title: 'Права доступа',
    description: 'Ваша роль и доступные действия',
    icon: ShieldCheck,
  },
  {
    to: '/sidebar',
    title: 'Профиль',
    description: 'Данные аккаунта и боковое меню',
    icon: CircleUserRound,
  },
] as const;

export function getVisibleTemplates(user: AuthUser): WorkspaceTemplate[] {
  return templates.filter(({ to }) => canAccess(user, pageAccess[to]));
}

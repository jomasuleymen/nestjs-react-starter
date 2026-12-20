import {
  ScrollText,
  KeyRound,
  Shield,
  ContactRound,
  CircleUserRound,
  FolderOpen,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { Access } from '@api/http';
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
    to: '/audit-logs',
    title: 'Журнал событий',
    description: 'Действия сотрудников и события безопасности',
    icon: ScrollText,
  },
  {
    to: '/admin/users',
    title: 'Сотрудники',
    description: 'Управление учётными записями и доступом',
    icon: ContactRound,
  },
  {
    to: '/admin/roles',
    title: 'Роли',
    description: 'Наборы разрешений для сотрудников',
    icon: Shield,
  },
  {
    to: '/admin/permissions',
    title: 'Разрешения',
    description: 'Доступные действия и их область',
    icon: KeyRound,
  },
  {
    to: '/permissions',
    title: 'Доступ и сеансы',
    description: 'Ваши роли, действия и активные сеансы',
    icon: ShieldCheck,
  },
  {
    to: '/sidebar',
    title: 'Профиль',
    description: 'Данные аккаунта и боковое меню',
    icon: CircleUserRound,
  },
] as const;

export function getVisibleTemplates(access: Access): WorkspaceTemplate[] {
  return templates.filter(({ to }) => pageAccess[to](access));
}

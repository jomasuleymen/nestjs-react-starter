import { UserStatus } from '@starter/api-client';
import { z } from 'zod';

export const userDefaults = {
  q: '',
  sort: 'createdAt',
  order: 'desc',
  page: 1,
  size: 10,
} as const;

export const userSearch = z.object({
  q: z.string().trim().max(100).catch(userDefaults.q),
  sort: z.enum(['createdAt', 'login', 'name']).catch(userDefaults.sort),
  order: z.enum(['asc', 'desc']).catch(userDefaults.order),
  page: z.int().positive().max(1_000_000).catch(userDefaults.page),
  size: z.literal([10, 20, 50]).catch(userDefaults.size),
  roleId: z.uuid().optional().catch(undefined),
  status: z.enum(UserStatus).optional().catch(undefined),
});

export type UserSearch = z.infer<typeof userSearch>;
export const tabs = {
  profile: 'Профиль',
  access: 'Доступ',
  sessions: 'Сеансы',
  history: 'История',
};
export const tabSearch = z.object({
  tab: z.enum(['profile', 'access', 'sessions', 'history']).catch('profile'),
});

export const statusLabels = {
  ACTIVE: 'Активен',
  PENDING: 'Ожидает активации',
  BLOCKED: 'Заблокирован',
  DEACTIVATED: 'Деактивирован',
} satisfies Record<UserStatus, string>;

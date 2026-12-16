import { Check, LockKeyhole, ShieldCheck } from 'lucide-react';

import { PageLayout } from '@shared/components/PageLayout';

import { PermissionGuard } from '../components/PermissionGuard';
import { useCurrentUser } from '../model/auth.store';
import {
  ACCESS_RULES,
  PERMISSIONS,
  roleLabels,
  rolePermissions,
  type Permission,
} from '../model/auth.permissions';

const labels = {
  [PERMISSIONS.CUSTOMERS_VIEW]: 'Работа с клиентами (демо)',
  [PERMISSIONS.WORKSPACE_VIEW]: 'Просмотр Workspace',
  [PERMISSIONS.FILES_VIEW]: 'Работа с файлами',
} satisfies Record<Permission, string>;

export function PermissionsPage() {
  const user = useCurrentUser();
  if (!user) return null;

  return (
    <PageLayout title="Permissions" description="Ваша роль и доступные разделы приложения.">
      <div className="grid gap-5 sm:grid-cols-2">
        <section className="rounded-2xl border p-6">
          <h2 className="flex items-center gap-3 text-lg font-semibold">
            <ShieldCheck className="text-primary" aria-hidden="true" />
            {roleLabels[user.role]}
          </h2>
          <ul className="mt-5 space-y-3">
            {rolePermissions[user.role].map((permission) => (
              <li key={permission} className="flex items-center gap-2 text-sm">
                <Check className="size-4 text-primary" aria-hidden="true" />
                {labels[permission]}
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-muted p-6">
          <h2 className="flex items-center gap-3 text-lg font-semibold">
            <LockKeyhole className="text-primary" aria-hidden="true" />
            Администрирование
          </h2>
          <PermissionGuard
            access={ACCESS_RULES.ADMIN_ONLY}
            fallback={
              <p className="mt-5 text-sm text-muted-foreground">Доступно только администраторам</p>
            }
          >
            <p className="mt-5 text-sm">У вас есть права администратора</p>
          </PermissionGuard>
        </section>
      </div>
    </PageLayout>
  );
}

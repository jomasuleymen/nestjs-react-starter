import { Sessions } from '../features/sessions/Sessions';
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
  [PERMISSIONS.CUSTOMERS_VIEW]: 'Просмотр и изменение клиентов (демо)',
  [PERMISSIONS.WORKSPACE_VIEW]: 'Обзор рабочего пространства',
  [PERMISSIONS.FILES_VIEW]: 'Работа с файлами',
} satisfies Record<Permission, string>;

export function PermissionsPage({ scope }: { scope: string }) {
  const user = useCurrentUser();
  if (!user) return null;
  return (
    <PageLayout title="Права доступа">
      <section className="panel overflow-clip">
        <div className="flex items-center gap-4 border-b bg-sidebar p-5 sm:p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
            <ShieldCheck className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{user.login}</p>
            <h2 className="text-xl font-semibold tracking-tight">{roleLabels[user.role]}</h2>
          </div>
        </div>
        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
          <section>
            <h3 className="mb-3 font-semibold">Разрешения</h3>
            <ul className="divide-y">
              {rolePermissions[user.role].map((permission) => (
                <li key={permission} className="flex items-center gap-3 py-3 text-sm">
                  <Check className="size-4 shrink-0 text-primary" />
                  {labels[permission]}
                </li>
              ))}
            </ul>
          </section>
          <section className="border-t pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
            <h3 className="mb-4 flex items-center gap-2 font-semibold">
              <LockKeyhole className="size-5 text-primary" />
              Администрирование
            </h3>
            <PermissionGuard
              access={ACCESS_RULES.ADMIN_ONLY}
              fallback={
                <p className="text-sm leading-6 text-muted-foreground">
                  У вас нет прав администратора. Для изменения роли обратитесь к администратору.
                </p>
              }
            >
              <p className="text-sm text-primary">У вас есть права администратора.</p>
            </PermissionGuard>
          </section>
        </div>
      </section>
      <Sessions scope={scope} />
    </PageLayout>
  );
}

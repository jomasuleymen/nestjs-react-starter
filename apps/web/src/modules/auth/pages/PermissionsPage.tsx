import { Sessions } from '../features/sessions/Sessions';
import { Check, LockKeyhole, ShieldCheck } from 'lucide-react';
import { PageLayout } from '@shared/components/PageLayout';
import { PermissionGuard } from '../components/PermissionGuard';
import { useCurrentAccess } from '../model/auth.store';
import { ACCESS_RULES, roleLabels } from '../model/auth.permissions';
import { actionLabels, levelLabels } from '@shared/lib/action.labels';
import { ActionKey } from '@starter/api-client';

export function PermissionsPage({ scope }: { scope: string }) {
  const access = useCurrentAccess();
  if (!access) return null;
  const { user } = access;
  return (
    <PageLayout title="Права доступа">
      <section className="panel overflow-clip">
        <div className="flex items-center gap-4 border-b bg-sidebar p-5 sm:p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
            <ShieldCheck className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{user.login}</p>
            <h2 className="text-xl font-semibold tracking-tight">{roleLabels(user)}</h2>
          </div>
        </div>
        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
          <section>
            <h3 className="mb-3 font-semibold">Разрешения</h3>
            <ul className="divide-y">
              {Object.values(ActionKey).map((action) => {
                const level = user.effectiveActions[action];
                return (
                  level && (
                    <li key={action} className="flex items-center gap-3 py-3 text-sm">
                      <Check className="size-4 shrink-0 text-primary" />
                      {actionLabels[action]}
                      <span className="ml-auto text-right text-xs text-muted-foreground">
                        {levelLabels[level]}
                      </span>
                    </li>
                  )
                );
              })}
              {!Object.keys(user.effectiveActions).length && (
                <li className="text-sm text-muted-foreground">Нет доступных действий.</li>
              )}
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

import type { RoleDto, PermissionDto } from '@starter/api-client';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { canKeepQueryData } from '@api/http';
import { PageLayout } from '@shared/components/PageLayout';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { actionLabels, levelLabels } from '@shared/lib/action.labels';
import { Button } from '@shared/ui/button';
import { accessQueries } from '../api/access.queries';
import { GroupEditor } from '../features/GroupEditor';
import { RemoveGroup } from '../features/RemoveGroup';
import type { AccessEditorProps, Catalog } from '../model/access.types';

type Group = RoleDto | PermissionDto;

export function CatalogPage(props: AccessEditorProps & { kind: Catalog }) {
  const { kind, scope } = props;
  const rolePage = kind === 'roles';
  const roles = useQuery(accessQueries.roles(scope));
  const permissions = useQuery(accessQueries.permissions(scope));
  const [edit, setEdit] = useState<Group | 'new'>();
  const [remove, setRemove] = useState<Group>();
  const canShow = canKeepQueryData(roles.error) && canKeepQueryData(permissions.error);
  const groups = rolePage ? roles.data : permissions.data;

  return (
    <PageLayout
      title={rolePage ? 'Роли' : 'Разрешения'}
      description={
        rolePage
          ? 'Объединяйте разрешения в роли. У сотрудника может быть несколько ролей.'
          : 'Собирайте действия в группы и задавайте область доступа к клиентам.'
      }
      actions={
        <Button
          disabled={!canShow || !permissions.data || !roles.data}
          onClick={() => setEdit('new')}
        >
          <Plus />
          {rolePage ? 'Создать роль' : 'Создать разрешение'}
        </Button>
      }
    >
      <QueryFeedback query={roles} />
      <QueryFeedback query={permissions} />
      {canShow && groups && roles.data && permissions.data && (
        <section className="panel divide-y">
          {!groups.length && <p className="p-5 text-sm text-muted-foreground">Пока нет записей.</p>}
          {groups.map((item) => {
            const isAdmin = rolePage && item.key === 'admin';
            const grants =
              'permissionIds' in item
                ? item.permissionIds.map(
                    (id) => permissions.data?.find((permission) => permission.id === id)?.name,
                  )
                : item.grants.map(
                    (grant) =>
                      actionLabels[grant.actionKey] + ' · ' + levelLabels[grant.grantLevel],
                  );
            return (
              <article
                key={item.id}
                className="grid items-start gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div className="space-y-2 text-sm wrap-anywhere">
                  <h2 className="text-base font-semibold">
                    {item.name}{' '}
                    <span className="ml-1 text-sm font-normal text-muted-foreground">
                      {item.key}
                    </span>
                  </h2>
                  {item.description && <p className="text-muted-foreground">{item.description}</p>}
                  <p>
                    {isAdmin
                      ? 'Все действия · Защищённая роль'
                      : grants.join(', ') || 'Нет назначений'}
                  </p>
                  {!rolePage && (
                    <p className="text-muted-foreground">
                      Роли ·{' '}
                      {roles.data
                        ?.filter((role) => role.permissionIds.includes(item.id))
                        .map((role) => role.name)
                        .join(', ') || 'Не назначено'}
                    </p>
                  )}
                </div>
                {!isAdmin && (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => setEdit(item)}>
                      Изменить
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => setRemove(item)}
                    >
                      Удалить
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
          {edit && (
            <GroupEditor
              {...props}
              item={edit === 'new' ? undefined : edit}
              permissions={permissions.data}
              onDismiss={() => setEdit(undefined)}
            />
          )}
          {remove && (
            <RemoveGroup {...props} item={remove} onDismiss={() => setRemove(undefined)} />
          )}
        </section>
      )}
    </PageLayout>
  );
}

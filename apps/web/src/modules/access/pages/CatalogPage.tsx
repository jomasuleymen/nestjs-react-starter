import { ADMIN_ROLE } from '@starter/access';
import type { RoleDto, PermissionDto } from '@starter/api-client';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { canKeepQueryData } from '@api/http';
import { PageLayout } from '@shared/components/PageLayout';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { actionLabels, levelLabels } from '@shared/lib/action.labels';
import { Input } from '@shared/ui/input';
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
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const groups = (rolePage ? roles.data : permissions.data)
    ?.map((item) => {
      const grants =
        'permissionIds' in item
          ? item.permissionIds.map(
              (id) =>
                permissions.data?.find((permission) => permission.id === id)?.name ??
                'Разрешение недоступно',
            )
          : item.grants.map(
              (grant) => actionLabels[grant.actionKey] + ' · ' + levelLabels[grant.grantLevel],
            );
      return { item, grants };
    })
    .filter(({ item, grants }) =>
      [item.name, item.key, item.description, ...grants].some((value) =>
        value?.toLowerCase().includes(query),
      ),
    );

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
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="max-w-md placeholder:text-sm"
              aria-label={rolePage ? 'Поиск ролей' : 'Поиск разрешений'}
              placeholder={
                rolePage ? 'Название, ключ или разрешение' : 'Название, ключ или действие'
              }
            />
            <span role="status" className="text-sm text-muted-foreground">
              Найдено · {groups.length}
            </span>
          </div>
          {!groups.length && (
            <p className="p-5 text-sm text-muted-foreground">
              {query
                ? 'Ничего не найдено. Измените запрос или очистите поиск.'
                : 'Пока нет записей.'}
            </p>
          )}
          {groups.map(({ item, grants }) => {
            const isAdmin = rolePage && item.key === ADMIN_ROLE;
            return (
              <article
                key={item.id}
                className="grid items-start gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-5"
              >
                <div className="space-y-2 text-sm wrap-anywhere">
                  <h2 className="text-base font-semibold">
                    {item.name}{' '}
                    <span className="ml-1 text-sm font-normal text-muted-foreground">
                      {item.key}
                    </span>
                  </h2>
                  {item.description && <p className="text-muted-foreground">{item.description}</p>}
                  {isAdmin ? (
                    <p className="font-medium text-primary">Все действия · Защищённая роль</p>
                  ) : grants.length ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {grants.map((grant, index) => (
                        <li key={index} className="rounded-md bg-muted px-2 py-1 text-xs">
                          {grant}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Нет назначений</p>
                  )}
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
                    <Button
                      aria-label={'Изменить · ' + item.name}
                      variant="outline"
                      onClick={() => setEdit(item)}
                    >
                      Изменить
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-destructive"
                      aria-label={'Удалить · ' + item.name}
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

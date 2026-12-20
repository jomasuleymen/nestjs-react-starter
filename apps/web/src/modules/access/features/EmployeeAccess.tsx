import { ADMIN_ROLE } from '@starter/access';
import type { ActionDto } from '@starter/api-client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { canKeepQueryData } from '@api/http';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { actionLabels, levelLabels } from '@shared/lib/action.labels';
import { Input } from '@shared/ui/input';
import { Button } from '@shared/ui/button';

import { accessQueries } from '../api/access.queries';
import { ActionChanges } from '../components/ActionChanges';
import type { AccessEditorProps } from '../model/access.types';
import { RoleAssignments } from './RoleAssignments';
import { OverrideEditor } from './OverrideEditor';

export function EmployeeAccess(props: AccessEditorProps & { id: string }) {
  const { scope, id } = props;
  const roles = useQuery(accessQueries.roles(scope));
  const permissions = useQuery(accessQueries.permissions(scope));
  const actions = useQuery(accessQueries.actions(scope));
  const query = useQuery(accessQueries.employee(scope, id));
  const [edit, setEdit] = useState<'roles' | ActionDto>();
  const [search, setSearch] = useState('');
  const employee = query.data;
  const unavailable = [roles, permissions, actions, query].find(
    (item) => !item.data || !canKeepQueryData(item.error),
  );
  if (unavailable || !employee || !roles.data || !permissions.data || !actions.data)
    return <QueryFeedback query={unavailable ?? query} />;
  const admin = roles.data.find((role) => role.key === ADMIN_ROLE);
  const term = search.trim().toLowerCase();
  const visibleActions = actions.data.filter(({ key }) =>
    (actionLabels[key] ?? key).toLowerCase().includes(term),
  );
  const isAdmin = employee.assignments.some((item) => item.roleId === admin?.id);
  const roleName = (roleId: string) => roles.data?.find((role) => role.id === roleId)?.name;
  const permissionName = (permissionId: string) =>
    permissions.data?.find((item) => item.id === permissionId)?.name;

  return (
    <div className="grid gap-5">
      <QueryFeedback query={query} />
      <QueryFeedback query={roles} />
      <QueryFeedback query={permissions} />
      <QueryFeedback query={actions} />
      <section className="panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Роли сотрудника</h2>
          <Button variant="outline" onClick={() => setEdit('roles')}>
            Изменить роли
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {!employee.assignments.length && (
            <p className="text-sm text-muted-foreground">Роли не назначены.</p>
          )}
          {employee.assignments.map((item) => (
            <span
              key={item.roleId}
              className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground wrap-anywhere"
            >
              {roleName(item.roleId)}
              {item.expiresAt && ' · до ' + new Date(item.expiresAt).toLocaleString('ru-RU')}
            </span>
          ))}
        </div>
      </section>
      <ActionChanges result={employee} />
      <section className="panel px-5">
        <div className="flex flex-wrap items-center justify-between gap-2 py-4">
          <h2 className="text-lg font-semibold">Итоговые права</h2>
          <Input
            type="search"
            aria-label="Поиск действий"
            placeholder="Найти действие"
            className="max-w-xs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {!visibleActions.length && (
          <p className="pb-4 text-sm text-muted-foreground" role="status">
            Действия не найдены.
          </p>
        )}
        {isAdmin && (
          <p className="pb-4 text-sm text-muted-foreground">
            Администратору доступны все действия. Исключения отключены.
          </p>
        )}
        {visibleActions.map((action) => {
          const level = employee.effectiveActions[action.key];
          const override = employee.overrides.find((item) => item.actionKey === action.key);
          const sources = employee.sources.filter((item) => item.actionKey === action.key);
          return (
            <div
              key={action.key}
              className="grid items-center gap-2 border-t py-4 text-sm sm:grid-cols-[minmax(0,1fr)_9rem_auto]"
            >
              <div className="space-y-1 wrap-anywhere">
                <h3 className="font-medium">{actionLabels[action.key]}</h3>
                {sources.map((source) => (
                  <p
                    className="text-muted-foreground"
                    key={source.roleId + '/' + source.permissionId}
                  >
                    {roleName(source.roleId)} · {permissionName(source.permissionId)} ·{' '}
                    {levelLabels[source.grantLevel]}
                  </p>
                ))}
                {override && (
                  <p className="text-warning">
                    Исключение · {levelLabels[override.effect]}
                    {override.expiresAt &&
                      ' до ' + new Date(override.expiresAt).toLocaleString('ru-RU')}
                  </p>
                )}
              </div>
              <span className={level ? 'font-medium text-success' : 'text-muted-foreground'}>
                {level ? levelLabels[level] : 'Нет доступа'}
              </span>
              {!isAdmin && (
                <Button
                  variant="outline"
                  aria-label={'Изменить доступ · ' + actionLabels[action.key]}
                  onClick={() => setEdit(action)}
                >
                  Изменить
                </Button>
              )}
            </div>
          );
        })}
      </section>
      {edit === 'roles' ? (
        <RoleAssignments
          {...props}
          roles={roles.data}
          employee={employee}
          onDismiss={() => setEdit(undefined)}
        />
      ) : (
        edit &&
        !isAdmin && (
          <OverrideEditor
            {...props}
            action={edit}
            employee={employee}
            onDismiss={() => setEdit(undefined)}
          />
        )
      )}
    </div>
  );
}

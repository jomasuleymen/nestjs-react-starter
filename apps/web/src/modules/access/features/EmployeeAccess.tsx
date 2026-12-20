import { zodResolver } from '@hookform/resolvers/zod';
import type { AccessDto, RoleDto } from '@starter/api-client';
import { useMutation, useQuery, type QueryKey } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { canKeepQueryData } from '@api/http';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { FormField } from '@shared/forms/FormField';
import { useApiFormErrors } from '@shared/forms/useApiFormErrors';
import { Button } from '@shared/ui/button';
import { accessQueries } from '../api/access.queries';
import { accessMutations } from '../api/access.mutations';

interface EmployeeProps {
  scope: string;
  id: string;
  users: QueryKey;
  onChanged: () => void;
}

export function EmployeeAccess(props: EmployeeProps) {
  const roles = useQuery(accessQueries.roles(props.scope));
  const employee = useQuery(accessQueries.employee(props.scope, props.id));
  return (
    <>
      <QueryFeedback query={roles} />
      <QueryFeedback query={employee} />
      {roles.data &&
        employee.data &&
        canKeepQueryData(roles.error) &&
        canKeepQueryData(employee.error) && (
          <RoleAssignments {...props} roles={roles.data} employee={employee.data} />
        )}
    </>
  );
}

function RoleAssignments({
  scope,
  id,
  users,
  roles,
  employee,
  onChanged,
}: EmployeeProps & { roles: RoleDto[]; employee: AccessDto }) {
  const save = useMutation(accessMutations.setRoles(scope, id, users));
  const admin = roles.find((role) => role.key === 'admin');
  const current = employee.assignments.map((item) => item.roleId);
  const schema = z
    .object({ selected: z.array(z.string()), reason: z.string().trim().max(1000) })
    .refine(
      ({ selected, reason }) =>
        !admin || current.includes(admin.id) === selected.includes(admin.id) || !!reason,
      { path: ['reason'], message: 'Укажите причину изменения прав администратора' },
    );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { selected: current, reason: '' },
  });
  useApiFormErrors(save.error, setError, ['reason']);
  const submit = handleSubmit(({ selected, reason }) => {
    const assignments = selected.map((roleId) => ({
      roleId,
      expiresAt: employee.assignments.find((item) => item.roleId === roleId)?.expiresAt ?? null,
    }));
    save.mutate(
      { roles: assignments, reason: reason || undefined },
      {
        onSuccess: () => {
          onChanged();
          toast.success('Роли сохранены');
        },
      },
    );
  });
  return (
    <form
      className="panel p-5"
      noValidate
      onSubmit={(event) => {
        if (save.isPending) event.preventDefault();
        else void submit(event);
      }}
    >
      <fieldset className="grid min-w-0 gap-4" disabled={save.isPending}>
        <legend className="mb-4 text-lg font-semibold">Роли сотрудника</legend>
        {roles.map((role) => (
          <label key={role.id} className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              {...register('selected')}
              value={role.id}
            />
            {role.name}
          </label>
        ))}
        <FormField id="reason" label="Причина изменения" error={errors.reason?.message}>
          {(attrs) => (
            <textarea
              {...attrs}
              {...register('reason')}
              className="field min-h-20 py-2"
              maxLength={1000}
              placeholder="Обязательна при назначении и снятии администратора"
            />
          )}
        </FormField>
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button className="justify-self-start" type="submit" disabled={!isDirty}>
          Сохранить роли
        </Button>
      </fieldset>
    </form>
  );
}

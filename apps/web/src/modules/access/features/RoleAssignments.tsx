import { ADMIN_ROLE } from '@starter/access';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AccessDto, RoleDto } from '@starter/api-client';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { FormField } from '@shared/forms/FormField';
import { useApiFormErrors } from '@shared/forms/useApiFormErrors';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';
import { Input } from '@shared/ui/input';
import { accessMutations } from '../api/access.mutations';
import { ActionChanges } from '../components/ActionChanges';
import type { AccessEditorProps } from '../model/access.types';
import { expiry, localDateTime, validExpiry } from '../model/expiry';

interface RoleAssignmentsProps extends AccessEditorProps {
  id: string;
  employee: AccessDto;
  roles: RoleDto[];
  onDismiss: () => void;
}

export function RoleAssignments(props: RoleAssignmentsProps) {
  const { scope, id, employee, roles, onDismiss } = props;
  const preview = useMutation(accessMutations.preview(scope));
  const save = useMutation(accessMutations.setRoles(props, id));
  const busy = preview.isPending || save.isPending;
  const admin = roles.find((role) => role.key === ADMIN_ROLE);
  const current = employee.assignments;
  const schema = z
    .object({
      selected: z.array(z.string()),
      deadlines: z.record(z.string(), z.string()),
      reason: z.string().trim().max(1000),
    })
    .superRefine(({ selected, deadlines }, ctx) => {
      for (const roleId of selected) {
        if (!validExpiry(deadlines[roleId] ?? ''))
          ctx.addIssue({
            code: 'custom',
            path: ['deadlines', roleId],
            message: 'Укажите дату и время в будущем.',
          });
      }
    })
    .refine(
      ({ selected, reason }) =>
        !admin ||
        current.some((role) => role.roleId === admin.id) === selected.includes(admin.id) ||
        !!reason,
      { path: ['reason'], message: 'Укажите причину изменения прав администратора' },
    );
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      selected: current.map((item) => item.roleId),
      reason: '',
      deadlines: Object.fromEntries(
        current.map((item) => [item.roleId, localDateTime(item.expiresAt)]),
      ),
    },
  });
  const selectedRoles = watch('selected');
  useApiFormErrors(save.error ?? preview.error, setError, ['reason']);
  const submit = handleSubmit(({ selected, deadlines, reason }) => {
    const assignments = selected.map((roleId) => ({
      roleId,
      expiresAt: roleId === admin?.id ? null : expiry(deadlines[roleId] ?? ''),
    }));
    if (!preview.data) {
      preview.mutate({ userId: id, roles: assignments });
      return;
    }
    save.mutate(
      { roles: assignments, reason: reason || undefined },
      {
        onSuccess: () => {
          onDismiss();
          toast.success('Роли сохранены');
        },
      },
    );
  });

  return (
    <Dialog title="Роли сотрудника" busy={busy} onDismiss={onDismiss}>
      <form
        noValidate
        onChange={() => preview.reset()}
        onSubmit={(event) => {
          if (busy) event.preventDefault();
          else void submit(event);
        }}
      >
        <fieldset disabled={busy} className="grid min-w-0 gap-4">
          <p className="text-sm text-muted-foreground">
            Оставьте дату пустой для бессрочного назначения. Время местное.
          </p>
          {roles.map((role) => (
            <div key={role.id} className="grid gap-2">
              <label className="flex items-center gap-3 text-sm wrap-anywhere">
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-primary"
                  {...register('selected')}
                  value={role.id}
                />
                {role.name}
              </label>
              {role.key !== ADMIN_ROLE && selectedRoles.includes(role.id) && (
                <FormField
                  id={'deadline-' + role.id}
                  label={'Срок роли ' + role.name}
                  error={errors.deadlines?.[role.id]?.message}
                >
                  {(attrs) => (
                    <Input
                      {...attrs}
                      type="datetime-local"
                      step={1}
                      {...register(`deadlines.${role.id}`)}
                    />
                  )}
                </FormField>
              )}
            </div>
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
          {preview.data && (
            <ActionChanges previous={employee.effectiveActions} result={preview.data} />
          )}
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <Button type="submit" disabled={!isDirty}>
            {preview.data ? 'Сохранить роли' : 'Проверить изменения'}
          </Button>
        </fieldset>
      </form>
    </Dialog>
  );
}

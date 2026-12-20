import { zodResolver } from '@hookform/resolvers/zod';
import { GrantLevel, type RoleDto, type PermissionDto } from '@starter/api-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { canKeepQueryData } from '@api/http';
import { QueryFeedback } from '@shared/components/QueryFeedback';
import { FormField } from '@shared/forms/FormField';
import { useApiFormErrors } from '@shared/forms/useApiFormErrors';
import { actionLabels, levelLabels } from '@shared/lib/action.labels';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';
import { Input } from '@shared/ui/input';

import { accessQueries } from '../api/access.queries';
import { accessMutations } from '../api/access.mutations';
import type { AccessEditorProps, Catalog } from '../model/access.types';

interface GroupEditorProps extends AccessEditorProps {
  kind: Catalog;
  item?: RoleDto | PermissionDto;
  permissions: PermissionDto[];
  onDismiss: () => void;
}

const schema = z.object({
  key: z
    .string()
    .trim()
    .regex(
      /^[a-z][a-z0-9_.-]*$/,
      'Начните с латинской буквы. Допустимы строчные буквы, цифры, точка, дефис и подчёркивание.',
    )
    .max(64),
  name: z.string().trim().min(1, 'Введите название').max(120),
  description: z.string().trim().max(1000),
  reason: z.string().trim().min(1, 'Укажите причину изменения').max(1000),
  permissionIds: z.array(z.string()),
  levels: z.array(z.union([z.literal(''), z.enum(GrantLevel)])),
});

export function GroupEditor(props: GroupEditorProps) {
  const { kind, item, scope, permissions, onDismiss } = props;
  const isRole = kind === 'roles';
  const actions = useQuery({ ...accessQueries.actions(scope), enabled: !isRole });
  const preview = useMutation(accessMutations.preview(scope));
  const save = useMutation(accessMutations.save(props, item?.id));
  const busy = save.isPending || preview.isPending;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      key: item?.key ?? '',
      name: item?.name ?? '',
      description: item?.description ?? '',
      reason: '',
      permissionIds: item && 'permissionIds' in item ? item.permissionIds : [],
      levels: [],
    },
  });
  useApiFormErrors(save.error ?? preview.error, setError, ['name', 'key', 'reason', 'description']);

  const submit = handleSubmit(({ levels, permissionIds, ...fields }) => {
    const grants =
      actions.data?.flatMap(({ key }, index) => {
        const grantLevel = levels[index];
        return grantLevel ? [{ actionKey: key, grantLevel }] : [];
      }) ?? [];
    if (item && !preview.data) {
      preview.mutate(
        isRole ? { roleId: item.id, permissionIds } : { permissionId: item.id, grants },
      );
      return;
    }
    const common = { ...fields, description: fields.description || null };
    save.mutate(isRole ? { ...common, permissionIds } : { ...common, grants }, {
      onSuccess: () => {
        onDismiss();
        toast.success('Изменения сохранены');
      },
    });
  });

  return (
    <Dialog
      className="w-2xl"
      title={item ? 'Изменить «' + item.name + '»' : isRole ? 'Новая роль' : 'Новое разрешение'}
      busy={busy}
      onDismiss={onDismiss}
    >
      {!isRole && <QueryFeedback query={actions} />}
      {(isRole || (actions.data && canKeepQueryData(actions.error))) && (
        <form
          noValidate
          onChange={() => preview.reset()}
          onSubmit={(event) => {
            if (busy) event.preventDefault();
            else void submit(event);
          }}
        >
          <fieldset disabled={busy} className="grid min-w-0 gap-4">
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <FormField id="name" label="Название" required error={errors.name?.message}>
                {(attrs) => <Input {...attrs} {...register('name')} maxLength={120} />}
              </FormField>
              <FormField id="key" label="Ключ" required error={errors.key?.message}>
                {(attrs) => (
                  <Input {...attrs} {...register('key')} readOnly={!!item} maxLength={64} />
                )}
              </FormField>
            </div>
            <FormField id="description" label="Описание" error={errors.description?.message}>
              {(attrs) => <Input {...attrs} {...register('description')} maxLength={1000} />}
            </FormField>
            <fieldset className="grid min-w-0 gap-3 border-y py-4">
              <legend className="text-sm font-semibold">
                {isRole ? 'Разрешения' : 'Действия'}
              </legend>
              {isRole ? (
                permissions.length ? (
                  permissions.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-center gap-2 text-sm wrap-anywhere"
                    >
                      <input
                        type="checkbox"
                        {...register('permissionIds')}
                        value={permission.id}
                        className="size-4 shrink-0 accent-primary"
                      />
                      {permission.name}
                    </label>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Сначала создайте разрешение.</p>
                )
              ) : (
                actions.data?.map(({ key, levels }, index) => (
                  <label key={key} className="grid items-center gap-2 text-sm sm:grid-cols-2">
                    {actionLabels[key]}
                    <select
                      {...register(`levels.${index}`)}
                      className="field"
                      defaultValue={
                        item && 'grants' in item
                          ? (item.grants.find((grant) => grant.actionKey === key)?.grantLevel ?? '')
                          : ''
                      }
                    >
                      <option value="">Не предоставлять</option>
                      {levels.map((level) => (
                        <option key={level} value={level}>
                          {levelLabels[level]}
                        </option>
                      ))}
                    </select>
                  </label>
                ))
              )}
            </fieldset>
            <FormField
              id="reason"
              label="Причина изменения"
              required
              error={errors.reason?.message}
            >
              {(attrs) => (
                <textarea
                  {...attrs}
                  {...register('reason')}
                  className="field min-h-20 py-2"
                  maxLength={1000}
                />
              )}
            </FormField>
            {preview.data && (
              <p role="status" className="rounded-md bg-warning-surface p-3 text-sm text-warning">
                Сотрудников со связанными ролями · {preview.data.affectedUsers}. Итоговые права
                зависят от других ролей и исключений.
              </p>
            )}
            {errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}
            <Button type="submit">
              {busy ? 'Подождите…' : item && !preview.data ? 'Проверить влияние' : 'Сохранить'}
            </Button>
          </fieldset>
        </form>
      )}
    </Dialog>
  );
}

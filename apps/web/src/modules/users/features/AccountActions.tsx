import { zodResolver } from '@hookform/resolvers/zod';
import { UserStatus, type UserDto } from '@starter/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { type Access } from '@api/http';
import { FormField } from '@shared/forms/FormField';
import { applyApiFormErrors } from '@shared/forms/useApiFormErrors';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';
import { changeAccount, refreshUsers } from '../api/users.mutations';
import { LinkDialog } from '../components/LinkDialog';

const actions = {
  activate: 'Выдать ссылку активации',
  reset: 'Выдать ссылку сброса пароля',
  PENDING: 'Вернуть к активации',
  ACTIVE: 'Разблокировать',
  BLOCKED: 'Заблокировать',
  DEACTIVATED: 'Деактивировать',
};

type Action = 'activate' | 'reset' | UserStatus;

const transitions: Record<UserStatus, Action[]> = {
  PENDING: ['activate', UserStatus.DEACTIVATED],
  ACTIVE: ['reset', UserStatus.BLOCKED, UserStatus.DEACTIVATED],
  BLOCKED: [UserStatus.ACTIVE, UserStatus.DEACTIVATED],
  DEACTIVATED: [UserStatus.PENDING],
};

export function AccountActions({
  access,
  user,
  onChanged,
}: {
  access: Access;
  user: UserDto;
  onChanged: () => void;
}) {
  const client = useQueryClient();
  const [selected, setSelected] = useState<Action>();
  const [link, setLink] = useState<string>();
  const destructive = selected === 'BLOCKED' || selected === 'DEACTIVATED';
  const issue = selected === 'activate' || selected === 'reset';
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting, errors },
  } = useForm({
    resolver: zodResolver(
      z.object({
        reason: z
          .string()
          .trim()
          .min(selected === 'BLOCKED' ? 1 : 0, 'Укажите причину')
          .max(500),
      }),
    ),
    defaultValues: { reason: '' },
  });

  const submit = handleSubmit(async ({ reason }) => {
    if (!selected) return;
    try {
      const result = await changeAccount(
        user.id,
        issue ? selected : { status: selected, reason: reason || undefined },
      );
      if (!access.isCurrent()) return;
      setSelected(undefined);
      if (result.link) setLink(result.link);
      else toast.success('Статус обновлён');
      if (!issue) onChanged();
      void refreshUsers(client, access.key);
    } catch (error) {
      applyApiFormErrors(error, setError, ['reason']);
    }
  });
  return (
    <div className="flex flex-wrap gap-2">
      {transitions[user.status].map((action) => (
        <Button
          key={action}
          className={
            action === 'BLOCKED' || action === 'DEACTIVATED' ? 'text-destructive' : undefined
          }
          variant="outline"
          onClick={() => {
            reset();
            setSelected(action);
          }}
        >
          {actions[action]}
        </Button>
      ))}
      {selected && (
        <Dialog
          title={actions[selected]}
          busy={isSubmitting}
          onDismiss={() => setSelected(undefined)}
        >
          <form
            className="grid gap-4"
            noValidate
            onSubmit={(event) => {
              if (isSubmitting) event.preventDefault();
              else void submit(event);
            }}
          >
            <p className="text-sm text-muted-foreground">
              {user.login} ·{' '}
              {selected === 'reset'
                ? 'Проверьте личность сотрудника. Прежняя ссылка перестанет действовать.'
                : selected === 'activate'
                  ? 'Прежняя ссылка перестанет действовать.'
                  : selected === 'PENDING'
                    ? 'Проверьте актуальность назначенных прав. Для входа потребуется новая активация.'
                    : destructive
                      ? 'Активные сеансы и ссылки будут отозваны.'
                      : 'Для входа потребуется заново ввести пароль.'}
            </p>
            {!issue && (
              <FormField
                id="reason"
                required={selected === 'BLOCKED'}
                label="Причина"
                error={errors.reason?.message}
              >
                {(attrs) => (
                  <textarea
                    {...attrs}
                    {...register('reason')}
                    className="field min-h-24 py-2"
                    readOnly={isSubmitting}
                    maxLength={500}
                  />
                )}
              </FormField>
            )}
            {errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}
            <Button
              type="submit"
              variant={destructive ? 'destructive' : 'default'}
              disabled={isSubmitting}
            >
              {issue ? 'Получить ссылку' : actions[selected]}
            </Button>
          </form>
        </Dialog>
      )}
      {link && <LinkDialog link={link} onDismiss={() => setLink(undefined)} />}
    </div>
  );
}

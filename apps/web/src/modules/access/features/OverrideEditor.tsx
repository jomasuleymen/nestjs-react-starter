import { zodResolver } from '@hookform/resolvers/zod';
import type { AccessDto, ActionDto } from '@starter/api-client';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField } from '@shared/forms/FormField';
import { useApiFormErrors } from '@shared/forms/useApiFormErrors';
import { actionLabels, levelLabels } from '@shared/lib/action.labels';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';
import { Input } from '@shared/ui/input';
import { accessMutations } from '../api/access.mutations';
import { ActionChanges } from '../components/ActionChanges';
import type { AccessEditorProps } from '../model/access.types';
import { expiry, localDateTime, validExpiry } from '../model/expiry';

interface OverrideEditorProps extends AccessEditorProps {
  id: string;
  employee: AccessDto;
  action: ActionDto;
  onDismiss: () => void;
}

const schema = z
  .object({
    effect: z.enum(['INHERIT', 'DENY', 'ALLOW', 'OWN', 'ALL']),
    deadline: z.string(),
    reason: z.string().trim().min(1, 'Укажите причину изменения').max(1000),
  })
  .refine(({ effect, deadline }) => effect === 'INHERIT' || validExpiry(deadline), {
    path: ['deadline'],
    message: 'Укажите дату и время в будущем.',
  });

export function OverrideEditor(props: OverrideEditorProps) {
  const { scope, id, employee, action, onDismiss } = props;
  const current = employee.overrides.find((item) => item.actionKey === action.key);
  const preview = useMutation(accessMutations.preview(scope));
  const save = useMutation(accessMutations.setOverride(props, { id, actionKey: action.key }));
  const busy = preview.isPending || save.isPending;
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      effect: current?.effect ?? 'INHERIT',
      deadline: localDateTime(current?.expiresAt),
      reason: '',
    },
  });
  useApiFormErrors(save.error ?? preview.error, setError, ['reason', 'effect']);
  const submit = handleSubmit(({ effect, deadline, reason }) => {
    const expiresAt = effect === 'INHERIT' ? null : expiry(deadline);
    if (!preview.data) {
      preview.mutate({ userId: id, override: { actionKey: action.key, effect, expiresAt } });
      return;
    }
    save.mutate(
      { effect, expiresAt, reason },
      {
        onSuccess: () => {
          onDismiss();
          toast.success('Доступ изменён');
        },
      },
    );
  });
  return (
    <Dialog title={actionLabels[action.key]} busy={busy} onDismiss={onDismiss}>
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
            Индивидуальное правило заменяет результат всех ролей. «По ролям» удаляет исключение.
          </p>
          <FormField id="effect" label="Уровень доступа" error={errors.effect?.message}>
            {(attrs) => (
              <select {...attrs} {...register('effect')} className="field">
                <option value="INHERIT">По ролям</option>
                {action.levels.map((level) => (
                  <option key={level} value={level}>
                    {levelLabels[level]}
                  </option>
                ))}
                <option value="DENY">Запретить</option>
              </select>
            )}
          </FormField>
          {watch('effect') !== 'INHERIT' && (
            <FormField
              id="deadline"
              error={errors.deadline?.message}
              label="Действует до (местное время, необязательно)"
            >
              {(attrs) => (
                <Input {...attrs} {...register('deadline')} type="datetime-local" step={1} />
              )}
            </FormField>
          )}
          <FormField id="reason" label="Причина" required error={errors.reason?.message}>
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
            <ActionChanges previous={employee.effectiveActions} result={preview.data} />
          )}
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          <Button type="submit">{preview.data ? 'Сохранить' : 'Проверить изменения'}</Button>
        </fieldset>
      </form>
    </Dialog>
  );
}

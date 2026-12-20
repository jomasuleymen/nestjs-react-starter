import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField } from '@shared/forms/FormField';
import { useApiFormErrors } from '@shared/forms/useApiFormErrors';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';
import { accessMutations } from '../api/access.mutations';
import type { AccessEditorProps, Catalog } from '../model/access.types';

interface RemoveGroupProps extends AccessEditorProps {
  kind: Catalog;
  item: { name: string; id: string };
  onDismiss: () => void;
}

const schema = z.object({ reason: z.string().trim().min(1, 'Укажите причину удаления').max(1000) });

export function RemoveGroup(props: RemoveGroupProps) {
  const { kind, item, onDismiss } = props;
  const remove = useMutation(accessMutations.remove(props, kind, item.id));
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { reason: '' } });
  useApiFormErrors(remove.error, setError, ['reason']);
  const submit = handleSubmit(({ reason }) =>
    remove.mutate(reason, {
      onSuccess: () => {
        toast.success('Запись удалена');
        onDismiss();
      },
    }),
  );
  return (
    <Dialog title={`Удалить «${item.name}»?`} busy={remove.isPending} onDismiss={onDismiss}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          if (remove.isPending) event.preventDefault();
          else void submit(event);
        }}
        noValidate
      >
        <p className="text-sm text-muted-foreground">
          Удаление доступно только для записей без назначений.
        </p>
        <FormField id="reason" label="Причина" required error={errors.reason?.message}>
          {(attrs) => (
            <textarea
              {...attrs}
              {...register('reason')}
              className="field min-h-24 py-2"
              readOnly={remove.isPending}
              maxLength={1000}
            />
          )}
        </FormField>
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={remove.isPending} onClick={onDismiss}>
            Отмена
          </Button>
          <Button type="submit" variant="destructive" disabled={remove.isPending}>
            Удалить
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

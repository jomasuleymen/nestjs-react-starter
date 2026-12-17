import type { UseFormReturn } from 'react-hook-form';

import { FormField } from '@shared/forms/FormField';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';

import { customerLimits, statusLabels, statuses } from '../../model/customers.constants';
import type { CustomerInput } from '../../model/customers.types';

interface CustomerFormProps {
  form: UseFormReturn<CustomerInput>;
  editing: boolean;
  busy: boolean;
  onSubmit: (input: CustomerInput) => void;
  onCancel: () => void;
}

export function CustomerForm({ form, editing, busy, onSubmit, onCancel }: CustomerFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = form;
  const submit = handleSubmit(onSubmit);

  return (
    <form
      noValidate
      aria-busy={busy}
      onSubmit={(event) => {
        if (busy) event.preventDefault();
        else void submit(event);
      }}
    >
      <fieldset className="grid gap-4" disabled={busy}>
        <FormField id="customer-name" label="Имя и фамилия" required error={errors.name?.message}>
          {(props) => (
            <Input
              {...props}
              {...register('name')}
              autoComplete="name"
              placeholder="Алия Садыкова"
              maxLength={customerLimits.name}
            />
          )}
        </FormField>
        <FormField
          id="customer-email"
          label="Электронная почта"
          required
          error={errors.email?.message}
        >
          {(props) => (
            <Input
              {...props}
              {...register('email')}
              type="email"
              autoComplete="email"
              placeholder="aliya@example.com"
              maxLength={customerLimits.email}
            />
          )}
        </FormField>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormField id="customer-phone" label="Телефон" error={errors.phone?.message}>
            {(props) => (
              <Input
                {...props}
                {...register('phone')}
                type="tel"
                autoComplete="tel"
                placeholder="+7 700 123 45 67"
                maxLength={customerLimits.phone}
              />
            )}
          </FormField>
          <FormField id="customer-company" label="Компания" error={errors.company?.message}>
            {(props) => (
              <Input
                {...props}
                {...register('company')}
                autoComplete="organization"
                maxLength={customerLimits.company}
              />
            )}
          </FormField>
        </div>
        <FormField id="customer-status" label="Статус" required error={errors.status?.message}>
          {(props) => (
            <select
              {...props}
              {...register('status')}
              className="h-12 rounded-lg border border-input bg-background px-3 text-sm"
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField id="customer-notes" label="Заметка" error={errors.notes?.message}>
          {(props) => (
            <textarea
              {...props}
              {...register('notes')}
              className="min-h-20 resize-y rounded-lg border border-input p-3 text-sm"
              maxLength={customerLimits.notes}
              rows={3}
              placeholder={`До ${customerLimits.notes} символов`}
            />
          )}
        </FormField>
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Отмена
          </Button>
          <Button type="submit" disabled={editing && !isDirty}>
            {busy ? 'Сохранение…' : editing ? 'Сохранить' : 'Создать клиента'}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

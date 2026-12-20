import type { UseFormReturn } from 'react-hook-form';

import { FormField } from '@shared/forms/FormField';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';

import { customerLimits, statusLabels, initialStatuses } from '../../model/customers.constants';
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
      <fieldset className="grid min-w-0 gap-4" disabled={busy}>
        <FormField id="customer-name" label="Имя и фамилия" required error={errors.name?.message}>
          {(props) => (
            <Input
              {...props}
              {...register('name')}
              autoComplete="name"
              placeholder="Как обращаться к клиенту"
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
              placeholder="name@example.com"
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
        {!editing && (
          <FormField id="customer-status" label="Статус" required error={errors.status?.message}>
            {(props) => (
              <select {...props} {...register('status')} className="field">
                {initialStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        )}
        <FormField id="customer-notes" label="Заметка" error={errors.notes?.message}>
          {(props) => (
            <textarea
              {...props}
              {...register('notes')}
              className="field min-h-24 resize-y py-2.5"
              maxLength={customerLimits.notes}
              rows={3}
              placeholder={`До ${customerLimits.notes} символов`}
            />
          )}
        </FormField>
        {errors.root && (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>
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

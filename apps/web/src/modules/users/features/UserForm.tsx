import { zodResolver } from '@hookform/resolvers/zod';
import { UserProfileDtoSchema, type UserDto } from '@starter/api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import type { Access } from '@api/http';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { FormField } from '@shared/forms/FormField';
import { applyApiFormErrors } from '@shared/forms/useApiFormErrors';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';
import { Dialog } from '@shared/ui/dialog';
import { createUser, refreshUsers, userMutations } from '../api/users.mutations';
import { LinkDialog } from '../components/LinkDialog';

const profile = UserProfileDtoSchema.properties;
const text = ({ maxLength }: { maxLength: number }) =>
  z.string().trim().max(maxLength, `Максимум ${maxLength} символов`);
const schema = z.object({
  login: text(profile.login)
    .min(profile.login.minLength, `Минимум символов — ${profile.login.minLength}`)
    .toLowerCase(),
  email: text(profile.email).toLowerCase().pipe(z.email('Укажите рабочую почту')),
  firstName: text(profile.firstName).min(profile.firstName.minLength, 'Заполните поле'),
  lastName: text(profile.lastName).min(profile.lastName.minLength, 'Заполните поле'),
  middleName: text(profile.middleName),
  phone: text(profile.phone),
  employeeNumber: text(profile.employeeNumber),
});

const fields = [
  ['lastName', 'Фамилия', true],
  ['firstName', 'Имя', true],
  ['login', 'Логин', true],
  ['email', 'Рабочая почта', true],
  ['middleName', 'Отчество', false],
  ['phone', 'Телефон', false],
  ['employeeNumber', 'Табельный номер', false],
] as const;

interface UserFormProps {
  access: Access;
  user?: UserDto;
  onDismiss: () => void;
  onSaved: (id: string) => void;
}

export function UserForm({ access, user, onDismiss, onSaved }: UserFormProps) {
  const client = useQueryClient();
  const update = useMutation(userMutations.update(access, user?.id ?? ''));
  const [discard, setDiscard] = useState(false);
  const [created, setCreated] = useState<{ id: string; link: string }>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      login: user?.login ?? '',
      email: user?.email ?? '',
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      middleName: user?.middleName ?? '',
      employeeNumber: user?.employeeNumber ?? '',
      phone: user?.phone ?? '',
    },
  });
  const submit = handleSubmit(async (values) => {
    const body = {
      ...values,
      middleName: values.middleName || null,
      phone: values.phone || null,
      employeeNumber: values.employeeNumber || null,
    };
    try {
      if (user) {
        await update.mutateAsync(body);
        if (!access.isCurrent()) return;
        toast.success('Профиль сохранён');
        onSaved(user.id);
      } else {
        const result = await createUser(body);
        if (!access.isCurrent()) return;
        setCreated({ id: result.user.id, link: result.link });
        void refreshUsers(client, access.key);
      }
    } catch (cause) {
      applyApiFormErrors(
        cause,
        setError,
        fields.map(([field]) => field),
      );
    }
  });
  const dismiss = isDirty ? () => setDiscard(true) : onDismiss;
  if (created) return <LinkDialog link={created.link} onDismiss={() => onSaved(created.id)} />;
  return (
    <Dialog
      title={user ? 'Изменить профиль' : 'Новый сотрудник'}
      busy={isSubmitting}
      onDismiss={dismiss}
      initialFocus={() => document.getElementById('lastName')}
      className="w-xl"
    >
      <form
        noValidate
        aria-busy={isSubmitting}
        onSubmit={(event) => {
          if (isSubmitting) event.preventDefault();
          else void submit(event);
        }}
      >
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {fields.map(([field, label, required]) => (
            <FormField
              key={field}
              id={field}
              label={label}
              required={required}
              error={errors[field]?.message}
            >
              {(props) => (
                <Input
                  {...props}
                  {...register(field)}
                  autoComplete="off"
                  readOnly={isSubmitting}
                  type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
                />
              )}
            </FormField>
          ))}
        </div>
        {errors.root && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4 max-sm:flex-col-reverse">
          <Button variant="outline" disabled={isSubmitting} onClick={dismiss}>
            Отмена
          </Button>
          <Button type="submit" disabled={isSubmitting || (!!user && !isDirty)}>
            {isSubmitting ? 'Сохраняем…' : user ? 'Сохранить' : 'Создать и получить ссылку'}
          </Button>
        </div>
      </form>
      {discard && (
        <ConfirmDialog
          title="Отменить изменения?"
          destructive
          confirmLabel="Не сохранять"
          cancelLabel="Продолжить ввод"
          onDismiss={() => setDiscard(false)}
          onConfirm={onDismiss}
        >
          Введённые данные сотрудника будут потеряны.
        </ConfirmDialog>
      )}
    </Dialog>
  );
}

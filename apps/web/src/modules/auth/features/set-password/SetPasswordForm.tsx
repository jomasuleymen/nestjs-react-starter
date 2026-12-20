import { zodResolver } from '@hookform/resolvers/zod';
import { authActivate, authResetPassword, CredentialDtoSchema } from '@starter/api-client';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { normalizeApiError, sessionClient } from '@api/http';
import { FormField } from '@shared/forms/FormField';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';

const { minLength, maxLength } = CredentialDtoSchema.properties.password;
const schema = z
  .object({
    password: z
      .string()
      .min(minLength, `Минимум ${minLength} символов`)
      .max(maxLength, `Максимум ${maxLength} символов`)
      .regex(/\S/, 'Пароль не может состоять только из пробелов'),
    confirm: z.string(),
  })
  .refine(({ password, confirm }) => password === confirm, {
    path: ['confirm'],
    message: 'Пароли не совпадают',
  });

interface SetPasswordFormProps {
  activate: boolean;
  token: string;
  onSuccess: () => void;
}

export function SetPasswordForm({ activate, token, onSuccess }: SetPasswordFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm: '' },
  });
  const submit = handleSubmit(async ({ password }) => {
    const operation = activate ? authActivate : authResetPassword;
    try {
      await operation({ client: sessionClient, body: { password, token }, throwOnError: true });
      onSuccess();
    } catch (cause) {
      const error = normalizeApiError(cause);
      if (error.validationErrors.some((issue) => issue.field === 'password')) {
        setError('password', { message: 'Проверьте требования к паролю.' });
        return;
      }
      setError('root', {
        message:
          error.status === 400
            ? 'Ссылка недействительна или устарела. Запросите новую у администратора.'
            : error.message,
      });
    }
  });

  return (
    <form
      className="mt-5 grid gap-4"
      noValidate
      aria-busy={isSubmitting}
      onSubmit={(event) => {
        if (isSubmitting) event.preventDefault();
        else void submit(event);
      }}
    >
      <p className="text-sm text-muted-foreground">
        Используйте от {minLength} до {maxLength} символов.
      </p>
      {(['password', 'confirm'] as const).map((field) => (
        <FormField
          key={field}
          id={field}
          label={field === 'password' ? 'Новый пароль' : 'Повторите пароль'}
          required
          error={errors[field]?.message}
        >
          {(attributes) => (
            <Input
              {...attributes}
              {...register(field)}
              className="h-12"
              readOnly={isSubmitting}
              type="password"
              autoComplete="new-password"
              minLength={minLength}
              maxLength={maxLength}
            />
          )}
        </FormField>
      ))}
      {errors.root?.message && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      <Button className="h-12" type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Сохраняем…' : activate ? 'Активировать аккаунт' : 'Сохранить пароль'}
      </Button>
    </form>
  );
}

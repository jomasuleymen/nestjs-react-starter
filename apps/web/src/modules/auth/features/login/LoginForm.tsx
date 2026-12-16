import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useToggle } from 'usehooks-ts';
import { z } from 'zod/mini';

import { isApiError } from '@api/http';
import { FormField } from '@shared/forms/FormField';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';

import { authSession } from '../../model/auth.store';
import { login, loginSchema, password } from './login.schemas';

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [errorMessage, setErrorMessage] = useState<string>();
  const [errors, setErrors] = useState<{ login?: string[]; password?: string[] }>({});
  const [submitting, setSubmitting] = useState(false);
  const [visible, togglePassword] = useToggle();

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const result = loginSchema.safeParse(Object.fromEntries(new FormData(form)));
    setErrorMessage(undefined);
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      setErrors(fieldErrors);
      form.querySelector<HTMLInputElement>(fieldErrors.login ? '#login' : '#password')?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await authSession.login(result.data);
      onSuccess();
    } catch (error) {
      setErrorMessage(
        isApiError(error) && error.kind !== 'validation'
          ? error.message
          : 'Проверьте логин и пароль и попробуйте снова.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      className="mt-9 space-y-6"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      aria-busy={submitting}
    >
      <FormField id="login" label="Логин" required error={errors.login?.[0]}>
        {(attributes) => (
          <Input
            {...attributes}
            name="login"
            placeholder="Введите логин"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            minLength={login.minLength}
            maxLength={login.maxLength}
          />
        )}
      </FormField>
      <FormField id="password" label="Пароль" required error={errors.password?.[0]}>
        {(attributes) => (
          <div className="relative">
            <Input
              className="pr-12"
              {...attributes}
              name="password"
              placeholder="Введите пароль"
              type={visible ? 'text' : 'password'}
              autoComplete="current-password"
              minLength={password.minLength}
              maxLength={password.maxLength}
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-0.5 right-0.5 text-muted-foreground [&_svg]:size-[18px]"
              aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
              onClick={togglePassword}
            >
              {visible ? <EyeOff /> : <Eye />}
            </Button>
          </div>
        )}
      </FormField>
      {errorMessage && (
        <p className="text-sm text-destructive" role="alert">
          {errorMessage}
        </p>
      )}
      <Button type="submit" className="mt-2 h-12 w-full text-base" disabled={submitting}>
        {submitting ? (
          <>
            Входим… <LoaderCircle className="motion-safe:animate-spin" />
          </>
        ) : (
          <>
            Войти <ArrowRight />
          </>
        )}
      </Button>
    </form>
  );
}

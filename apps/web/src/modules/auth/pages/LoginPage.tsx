import { LoginDtoSchema } from '@starter/api-client';
import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { useToggle } from 'usehooks-ts';
import { z } from 'zod/mini';

import { isApiError } from '@api/http';
import { Brand } from '@shared/components/Brand';
import { ColorSchemeSwitch } from '@shared/theme/ColorSchemeSwitch';
import { Button } from '@shared/ui/button';
import { Input } from '@shared/ui/input';

import { authSession } from '../model/authStore';
import { LoginArtwork } from '../components/LoginArtwork';

interface LoginPageProps {
  notice?: string;
  onSuccess: () => void;
}

const { login, password } = LoginDtoSchema.properties;

const credentials = z.object({
  login: z
    .string()
    .check(
      z.trim(),
      z.minLength(login.minLength, `Минимальная длина логина — ${login.minLength}`),
      z.maxLength(login.maxLength, `Максимальная длина логина — ${login.maxLength}`),
    ),
  password: z
    .string()
    .check(
      z.minLength(password.minLength, 'Введите пароль'),
      z.maxLength(password.maxLength, `Максимальная длина пароля — ${password.maxLength}`),
    ),
});

export function LoginPage({ notice, onSuccess }: LoginPageProps) {
  const [errorMessage, setErrorMessage] = useState<string>();
  const [errors, setErrors] = useState<{ login?: string[]; password?: string[] }>({});
  const [submitting, setSubmitting] = useState(false);
  const [visible, togglePassword] = useToggle();

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const result = credentials.safeParse(Object.fromEntries(new FormData(form)));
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
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-5 sm:px-12 sm:py-9">
        <div className="flex items-center justify-between">
          <Brand />
          <ColorSchemeSwitch />
        </div>
        <div className="mx-auto my-auto w-full max-w-[380px] pt-12 pb-24">
          <h1 className="text-[2rem] font-semibold tracking-tight">Вход в аккаунт</h1>
          <p className="mt-2 text-muted-foreground">
            {notice ?? 'Введите логин и пароль, чтобы продолжить.'}
          </p>
          <form
            className="mt-9 space-y-6"
            noValidate
            onSubmit={(event) => void handleSubmit(event)}
            aria-busy={submitting}
          >
            <div className="grid gap-2">
              <label className="text-sm font-medium" htmlFor="login">
                Логин
              </label>
              <Input
                id="login"
                name="login"
                placeholder="Введите логин"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                minLength={login.minLength}
                maxLength={login.maxLength}
                aria-invalid={!!errors.login}
                aria-describedby={errors.login ? 'login-error' : undefined}
              />
              {errors.login && (
                <p id="login-error" role="alert" className="text-sm text-destructive">
                  {errors.login[0]}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium" htmlFor="password">
                Пароль
              </label>
              <div className="relative">
                <Input
                  className="pr-12"
                  id="password"
                  name="password"
                  placeholder="Введите пароль"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  minLength={password.minLength}
                  maxLength={password.maxLength}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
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
              {errors.password && (
                <p id="password-error" role="alert" className="text-sm text-destructive">
                  {errors.password[0]}
                </p>
              )}
            </div>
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
        </div>
      </div>
      <LoginArtwork />
    </main>
  );
}

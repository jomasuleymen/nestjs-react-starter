import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useToggle } from 'usehooks-ts';

import { isApiError } from '@api/http';
import { applyApiFormErrors } from '@shared/forms/useApiFormErrors';
import { FormField } from '@shared/forms/FormField';
import { Button } from '@shared/ui/button';
import { IconButton } from '@shared/ui/icon-button';
import { Input } from '@shared/ui/input';

import { authSession } from '../../model/auth.store';
import { login, loginSchema, password } from './login.schema';

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [visible, togglePassword] = useToggle();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { login: '', password: '' },
  });

  const submit = handleSubmit(async (credentials) => {
    try {
      await authSession.login(credentials);
    } catch (error) {
      if (isApiError(error) && error.kind === 'authentication') {
        setError('root', {
          type: 'server',
          message: 'Проверьте логин и пароль и попробуйте снова.',
        });
      } else {
        applyApiFormErrors(error, setError, ['login', 'password']);
      }
      return;
    }
    onSuccess();
  });

  return (
    <form
      className="mt-6 grid gap-5"
      noValidate
      onSubmit={(event) => {
        if (isSubmitting) event.preventDefault();
        else void submit(event);
      }}
      aria-busy={isSubmitting}
    >
      <FormField id="login" label="Логин" required error={errors.login?.message}>
        {(attributes) => (
          <Input
            {...attributes}
            {...register('login')}
            readOnly={isSubmitting}
            className="h-12"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            minLength={login.minLength}
            maxLength={login.maxLength}
          />
        )}
      </FormField>
      <FormField id="password" label="Пароль" required error={errors.password?.message}>
        {(attributes) => (
          <div className="relative">
            <Input
              className="h-12 pr-12"
              {...attributes}
              {...register('password')}
              readOnly={isSubmitting}
              type={visible ? 'text' : 'password'}
              autoComplete="current-password"
              minLength={password.minLength}
              maxLength={password.maxLength}
            />
            <IconButton
              type="button"
              variant="ghost"
              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
              label={visible ? 'Скрыть пароль' : 'Показать пароль'}
              onClick={togglePassword}
            >
              {visible ? <EyeOff /> : <Eye />}
            </IconButton>
          </div>
        )}
      </FormField>
      {errors.root?.message && (
        <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" className="mt-1 h-12 w-full font-semibold" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            Входим… <LoaderCircle className="motion-safe:animate-spin" />
          </>
        ) : (
          'Войти'
        )}
      </Button>
    </form>
  );
}

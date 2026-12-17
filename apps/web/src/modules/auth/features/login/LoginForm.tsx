import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useToggle } from 'usehooks-ts';

import { isApiError } from '@api/http';
import { applyApiFormErrors } from '@shared/forms/useApiFormErrors';
import { FormField } from '@shared/forms/FormField';
import { Button } from '@shared/ui/button';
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
      className="mt-9 space-y-6"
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
            placeholder="Введите логин"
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
              className="pr-12"
              {...attributes}
              {...register('password')}
              readOnly={isSubmitting}
              placeholder="Введите пароль"
              type={visible ? 'text' : 'password'}
              autoComplete="current-password"
              minLength={password.minLength}
              maxLength={password.maxLength}
            />
            <Button
              type="button"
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
      {errors.root?.message && (
        <p className="text-sm text-destructive" role="alert">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" className="mt-2 h-12 w-full text-base" disabled={isSubmitting}>
        {isSubmitting ? (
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

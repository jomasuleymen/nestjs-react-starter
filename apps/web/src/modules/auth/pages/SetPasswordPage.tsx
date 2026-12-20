import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Brand } from '@shared/components/Brand';
import { SetPasswordForm } from '../features/set-password/SetPasswordForm';
import { credentialToken, forgetCredential } from '../model/credential';

export function SetPasswordPage({ activate = false }: { activate?: boolean }) {
  const [done, setDone] = useState(false);
  const token = credentialToken(activate ? '/activate' : '/reset-password');
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-16">
      <section className="panel w-full max-w-md p-6 shadow-panel sm:p-9">
        <Brand />
        <h1 className="mt-7 text-2xl font-semibold tracking-tight">
          {activate ? 'Активация аккаунта' : 'Сброс пароля'}
        </h1>
        {token ? (
          <SetPasswordForm
            activate={activate}
            token={token}
            onSuccess={() => {
              forgetCredential();
              setDone(true);
            }}
          />
        ) : (
          <p role="status" className="mt-4 text-sm">
            {done
              ? 'Пароль сохранён. Войдите с новым паролем.'
              : 'Откройте полную ссылку из сообщения администратора.'}
          </p>
        )}
        <Link
          className="mt-5 inline-block text-sm font-medium text-primary hover:underline"
          to="/login"
        >
          Перейти ко входу
        </Link>
      </section>
    </main>
  );
}

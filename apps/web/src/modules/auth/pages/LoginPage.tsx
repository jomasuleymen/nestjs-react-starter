import { Brand } from '@shared/components/Brand';
import { ColorSchemeSwitch } from '@shared/theme/ColorSchemeSwitch';
import { LoginForm } from '../features/login/LoginForm';

interface LoginPageProps {
  notice?: string;
  onSuccess: () => void;
}

export function LoginPage({ notice, onSuccess }: LoginPageProps) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-16">
      <div className="absolute top-3 right-3 sm:top-5 sm:right-5">
        <ColorSchemeSwitch />
      </div>
      <section className="panel w-full max-w-md p-6 shadow-panel sm:p-9">
        <Brand />
        <h1 className="mt-7 text-2xl font-semibold tracking-tight">Вход в аккаунт</h1>
        {notice && (
          <p role="status" className="mt-3 rounded-md bg-warning-surface p-3 text-sm text-warning">
            {notice}
          </p>
        )}
        <LoginForm onSuccess={onSuccess} />
        <p className="mt-5 text-sm leading-5 text-muted-foreground">
          Забыли пароль? Запросите у администратора одноразовую ссылку для сброса.
        </p>
      </section>
    </main>
  );
}

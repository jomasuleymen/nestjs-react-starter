import { Brand } from '@shared/components/Brand';
import { ColorSchemeSwitch } from '@shared/theme/ColorSchemeSwitch';

import { LoginArtwork } from '../components/LoginArtwork';
import { LoginForm } from '../features/login/LoginForm';

interface LoginPageProps {
  notice?: string;
  onSuccess: () => void;
}

export function LoginPage({ notice, onSuccess }: LoginPageProps) {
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
          <LoginForm onSuccess={onSuccess} />
        </div>
      </div>
      <LoginArtwork />
    </main>
  );
}

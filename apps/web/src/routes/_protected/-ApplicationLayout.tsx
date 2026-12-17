import { Link, Outlet } from '@tanstack/react-router';
import { LogOut } from 'lucide-react';

import { authSession, useCurrentUser, useProfileError } from '@modules/auth';
import { Brand } from '@shared/components/Brand';
import { ColorSchemeSwitch } from '@shared/theme/ColorSchemeSwitch';
import { Button } from '@shared/ui/button';

export function ApplicationLayout() {
  const user = useCurrentUser();
  const profileError = useProfileError();
  if (!user) return null;

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-4 sm:gap-3 sm:px-8">
          <Link to="/workspace" aria-label="Starter — Workspace" className="inline-flex rounded-xl">
            <Brand />
          </Link>
          <span className="ml-auto min-w-0 truncate text-sm text-muted-foreground">
            {user?.login}
          </span>
          <ColorSchemeSwitch />
          <Button
            variant="ghost"
            className="px-3"
            aria-label="Выйти"
            onClick={() => void authSession.logout()}
          >
            <LogOut />
            <span className="hidden sm:inline">Выйти</span>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        {profileError && (
          <div role="alert" className="mb-4 rounded-lg border p-3">
            {profileError}{' '}
            <Button variant="ghost" onClick={authSession.revalidateProfile}>
              Повторить
            </Button>
          </div>
        )}
        <Outlet />
      </main>
    </>
  );
}

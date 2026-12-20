import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { ChevronRight, LayoutGrid, LogOut, Menu, PanelLeft } from 'lucide-react';
import { use, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { authSession, roleLabels, useCurrentUser, useProfileError } from '@modules/auth';
import type { WorkspaceTemplate } from '@modules/workspace';
import { Brand } from '@shared/components/Brand';
import { cn } from '@shared/lib/css.utils';
import { ColorSchemeSwitch } from '@shared/theme/ColorSchemeSwitch';
import { Button } from '@shared/ui/button';
import { Sidebar } from '@shared/ui/sidebar';
import { SidebarContext } from '@shared/ui/sidebar.context';
import { Tooltip } from '@shared/ui/tooltip';
import { getVisibleTemplates } from './-templates';

function Toolbar({ title }: { title?: string }) {
  const sidebar = use(SidebarContext);
  return (
    <header className="flex min-h-15 items-center gap-1 border-b bg-card px-3 sm:gap-3 sm:px-6">
      <Button
        variant="ghost"
        size="icon"
        aria-label={sidebar?.collapsed ? 'Развернуть меню' : 'Свернуть меню'}
        aria-expanded={!sidebar?.collapsed}
        className="hidden lg:inline-flex"
        onClick={sidebar?.toggle}
      >
        <PanelLeft className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Открыть меню"
        aria-expanded={sidebar?.open}
        aria-haspopup="dialog"
        className="lg:hidden"
        onClick={sidebar?.toggle}
      >
        <Menu className="size-5" />
      </Button>
      <nav aria-label="Путь" className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
        <Link
          to="/workspace"
          className="hidden shrink-0 text-muted-foreground hover:text-primary md:block"
        >
          Starter
        </Link>
        <ChevronRight className="hidden size-4 shrink-0 text-muted-foreground md:block" />
        <span className="truncate">{title}</span>
      </nav>
      <ColorSchemeSwitch />
    </header>
  );
}

export function ApplicationLayout() {
  const user = useCurrentUser();
  const profileError = useProfileError();
  const main = useRef<HTMLElement>(null);
  const path = useLocation({ select: (location) => location.pathname });
  useEffect(() => {
    const frame = requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [path]);
  useEffect(() => {
    if (!profileError) return;
    const id = toast.error(profileError, {
      duration: Infinity,
      action: {
        label: 'Повторить',
        onClick: (event) => {
          event.preventDefault();
          authSession.revalidateProfile();
        },
      },
    });
    return () => {
      toast.dismiss(id);
    };
  }, [profileError]);
  if (!user) return null;
  const pages: WorkspaceTemplate[] = [
    { to: '/workspace', title: 'Обзор', icon: LayoutGrid, description: '' },
    ...getVisibleTemplates(user),
  ];
  const current = pages.find(({ to }) => path === to || path.startsWith(to + '/'));

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-50 bg-card focus:not-sr-only focus:fixed focus:p-3">
        К содержанию
      </a>
      <Sidebar
        navigation={(compact, close) => (
          <>
            <Link
              to="/workspace"
              onClick={close}
              aria-label="Starter"
              className={cn(
                'hidden min-h-15 items-center px-3 lg:flex',
                compact && 'justify-center',
              )}
            >
              <Brand compact={compact} />
            </Link>
            <nav aria-label="Разделы" className="space-y-1 lg:mt-4">
              {pages.map(({ to, title, icon: Icon }) => {
                const link = (
                  <Link
                    to={to}
                    aria-label={title}
                    onClick={close}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-foreground/5 aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground',
                      compact && 'justify-center',
                    )}
                  >
                    <Icon className="size-4.5 shrink-0" />
                    {!compact && title}
                  </Link>
                );
                return (
                  <div key={to}>
                    {to === '/permissions' && <div className="mx-3 my-4 border-t" />}
                    {compact ? <Tooltip label={title}>{link}</Tooltip> : link}
                  </div>
                );
              })}
            </nav>
            <div className="mt-auto pt-8">
              <div
                className={cn(
                  'flex items-center gap-2 border-t py-4',
                  compact ? 'flex-col' : 'pl-2',
                )}
              >
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                >
                  {Array.from(user.login)[0]?.toUpperCase()}
                </span>
                {!compact && (
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold" title={user.login}>
                      {user.login}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {roleLabels[user.role]}
                    </p>
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Выйти"
                  onClick={() => void authSession.logout()}
                >
                  <LogOut />
                </Button>
              </div>
            </div>
          </>
        )}
      >
        <div className="min-w-0 flex-1">
          <Toolbar title={current?.title} />
          <main
            id="main"
            tabIndex={-1}
            ref={main}
            className="mx-auto max-w-6xl px-3 py-5 outline-none sm:px-8 sm:py-8 xl:px-10"
          >
            <Outlet />
          </main>
        </div>
      </Sidebar>
    </div>
  );
}

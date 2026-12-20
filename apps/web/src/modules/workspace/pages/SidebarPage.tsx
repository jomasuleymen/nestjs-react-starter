import { Link } from '@tanstack/react-router';
import { ChevronRight, PanelLeft } from 'lucide-react';
import { use } from 'react';
import { PageLayout } from '@shared/components/PageLayout';
import { Button } from '@shared/ui/button';
import { SidebarContext } from '@shared/ui/sidebar.context';
import type { WorkspaceTemplate } from '../model/workspace.types';

interface SidebarPageProps {
  templates: WorkspaceTemplate[];
  login: string;
  roleLabel: string;
}

export function SidebarPage({ templates, login, roleLabel }: SidebarPageProps) {
  const sidebar = use(SidebarContext);
  return (
    <PageLayout title="Профиль">
      <section className="panel flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-xl font-semibold text-accent-foreground"
        >
          {Array.from(login)[0]?.toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 basis-36">
          <h2 className="font-semibold">{login}</h2>
          <p className="text-sm text-muted-foreground">{roleLabel}</p>
        </div>
        <Link
          to="/permissions"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          Доступ и сеансы <ChevronRight className="size-4" />
        </Link>
      </section>
      <section className="panel mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Доступные разделы</h2>
          <Button variant="outline" onClick={sidebar?.toggle}>
            <PanelLeft />
            <span className="hidden lg:inline">
              {sidebar?.collapsed ? 'Развернуть меню' : 'Свернуть меню'}
            </span>
            <span className="lg:hidden">Открыть меню</span>
          </Button>
        </div>
        <ul className="mt-4 divide-y">
          {templates
            .filter(({ to }) => to !== '/sidebar' && to !== '/permissions')
            .map(({ to, title, icon: Icon }) => (
              <li key={to}>
                <Link
                  className="flex min-h-12 items-center gap-3 text-sm hover:text-primary"
                  to={to}
                >
                  <Icon className="size-4 text-muted-foreground" />
                  {title}
                  <ChevronRight className="ml-auto size-4" />
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </PageLayout>
  );
}

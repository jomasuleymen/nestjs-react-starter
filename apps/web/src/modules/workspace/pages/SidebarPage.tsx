import { Link } from '@tanstack/react-router';
import { ArrowRight, LayoutGrid } from 'lucide-react';

import { PageLayout } from '@shared/components/PageLayout';
import { Sidebar } from '@shared/ui/sidebar';

import type { WorkspaceTemplate } from '../model/workspace.types';

interface SidebarPageProps {
  templates: WorkspaceTemplate[];
  login: string;
  roleLabel: string;
}

export function SidebarPage({ templates, login, roleLabel }: SidebarPageProps) {
  const navigation = [
    { to: '/workspace', title: 'Workspace', icon: LayoutGrid },
    ...templates,
  ] as const;

  return (
    <PageLayout
      title="Боковое меню"
      description="Переключайтесь между разделами с помощью меню слева."
    >
      <div className="min-h-96 overflow-hidden rounded-2xl border md:flex">
        <Sidebar title="Разделы">
          <nav aria-label="Разделы приложения" className="space-y-1">
            {navigation.map(({ to, title, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                title={title}
                aria-label={title}
                className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-accent aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
                onClick={(event) => event.currentTarget.closest('dialog')?.close()}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className="group-data-[collapsible=icon]:hidden">{title}</span>
              </Link>
            ))}
          </nav>
        </Sidebar>
        <section className="min-w-0 flex-1 p-5 sm:p-8">
          <h2 className="text-xl font-semibold">Мой профиль</h2>
          <div className="mt-5 overflow-hidden rounded-xl border">
            <div
              aria-hidden="true"
              className="h-20 bg-linear-to-br from-accent via-primary/30 to-primary/70"
            />
            <div className="px-5 pb-5">
              <div className="-mt-7 space-y-3">
                <span
                  className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-xl font-semibold text-primary-foreground ring-4 ring-background"
                  aria-hidden="true"
                >
                  {login.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="font-medium wrap-anywhere">{login}</p>
                  <p className="text-sm text-muted-foreground">{roleLabel}</p>
                </div>
              </div>
              <Link
                to="/permissions"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                Мои права <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
}

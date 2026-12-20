import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageLayout } from '@shared/components/PageLayout';
import type { WorkspaceTemplate } from '../model/workspace.types';

interface WorkspacePageProps {
  templates: WorkspaceTemplate[];
  children?: ReactNode;
}

export function WorkspacePage({ templates, children }: WorkspacePageProps) {
  return (
    <PageLayout title="Обзор">
      <div className="grid items-start gap-5">
        {children}
        {templates.length > 0 && (
          <nav aria-label="Быстрый доступ" className="panel p-4 sm:px-5">
            <h2 className="mb-2 text-lg font-semibold">Быстрый доступ</h2>
            <div className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
              {templates.map(({ to, title, description, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="group flex items-center gap-3 rounded-lg p-2 hover:bg-muted"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold group-hover:text-primary group-hover:underline">
                      {title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-4 text-muted-foreground">{description}</p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </nav>
        )}
        {!children && !templates.length && (
          <p role="status">Нет доступных разделов. Обратитесь к администратору.</p>
        )}
      </div>
    </PageLayout>
  );
}

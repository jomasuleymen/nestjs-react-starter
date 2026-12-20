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
    <PageLayout title="Рабочее пространство">
      <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
        {children}
        {templates.length > 0 && (
          <nav aria-label="Быстрый доступ" className="panel p-5 sm:p-6">
            <h2 className="mb-2 flex min-h-11 items-center text-lg font-semibold">
              Быстрый доступ
            </h2>
            <div className="divide-y">
              {templates.map(({ to, title, description, icon: Icon }) => (
                <Link key={to} to={to} className="group flex items-center gap-3 py-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-primary group-hover:bg-accent">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold group-hover:text-primary group-hover:underline">
                      {title}
                    </h3>
                    <p className="mt-1 text-sm leading-5 text-muted-foreground">{description}</p>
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

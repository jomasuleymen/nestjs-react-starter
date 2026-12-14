import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';

import { PermissionGuard } from '@modules/auth';

import { templates } from '../templates';

export function WorkspacePage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Workspace</h1>
      <p className="mt-2 text-muted-foreground">Готовые страницы и компоненты приложения.</p>
      <nav aria-label="Шаблоны" className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map(({ to, title, description, icon: Icon, access }) => (
          <PermissionGuard key={to} access={access}>
            <Link
              to={to}
              className="group rounded-2xl border p-6 transition-colors hover:border-primary"
            >
              <div className="flex items-start justify-between">
                <span className="rounded-xl bg-accent p-3 text-accent-foreground">
                  <Icon aria-hidden="true" />
                </span>
                <ArrowUpRight
                  className="size-5 text-muted-foreground group-hover:text-primary"
                  aria-hidden="true"
                />
              </div>
              <h2 className="mt-5 text-xl font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </Link>
          </PermissionGuard>
        ))}
      </nav>
    </>
  );
}

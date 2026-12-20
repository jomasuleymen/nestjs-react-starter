import type { ReactNode } from 'react';

interface PageLayoutProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function PageLayout({ title, description, actions, children }: PageLayoutProps) {
  return (
    <>
      <header className="mb-5 sm:mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          {actions}
        </div>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-5 text-muted-foreground">{description}</p>
        )}
      </header>
      {children}
    </>
  );
}

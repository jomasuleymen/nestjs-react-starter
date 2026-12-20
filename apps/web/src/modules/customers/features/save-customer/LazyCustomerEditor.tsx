import { lazy, Suspense, type ComponentProps } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { Skeleton } from '@shared/ui/skeleton';
import { Dialog } from '@shared/ui/dialog';

const Editor = lazy(() => import('./CustomerEditorDialog'));

export function LazyCustomerEditor(props: ComponentProps<typeof Editor>) {
  const { onDismiss } = props;
  return (
    <ErrorBoundary
      fallback={
        <ConfirmDialog
          title="Не удалось открыть форму"
          confirmLabel="Обновить страницу"
          cancelLabel="Закрыть"
          onDismiss={onDismiss}
          onConfirm={() => window.location.reload()}
        >
          При обновлении страницы демоданные сбросятся.
        </ConfirmDialog>
      }
    >
      <Suspense
        fallback={
          <Dialog title="Загрузка формы" onDismiss={onDismiss}>
            <div role="status" aria-label="Загрузка формы" className="grid gap-4">
              {['name', 'email', 'phone', 'status', 'notes'].map((field) => (
                <div key={field} className="grid gap-1.5">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className={field === 'notes' ? 'h-24' : 'h-11'} />
                </div>
              ))}
              <Skeleton className="mt-4 ml-auto h-10 w-56 max-w-full" />
            </div>
          </Dialog>
        }
      >
        <Editor {...props} />
      </Suspense>
    </ErrorBoundary>
  );
}

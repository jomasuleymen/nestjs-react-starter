import { lazy, Suspense, type ComponentProps } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { ConfirmDialog } from '@shared/components/ConfirmDialog';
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
            <p role="status">Подождите…</p>
          </Dialog>
        }
      >
        <Editor {...props} />
      </Suspense>
    </ErrorBoundary>
  );
}

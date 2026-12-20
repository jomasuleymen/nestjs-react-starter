import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { lazy, Suspense, useLayoutEffect } from 'react';
import { Toaster } from 'sonner';
import { ErrorBoundary } from 'react-error-boundary';

import { env } from '@shared/config/env';
import { PublicStatusPage } from '@shared/components/PublicStatusPage';
import { useColorScheme } from '@shared/theme/useColorScheme';

import { queryClient } from './query.client';
import { router } from './router';

const Devtools = import.meta.env.DEV && env.devtools ? lazy(() => import('./Devtools')) : null;

export function App() {
  const [colorScheme] = useColorScheme();
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', colorScheme === 'dark');
  }, [colorScheme]);

  return (
    <ErrorBoundary
      fallback={
        <PublicStatusPage
          title="Ошибка приложения"
          subTitle="Обновите страницу, чтобы продолжить."
          retry={() => window.location.reload()}
        />
      }
    >
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        {Devtools && (
          <Suspense fallback={null}>
            <Devtools />
          </Suspense>
        )}
        <Toaster
          hotkey={[]}
          theme={colorScheme}
          duration={3500}
          position="bottom-right"
          containerAriaLabel="Уведомления"
        />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

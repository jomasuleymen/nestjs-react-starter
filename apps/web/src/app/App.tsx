import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { useLayoutEffect } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { PublicStatusPage } from '@shared/components/PublicStatusPage';
import { useColorScheme } from '@shared/theme/useColorScheme';

import { queryClient } from './query.client';
import { router } from './router';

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
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

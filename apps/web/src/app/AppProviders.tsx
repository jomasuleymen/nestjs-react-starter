import { QueryClientProvider } from '@tanstack/react-query';
import { useLayoutEffect, type ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { PublicStatusPage } from '@shared/components/PublicStatusPage';
import { useColorScheme } from '@shared/theme/useColorScheme';

import { queryClient } from './query.client';

export function AppProviders({ children }: { children: ReactNode }) {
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
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ErrorBoundary>
  );
}

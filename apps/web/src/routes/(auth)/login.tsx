import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod/mini';

import { LoginPage } from '@modules/auth/pages/LoginPage';

import { sanitizeInternalRedirect } from '../-redirect';

const loginSearchSchema = z.object({
  reason: z.catch(z.optional(z.enum(['session-expired'])), undefined),
  redirect: z.catch(z.optional(z.string()), undefined),
});

export const Route = createFileRoute('/(auth)/login')({
  beforeLoad: async ({ context }) => {
    const session = await context.auth.ensureSession();
    if (session.status === 'authenticated') {
      throw redirect({ to: '/workspace', replace: true });
    }
  },
  component: LoginRoute,
  validateSearch: loginSearchSchema,
});

function LoginRoute() {
  const navigate = Route.useNavigate();
  const { reason, redirect: requestedRedirect } = Route.useSearch();

  const handleSuccess = (): void => {
    const redirectTo = sanitizeInternalRedirect(requestedRedirect);
    void navigate({ href: redirectTo ?? '/workspace', replace: true });
  };

  return (
    <LoginPage
      notice={reason === 'session-expired' ? 'Сессия завершена. Войдите повторно.' : undefined}
      onSuccess={handleSuccess}
    />
  );
}

import { homePage } from '@modules/auth';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';

import { LoginPage } from '@modules/auth/pages/LoginPage';

import { sanitizeInternalRedirect } from '../-redirect';

const loginSearchSchema = z.object({
  reason: z.enum(['session-expired']).optional().catch(undefined),
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/(auth)/login')({
  beforeLoad: async ({ context }) => {
    const session = await context.auth.ensureSession();
    if (session.status === 'authenticated') {
      throw redirect({ to: homePage(session.access), replace: true });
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
    void navigate({ href: redirectTo ?? '/', replace: true });
  };

  return (
    <LoginPage
      notice={reason === 'session-expired' ? 'Сессия завершена. Войдите повторно.' : undefined}
      onSuccess={handleSuccess}
    />
  );
}

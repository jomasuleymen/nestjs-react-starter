import { createFileRoute, redirect } from '@tanstack/react-router';

import { sanitizeInternalRedirect } from '../-redirect';
import { ApplicationLayout } from './-ApplicationLayout';

export const Route = createFileRoute('/_protected')({
  beforeLoad: async ({ context, location }) => {
    const session = await context.auth.ensureSession();
    if (session.status !== 'authenticated') {
      throw redirect({
        to: '/login',
        search: { redirect: sanitizeInternalRedirect(location.href) },
        replace: true,
      });
    }
    return { access: session.access, user: session.user, sessionScope: session.scope };
  },
  component: ApplicationLayout,
});

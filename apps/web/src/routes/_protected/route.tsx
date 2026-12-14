import { createFileRoute, redirect } from '@tanstack/react-router';

import { ApplicationLayout } from '@app/layouts';

import { sanitizeInternalRedirect } from '../-guards';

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
    return { user: session.user };
  },
  component: ApplicationLayout,
});
